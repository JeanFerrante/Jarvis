# plantao-servidor

Servidor e documentos da versão paga do Plantão na UPA. O site está em `../plantao/` e é publicado em `https://jeanferrante.github.io/Jarvis/plantao/`.

| Arquivo | Para quê |
|---|---|
| [`LANCAMENTO.md`](LANCAMENTO.md) | passo a passo para colocar a venda no ar (comece por aqui) |
| `configurar_supabase.mjs` | liga o Supabase sozinho pela Management API; também `--verificar`, `--ligar-cobranca` e `--desligar-cobranca` |
| `supabase/migrations/` | banco: perfis, partidas, ranking, assinaturas, pagamentos, trava de plano (com RLS) |
| `supabase/functions/pagamento-webhook/` | função que recebe os avisos de pagamento da Hotmart |
| `supabase/testes/` | testes do banco, da função, do script e das páginas (no navegador) |
| `docs/PLATAFORMA.md` | plano de arquitetura |
| `docs/hotmart/` | textos e capas dos produtos da Hotmart |

## Rodar os testes

Nesta pasta, com o Node 22.18 ou mais novo:

```bash
cd supabase/testes && npm i --no-save @electric-sql/pglite
node teste_sql.mjs
node teste_webhook.mjs
node teste_configurar.mjs
```

O teste das páginas precisa do site servido em `http://127.0.0.1:8765`. Rode `python3 -m http.server 8765` dentro de `plantao/` e então `node teste_paginas.mjs`.
