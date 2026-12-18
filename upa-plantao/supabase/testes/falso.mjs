// Supabase falso para os testes: Postgres local (PGlite) com a migração real, auth e PostgREST mínimos.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import crypto from 'node:crypto';

export const URL_FALSA = 'https://falso.supabase.co';
const MIGS = ['0001_plataforma.sql', '0002_pagamentos.sql'].map(f => new URL('../migrations/' + f, import.meta.url));

export async function criaBanco() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  `);
  for (const m of MIGS) await db.exec(fs.readFileSync(m, 'utf8'));
  return db;
}

const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

export function backend(db) {
  const senhas = new Map(); // email -> { id, senha, provider }
  const porId = new Map();
  let fila = Promise.resolve();
  const exclusivo = f => (fila = fila.then(f, f));
  const log = [];
  // roda uma consulta com o papel e o usuário do token (como o PostgREST)
  const como = (sub, q, p) => exclusivo(async () => {
    await db.exec('reset role;');
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [sub || '']);
    await db.exec(sub ? 'set role authenticated;' : 'set role anon;');
    try { return await db.query(q, p); } finally { await db.exec('reset role;'); }
  });
  const su = (q, p) => exclusivo(async () => { await db.exec('reset role;'); return db.query(q, p); });
  const jwt = (u, exp) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, email: u.email, role: 'authenticated', aud: 'authenticated', exp, iat: exp - 3600, session_id: crypto.randomUUID() })}.assinatura`;
  const subDe = h => {
    const t = (h || '').replace(/^Bearer\s+/i, '');
    const p = t.split('.');
    if (p.length !== 3) return null;
    try { const j = JSON.parse(Buffer.from(p[1], 'base64url').toString()); return j.role === 'authenticated' ? j.sub : null; } catch (e) { return null; }
  };
  const userObj = u => ({
    id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: new Date().toISOString(),
    app_metadata: { provider: u.provider, providers: [u.provider] }, user_metadata: u.meta || {},
    identities: [{ id: u.id, user_id: u.id, identity_id: crypto.randomUUID(), provider: u.provider, identity_data: { sub: u.id, email: u.email } }],
    created_at: new Date().toISOString(), updated_at: new Date().toISOString()
  });
  const sessao = u => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: jwt(u, exp), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'rt-' + u.id, user: userObj(u) }; };
  const novoUsuario = async (email, senha, meta, provider) => {
    const r = await su(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, meta || {}]);
    const u = { id: r.rows[0].id, email, senha, meta: meta || {}, provider: provider || 'email' };
    senhas.set(email, u);
    porId.set(u.id, u);
    return u;
  };
  const json = (route, status, corpo, extra) => route.fulfill({ status, contentType: 'application/json', headers: Object.assign({ 'access-control-allow-origin': '*' }, extra), body: corpo === undefined ? '' : JSON.stringify(corpo) });
  const erroPg = (route, e) => {
    const code = e.code || '';
    const status = code === '42501' ? 403 : code === 'P0002' ? 404 : 400;
    return json(route, status, { code, message: e.message, details: e.detail || null, hint: e.hint || null });
  };
  const ESCALARES = new Set(['iniciar_partida', 'apelido_livre', 'aceitar_termos', 'apagar_minha_conta', 'eh_membro']);
  const opcoes = { confirmarEmail: false };

  const trata = async route => {
    const req = route.request();
    const u = new URL(req.url());
    const metodo = req.method();
    const h = await req.allHeaders();
    if (metodo === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const corpo = (() => { try { return req.postDataJSON(); } catch (e) { return null; } })() || {};
    log.push(`${metodo} ${u.pathname}${u.search}`);
    const p = u.pathname;
    // ---------------- auth
    if (p === '/auth/v1/signup') {
      if (senhas.has(corpo.email)) return json(route, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
      if (!corpo.password || corpo.password.length < 6) return json(route, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
      const nu = await novoUsuario(corpo.email, corpo.password, corpo.data, 'email');
      if (opcoes.confirmarEmail) return json(route, 200, userObj(nu));
      return json(route, 200, sessao(nu));
    }
    if (p === '/auth/v1/token') {
      const g = u.searchParams.get('grant_type');
      if (g === 'password') {
        const x = senhas.get(corpo.email);
        if (!x || x.senha !== corpo.password) return json(route, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        return json(route, 200, sessao(x));
      }
      if (g === 'refresh_token') {
        const x = porId.get(String(corpo.refresh_token || '').replace(/^rt-/, ''));
        if (!x) return json(route, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        return json(route, 200, sessao(x));
      }
    }
    if (p === '/auth/v1/user') {
      const sub = subDe(h.authorization);
      const x = porId.get(sub);
      if (!x) return json(route, 401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' });
      if (metodo === 'PUT') { if (corpo.password) x.senha = corpo.password; }
      return json(route, 200, userObj(x));
    }
    if (p === '/auth/v1/recover') return json(route, 200, {});
    if (p === '/auth/v1/logout') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    if (p === '/auth/v1/authorize') {
      // "Google": cria (ou reaproveita) a conta e volta para o site com os tokens no hash, como o Supabase faz
      const email = 'medica.google@gmail.com';
      const x = senhas.get(email) || (await novoUsuario(email, null, { full_name: 'Médica Google', avatar_url: 'https://exemplo/foto.png' }, 'google'));
      const s = sessao(x);
      const volta = u.searchParams.get('redirect_to');
      const hash = new URLSearchParams({ access_token: s.access_token, refresh_token: s.refresh_token, expires_in: '3600', expires_at: String(s.expires_at), token_type: 'bearer', provider_token: 'tok-google' });
      return route.fulfill({ status: 302, headers: { location: `${volta}#${hash}` } });
    }
    // ---------------- REST
    const sub = subDe(h.authorization);
    if (p.startsWith('/rest/v1/rpc/')) {
      const fn = p.slice('/rest/v1/rpc/'.length);
      if (!/^[a-z_]+$/.test(fn)) return json(route, 404, { message: 'função desconhecida' });
      const nomes = Object.keys(corpo);
      const args = nomes.map((n, i) => `${n} => $${i + 1}`).join(', ');
      try {
        const r = await como(sub, `select * from public.${fn}(${args})`, nomes.map(n => corpo[n]));
        if (ESCALARES.has(fn)) {
          const v = r.rows[0] ? Object.values(r.rows[0])[0] : null;
          return v === null || v === undefined || v === '' ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }) : json(route, 200, v);
        }
        return json(route, 200, r.rows);
      } catch (e) { return erroPg(route, e); }
    }
    const m = p.match(/^\/rest\/v1\/([a-z_]+)$/);
    if (m) {
      const tab = m[1];
      const filtros = [], vals = [];
      let ordem = '', limite = '';
      let cols = '*';
      for (const [k, v] of u.searchParams) {
        if (k === 'select') cols = v.split(',').map(c => `"${c.replace(/[^a-z_]/g, '')}"`).join(', ');
        else if (k === 'order') { const [c, d] = v.split('.'); ordem = ` order by "${c.replace(/[^a-z_]/g, '')}" ${d === 'desc' ? 'desc' : 'asc'}`; }
        else if (k === 'limit') limite = ` limit ${parseInt(v, 10)}`;
        else if (v.startsWith('eq.')) { vals.push(v.slice(3)); filtros.push(`"${k.replace(/[^a-z_]/g, '')}" = $${vals.length}`); }
      }
      const where = filtros.length ? ` where ${filtros.join(' and ')}` : '';
      try {
        if (metodo === 'GET') {
          const r = await como(sub, `select ${cols} from public.${tab}${where}${ordem}${limite}`, vals);
          if ((h.accept || '').includes('vnd.pgrst.object')) {
            if (r.rows.length !== 1) return json(route, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `${r.rows.length} rows` });
            return json(route, 200, r.rows[0]);
          }
          return json(route, 200, r.rows);
        }
        if (metodo === 'PATCH') {
          const ks = Object.keys(corpo);
          const sets = ks.map((k, i) => `"${k.replace(/[^a-z_]/g, '')}" = $${vals.length + i + 1}`).join(', ');
          await como(sub, `update public.${tab} set ${sets}${where}`, [...vals, ...ks.map(k => corpo[k])]);
          return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
        }
      } catch (e) { return erroPg(route, e); }
    }
    return json(route, 404, { message: 'rota não simulada: ' + p });
  };
  return { trata, su, como, log, opcoes, senhas };
}

// config.js ligada, apontando para o Supabase falso
export const CONFIG_LIGADA = `window.UPA_PLATAFORMA = { supabaseUrl: '${URL_FALSA}', supabaseChave: 'chave-publica-de-teste', checkout: { mensal: '', anual: 'https://pagamento.exemplo/anual', vitalicio: '' }, rankingNoJogo: true };`;
