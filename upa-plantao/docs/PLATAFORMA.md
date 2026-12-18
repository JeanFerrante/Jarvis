# Plantão na UPA: plano da plataforma (contas, ranking, planos e multijogador)

Documento de arquitetura escrito **antes** de programar. Tudo o que está aqui roda **em paralelo** ao jogo: o link que os colegas estão testando continua igual, aberto e sem login.

- Jogo (link dos testes, continua livre): `https://jeanferrante.github.io/Jarvis/upa-plantao/`
- Plataforma (nova, em paralelo): `https://jeanferrante.github.io/Jarvis/upa-plantao/plataforma/`
- Ramo de trabalho: `claude/gracious-dijkstra-icvza4` (nada vai para o `main` sem você pedir).

---

## 1. Objetivos desta rodada

| # | Pedido | Entra agora | Fica para depois |
|---|---|---|---|
| 1 | Banco de dados de usuários | Esquema completo (SQL), segurança por linha (RLS), funções | Criar o projeto no Supabase (precisa da sua conta) |
| 2 | Login com e-mail e senha ou Google | Telas de entrar, criar conta, esqueci a senha, nova senha, sair, apagar conta | Ligar o provedor Google no painel (passo a passo na seção 16) |
| 3 | Ranking de meio plantão e plantão inteiro | Tabela de partidas, funções de ranking (geral e do mês), página de ranking, envio da pontuação ao fim do plantão | |
| 4 | Landing page com 3 planos | Página de vendas com mensal R$ 7, anual R$ 27 e vitalício R$ 97 | Gateway de pagamento e webhook (fase 2) |
| 5 | IMC do médico | Altura e peso no menu; o corpo engorda ou emagrece com o IMC | |
| 6 | Médica grávida ou não | Opção no menu, só para a médica | |
| 7 | Jogar online dividindo o plantão | Desenho técnico (seção 12) e tabelas reservadas | Implementação (fase 3) |

**Fora do escopo agora:** cobrança de verdade, bloqueio do jogo para quem não pagou, multijogador funcionando, app de celular.

## 2. Regra de ouro: o link dos amigos não pode quebrar

1. O jogo continua em `/upa-plantao/` e abre **sem login e sem plano**. A plataforma mora numa pasta à parte, `/upa-plantao/plataforma/`.
2. A ponte entre o jogo e a conta (`js/conta.js`) só faz alguma coisa se `plataforma/js/config.js` tiver a URL e a chave do Supabase. **Hoje a configuração está vazia**, então o jogo se comporta exatamente como antes: nenhuma requisição de rede nova, nenhum botão novo.
3. Mesmo depois de configurado, o login é **opcional**: quem não entrar joga igual; quem entrar passa a aparecer no ranking.
4. O bloqueio por plano existe só como chave desligada (`exigirPlano: false`). Ligar é decisão sua, depois que os testes terminarem.
5. Se o Supabase cair ou estiver pausado, o jogo segue funcionando: a ponte engole o erro e mostra no máximo um aviso discreto no fim do plantão.
6. As mudanças no próprio jogo (IMC e gravidez) mantêm o visual atual como padrão: altura e peso iniciais dão IMC ~22,5, o mesmo corpo de hoje.
7. Toda rodada passa de novo pelos testes de regressão do jogo (94 casos avaliados, imagens, celular) antes de subir.

## 3. Visão geral

```
Navegador (GitHub Pages, só arquivos estáticos)
 ├── /upa-plantao/              jogo (three.js) ── js/conta.js (opcional) ──┐
 └── /upa-plantao/plataforma/   landing, entrar, perfil, ranking ───────────┤
                                                                             ▼
                                         Supabase (backend gerenciado)
                                          ├── Auth: e-mail+senha, Google
                                          ├── Postgres: perfis, partidas, assinaturas
                                          │     com RLS (cada um só mexe no que é seu)
                                          ├── Funções SQL (RPC): iniciar/finalizar partida, ranking
                                          ├── Realtime (fase 3): salas multijogador
                                          └── Edge Functions (fase 2): webhook do pagamento
                                                                             ▲
                                         Gateway de pagamento (fase 2) ──────┘
```

O GitHub Pages só serve arquivos estáticos, então **não há servidor nosso**: o navegador fala direto com o Supabase usando a chave pública (anon) e todas as regras de segurança ficam no banco (RLS e funções).

## 4. Por que Supabase

| Critério | Supabase (escolhido) | Firebase (alternativa) |
|---|---|---|
| Banco | Postgres (SQL, relações, views para ranking) | Firestore (documentos; ranking exige índices e agregações à parte) |
| Login e-mail e Google | Nativo | Nativo |
| Tempo real para o multijogador | Realtime (broadcast e presença) | Realtime Database |
| Segurança | RLS em SQL, testável | Regras próprias |
| Plano grátis | Suficiente para a turma e o início das vendas | Suficiente |
| Saída | Postgres padrão: dá para migrar para qualquer servidor | Mais preso à Google |

**Atenção ao plano grátis do Supabase:** projetos gratuitos sem uso por cerca de uma semana podem ser pausados (o jogo continua funcionando, só o ranking e o login ficam fora até você reativar no painel). Quando começar a vender, vale o plano pago.

## 5. Estrutura de pastas

```
upa-plantao/
├── index.html, js/, img/, vendor/      o jogo (como hoje)
├── js/conta.js                         ponte jogo ↔ conta (não faz nada sem configuração)
├── plataforma/
│   ├── index.html                      landing page de vendas
│   ├── entrar.html                     entrar / criar conta / esqueci a senha / Google
│   ├── nova-senha.html                 definir nova senha (link do e-mail)
│   ├── perfil.html                     apelido, faculdade, semestre, plano, histórico, sair, apagar conta
│   ├── ranking.html                    meio plantão e plantão inteiro, geral e do mês
│   ├── termos.html, privacidade.html   modelos para revisão jurídica (LGPD)
│   ├── css/plataforma.css
│   ├── img/                            telas reais do jogo para a landing
│   ├── js/config.js                    URL e chave pública do Supabase, links de checkout, chaves de recurso
│   ├── js/plataforma.js                cliente único, sessão e o código de cada página (por data-pagina)
│   └── vendor/supabase.js              biblioteca oficial (@supabase/supabase-js 2.120.1, UMD), sem CDN
├── supabase/
│   ├── migrations/0001_plataforma.sql  todo o banco: tabelas, RLS, funções, gatilhos
│   ├── testes/teste_sql.mjs            testes do banco num Postgres local (PGlite)
│   └── functions/                      (fase 2) webhook do pagamento
└── docs/PLATAFORMA.md                  este plano
```

A biblioteca vai copiada para dentro do repositório (como o three.js), sem depender de CDN, e só é baixada quando a plataforma está configurada.

## 6. Banco de dados

Arquivo: `supabase/migrations/0001_plataforma.sql`. Rodar uma vez no SQL Editor do Supabase.

### 6.1 Tabelas

**`perfis`**: um por usuário, criado sozinho no cadastro (gatilho em `auth.users`).

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`, apaga junto com a conta |
| `apelido` | text único | 3–20 caracteres (letras, números, `_`, `.`), aparece no ranking; gerado sozinho no cadastro e editável |
| `nome` | text | opcional, nunca aparece em público |
| `faculdade` | text | opcional, até 60 caracteres, aparece no ranking |
| `semestre` | smallint | opcional, 1–12 |
| `aceitou_termos_em` | timestamptz | data do aceite dos termos e da privacidade |
| `criado_em`, `atualizado_em` | timestamptz | automáticos |

**`partidas`**: um registro por plantão jogado por quem está logado.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | |
| `usuario` | uuid | dono, = `auth.uid()` |
| `dur` | smallint | 360 (meio plantão) ou 720 (plantão inteiro) |
| `ritmo` | text | ritmo de chegada escolhido (0.5, 0.75, 1, 1.5, 2, auto) |
| `versao_jogo` | text | para separar temporadas se o jogo mudar muito |
| `iniciada_em` | timestamptz | relógio **do servidor**, na largada |
| `finalizada_em` | timestamptz | relógio do servidor, no envio |
| `pontos`, `atendimentos`, `media`, `obitos`, `evasoes`, `rce` | int | resultado |
| `valida` | boolean | passou nas checagens (entra no ranking) |
| `motivo_invalida` | text | por que não entrou, se for o caso |

**`assinaturas`**: escrita só pelo servidor (webhook do pagamento, fase 2).

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | |
| `usuario` | uuid | |
| `plano` | text | `mensal`, `anual`, `vitalicio` |
| `status` | text | `ativa`, `cancelada`, `expirada`, `pendente`, `estornada` |
| `provedor`, `ref_externa` | text | gateway e id da compra (único por provedor) |
| `inicio`, `fim` | timestamptz | `fim` nulo no vitalício |

**`salas` e `sala_membros`**: reservadas para o multijogador (fase 3), já com RLS, sem uso pela interface ainda.

### 6.2 Segurança (RLS)

Todas as tabelas com RLS ligada. Resumo:

- `perfis`: cada um lê e edita só o próprio. O ranking não lê a tabela direto: usa uma função que devolve só apelido, faculdade e semestre.
- `partidas`: cada um lê só as suas. **Ninguém insere nem altera direto**: só pelas funções `iniciar_partida` e `finalizar_partida`, que fazem as checagens.
- `assinaturas`: cada um lê só a sua; escrita só pela chave de serviço (webhook), que nunca vai para o navegador.
- `salas`: membros leem; criar e entrar, só por função (fase 3).

### 6.3 Funções (RPC) chamadas pelo site

| Função | O que faz |
|---|---|
| `iniciar_partida(dur, ritmo, versao)` | Cria a partida com o horário do servidor e devolve o id. Limite de 40 largadas por dia por pessoa. |
| `finalizar_partida(id, pontos, atendimentos, media, obitos, evasoes, rce)` | Fecha a partida uma única vez, aplica as checagens da seção 8 e devolve a posição no ranking. |
| `ranking(dur, periodo, limite)` | Melhor pontuação de cada pessoa: `periodo` = `geral` ou `mes`. Devolve posição, apelido, faculdade, pontos, atendimentos, média, ritmo e data. |
| `minha_posicao(dur, periodo)` | Posição e melhor pontuação de quem está logado. |
| `meu_plano()` | Plano ativo (ou nenhum) de quem está logado. |
| `apelido_livre(apelido)` | Se o apelido está disponível. |
| `apagar_minha_conta()` | Apaga a conta e tudo que é dela (direito de exclusão da LGPD). |

## 7. Login

Fluxos, todos com a biblioteca oficial do Supabase:

1. **Criar conta com e-mail e senha:** e-mail, senha (mín. 8 caracteres), apelido e caixa de aceite dos termos e da privacidade. O Supabase manda um e-mail de confirmação; o login só vale depois de confirmar.
2. **Entrar com e-mail e senha.**
3. **Entrar com Google (Gmail):** um botão; volta para a página de onde saiu. No primeiro acesso pelo Google, o perfil nasce com apelido automático e a pessoa confirma o aceite dos termos no perfil.
4. **Esqueci a senha:** manda o link por e-mail, que abre `nova-senha.html` para definir a nova.
5. **Sair** e **apagar conta** no perfil.

A sessão fica no navegador (mesmo endereço `jeanferrante.github.io`), então quem entra na plataforma já aparece logado no jogo.

## 8. Ranking e anti-trapaça

- Dois rankings: **meio plantão** (`dur` 360) e **plantão inteiro** (`dur` 720), cada um com aba **geral** e **do mês**.
- Vale a **melhor** pontuação de cada pessoa (uma linha por pessoa). Só aparece quem aceitou os termos e a privacidade (no cadastro ou, para quem entrou pelo Google, no perfil).
- Desempate: mais pontos, depois maior nota média, depois quem chegou primeiro.
- O ritmo de chegada aparece ao lado da pontuação. Ritmos mais rápidos trazem mais pacientes e podem dar mais pontos; se isso incomodar, dá para separar o ranking por ritmo depois sem mudar o banco.

**Checagens no servidor** (a partida fica `valida = false` se falhar, com o motivo guardado):

| Checagem | Por quê |
|---|---|
| Só finaliza uma vez, e só a própria partida | Evita reenvio |
| Tempo real mínimo entre largada e fim: `dur / 2,0 × 0,9` segundos (162 s no meio plantão, 324 s no inteiro) | O relógio mais rápido do jogo é 2 min de jogo por segundo (tecla T) |
| Tempo máximo de 3 dias | Partidas esquecidas abertas |
| Atendimentos ≤ 30 (meio) ou 60 (inteiro) | Com a chegada no máximo chegam ~24 e ~48 pacientes |
| Pontos ≤ 110 × atendimentos + 30 × RCE | 110 é a nota máxima de um caso; 30, a da RCP |
| Média entre −60 e 110; óbitos, evasões e RCE ≥ 0 | Limites do próprio jogo |

Honestidade técnica: o jogo roda no navegador, então essas checagens barram trapaça casual e números absurdos, não um programador determinado. Anti-trapaça forte exigiria simular o plantão no servidor (fora do escopo).

## 9. Planos e pagamento

| Plano | Preço | Destaque na página |
|---|---|---|
| Mensal | R$ 7/mês | |
| Anual | R$ 27/ano | equivale a R$ 2,25/mês; economia de 68% sobre 12 × R$ 7 (R$ 84) |
| Vitalício | R$ 97, pagamento único | |

**Gateway: decisão sua.** Opções comuns no Brasil:

- **Mercado Pago**: Pix e cartão, assinatura recorrente, webhook.
- **Kiwify ou Hotmart**: checkout pronto de infoproduto, cuidam de recibos e de afiliados, webhook.
- **Stripe**: cartão e assinatura muito bem documentados, webhook.

**Como fica ligado (fase 2):**

1. Os botões de compra usam os links de checkout em `config.js`. Enquanto estiverem vazios, os botões mostram "em breve" e levam a criar a conta grátis.
2. O checkout recebe o id do usuário (referência externa) para casar a compra com a conta.
3. Uma Edge Function `pagamento-webhook` recebe o aviso do gateway, **confere a assinatura do aviso** e grava em `assinaturas` com a chave de serviço (que fica só no servidor do Supabase).
4. `meu_plano()` diz ao jogo e ao perfil qual plano está ativo.
5. O bloqueio (`exigirPlano`) só é ligado quando você decidir o que fica grátis (por exemplo: N casos por dia, ou só o meio plantão).

## 10. Landing page

Seções, em ordem:

1. Topo: nome, frase de valor ("Treine o plantão de UPA antes do internato"), botão para jogar a demonstração e botão para ver os planos.
2. Como funciona: atender, examinar, pedir exames, prescrever e decidir o destino, com a avaliação no fim de cada caso.
3. O que tem dentro: números reais do jogo (94 casos, exames com imagens reais, referências de diretrizes atuais, RCP, ranking).
4. Planos: os três cartões da seção 9; o anual em destaque.
5. Perguntas frequentes: o que é, para quem é, se substitui estudo (não), como cancelar, formas de pagamento.
6. Rodapé: termos, privacidade, aviso de que é jogo educativo e não substitui protocolos.

**Sem depoimentos inventados.** Depoimentos só entram quando forem de pessoas reais, com autorização.

## 11. IMC do médico e médica grávida

**Menu inicial:** controles de altura (150–200 cm) e peso (40–160 kg), com o IMC e a faixa calculados na hora:

| IMC | Faixa |
|---|---|
| < 18,5 | baixo peso |
| 18,5–24,9 | normal |
| 25–29,9 | sobrepeso |
| 30–34,9 | obesidade grau I |
| 35–39,9 | obesidade grau II |
| ≥ 40 | obesidade grau III |

Padrões, que mantêm o visual atual: médico 174 cm e 68 kg; médica 167 cm e 63 kg (IMC ~22,5).

**Como o corpo muda** (`js/pessoas.js`, só no personagem do jogador):

- Altura: escala total proporcional (`altura / 172`).
- Largura: `g = (IMC − 22,5) / 10`. O tronco e o quadril alargam (`kx`) e ganham profundidade (`kz`), com limites para não deformar; braços e pernas engrossam um pouco; a cabeça não deforma.
- Barriga: a partir de sobrepeso aparece uma barriga que cresce com o IMC; abaixo do normal o corpo afina.
- Gravidez: opção "Grávida" só para a médica; adiciona barriga de terceiro trimestre por baixo do jaleco aberto. Soma com o IMC.

Os valores ficam salvos junto com as outras escolhas do menu (`upa-cfg`), **só no aparelho**. Não vão para a conta: altura, peso e gestação podem ser lidos como dados de saúde (dado sensível na LGPD), e o jogo não precisa deles no servidor.

## 12. Multijogador: dividir o plantão (fase 3)

Desenho para não ter de refazer o banco depois:

- **Sala:** um colega cria a sala (código de 6 letras) e escolhe duração e ritmo; os outros entram pelo código. Até 4 médicos.
- **Quem manda no plantão:** o anfitrião roda a simulação (pacientes, chegadas, piora clínica, relógio) e transmite o estado da UPA ~5 vezes por segundo pelo canal Realtime da sala. Os outros enviam só **intenções** ("atender o paciente X", "pedir hemograma", "prescrever", "dar destino"), que o anfitrião aplica.
- **Presença:** posição e animação de cada médico pelo canal de presença; cada um vê os colegas andando pela UPA.
- **Divisão do trabalho:** o paciente fica "travado" com o médico que abriu a ficha; os outros veem quem está atendendo.
- **Pontuação:** individual (cada um ganha a nota dos seus casos) e da equipe (soma). Ranking de equipes separado.
- **Queda do anfitrião:** a sala pausa; se ele não voltar em 2 min, o estado salvo passa para outro membro.
- **O que muda no jogo:** hoje o estado (`U.S`) supõe um único médico e uma única ficha aberta. Antes da fase 3 será preciso separar "estado da UPA" de "estado de cada médico". É a maior parte do trabalho.

## 13. LGPD, termos e segurança

- **Dados coletados:** e-mail (login), apelido, e opcionais (nome, faculdade, semestre), partidas e plano. A aparência do personagem (altura, peso, gestação) fica só no aparelho.
- **Em público** aparecem só apelido, faculdade, semestre e pontuações. E-mail e nome nunca.
- **Direitos do titular:** ver e corrigir no perfil; apagar a conta com um botão (apaga perfil, partidas e acesso).
- **Termos e privacidade:** modelos prontos em `termos.html` e `privacidade.html`, marcados para revisão. Falta preencher quem é o controlador (nome ou empresa, contato) e revisar com alguém da área jurídica antes de vender.
- **Chaves:** a chave `anon` do Supabase é pública por natureza (vai no navegador); a segurança vem da RLS. A chave `service_role` e os segredos do gateway ficam **só** nas variáveis das Edge Functions, nunca no repositório.
- **Senhas:** guardadas pelo Supabase (hash); nunca passam pelo nosso código além do formulário.

## 14. ⚠ Licenças das imagens dos exames

Das 67 imagens reais do jogo, **39 têm licença "NãoComercial"** (CC BY-NC, BY-NC-SA e BY-NC-ND). Elas podem ficar no jogo gratuito de testes, mas **não podem ir para a versão paga**. As outras 28 (CC BY, BY-SA, CC0) podem, com crédito.

Antes de cobrar, uma destas saídas:

1. Trocar as 39 por imagens de licença livre para uso comercial (CC BY, BY-SA ou CC0), caso a caso.
2. Ou ligar um filtro de "modo comercial" que esconde as imagens NC e mostra só o laudo.
3. Ou pedir autorização aos autores.

## 15. Testes

| O quê | Como |
|---|---|
| Jogo continua igual | Testes de regressão já existentes: 94 casos avaliados, referências, imagens, celular, sem erro no console |
| IMC e gravidez | Capturas do personagem com IMC 16, 23, 30, 40 e médica grávida; conferir que o padrão não mudou |
| Banco | `supabase/testes/teste_sql.mjs`: a migração num Postgres local (PGlite) com `auth.users` e `auth.uid()` simulados; 58 checagens de RLS, funções, anti-trapaça, aceite dos termos, ranking, planos e apagar conta |
| Páginas da plataforma | `supabase/testes/teste_paginas.mjs` (52 checagens): no navegador, com a biblioteca oficial do Supabase falando com um Supabase falso (o mesmo banco local + login simulado): cadastro, confirmação de e-mail, login, senha errada, Google, esqueci a senha, nova senha, perfil, ranking, apagar conta, landing no celular e no computador |
| Ponte do jogo | Sem configuração: nenhuma requisição nova e nenhum botão novo; com o Supabase falso: plantão iniciado no servidor, finalizado e posição mostrada no fim |

## 16. Fases e o que depende de você

**Fase 1 (feita nesta rodada):** banco em SQL, páginas, ponte do jogo, IMC e gravidez. Tudo pronto e testado, mas desligado até configurar.

**Para ligar (passo a passo, ~20 min):**

1. Criar conta e projeto em `supabase.com` (região São Paulo).
2. SQL Editor → colar e rodar `supabase/migrations/0001_plataforma.sql`.
3. Authentication → URL Configuration:
   - Site URL: `https://jeanferrante.github.io/Jarvis/upa-plantao/plataforma/`
   - Redirect URLs: `https://jeanferrante.github.io/Jarvis/upa-plantao/**`
4. Google: no Google Cloud Console, criar um "ID do cliente OAuth" (aplicativo da Web) com o URI de redirecionamento `https://<seu-projeto>.supabase.co/auth/v1/callback`; colar o ID e o segredo em Authentication → Providers → Google.
5. Project Settings → API: copiar a **Project URL** e a chave pública (**anon** ou **publishable**) para `plataforma/js/config.js` (ou me mandar que eu coloco). Nunca a `service_role` nem a `secret`.
6. Authentication → Emails: deixar a confirmação de e-mail ligada e, se quiser, traduzir os modelos de e-mail para o português.
7. Pronto: login, perfil e ranking passam a funcionar; o jogo continua aberto.

**Fase 2 (vendas):** escolher o gateway, criar os 3 produtos, webhook, revisar termos e privacidade, resolver as imagens NC, decidir o que é grátis e ligar `exigirPlano`.

**Fase 3 (multijogador):** separar o estado por médico, salas, canal em tempo real, pontuação de equipe.
