# Lançamento do Plantão na UPA (versão paga)

Este é o passo a passo para colocar a venda no ar. Cada passo diz quem faz: **você**, nas suas contas, ou **o Claude**, numa sessão nova. Nenhum segredo (token, hottok, senha) entra no repositório nem no chat.

## Situação (22/12/2026)

- **Preços novos em 22/12:** mensal R$ 17,42, anual R$ 123,47 (R$ 10,29 por mês) e vitalício R$ 197,36. O site já mostra os novos e a função de pagamento (versão 4) já entende os três. Falta trocar na Hotmart: veja "Mudar os preços" em `docs/hotmart/PRODUTOS.md`.
- **Cloudflare preparada em 22/12:** veja a seção "Cloudflare Pages e domínio próprio".
- **Passos 1 a 4 feitos.** O Supabase está ligado no projeto **UPA** (`arjivxbrrgwftpnkcnga`, região us-east-1), com banco, função do webhook e login configurados. O `HOTMART_HOTTOK` está salvo, o webhook está cadastrado na Hotmart e o teste de 21/12 chegou inteiro, com o hottok conferindo. Nenhum aviso de teste criou plano. O botão do Google fica escondido até o passo 7.
- **Cobrança ligada em 21/12 (passo 6).** Na versão paga, quem não tem plano joga só o meio plantão grátis, um por navegador. Isso foi conferido no site publicado. A versão dos colegas (`/upa-plantao/`) continua livre. Para voltar atrás: `--desligar-cobranca`.
- **URL do webhook:** `https://arjivxbrrgwftpnkcnga.supabase.co/functions/v1/pagamento-webhook`
- **Falta:**
  - conferir o passo 5 (endereços dos produtos);
  - fazer a primeira compra de verdade (fim do passo 6);
  - passos 7 (Google), 8 (e-mails) e 9 (termos).
- **Testes que não vêm marcados.** Alguns envios de teste da Hotmart não vêm com marca de teste: cancelamento de assinatura, pedido entregue, carrinho abandonado e área de membros. Eles ficam no registro como `ignorar`. O cancelamento fica como `sem_assinatura`, porque o código de teste `0000aaaa` não é de ninguém. Nada muda para ninguém.
- Os comandos `--verificar`, `--ligar-cobranca` e `--desligar-cobranca` acham o projeto pelo `config.js`, sem precisar dizer o nome.

## Os dois endereços

| Endereço | O que é | Muda daqui em diante? |
|---|---|---|
| `https://jeanferrante.github.io/Jarvis/plantao/` | **Versão paga.** Landing de vendas, contas, ranking e o jogo (`/plantao/jogo/`). O botão "Jogar o meio plantão grátis" leva a `/plantao/jogo/index.html?gratis=1`. | Sim: é a versão que vamos atualizar. |
| `https://jeanferrante.github.io/Jarvis/upa-plantao/` | Versão grátis dos colegas, sem contas nem vendas. | Não: fica congelada para os testes. |

## O que já está pronto

- **Landing** com o teste grátis no topo, telas reais do jogo, os três planos, a garantia de 7 dias, uma tabela que compara o teste com o plano e as perguntas frequentes. No celular, uma barra fixa com "Jogar grátis" e "Planos" aparece depois do topo.
- **Teste grátis:** 1 meio plantão completo por navegador, sem cadastro (`testeGratis` em `plantao/js/config.js`). No fim, o jogo convida a assinar. Ele só conta quando a cobrança estiver ligada.
- **Checkout:** os três links da Hotmart já estão no `config.js`. Quem está logado chega ao pagamento com o e-mail preenchido e o id da conta no link (`xcod`/`sck`), e a compra cai na conta certa.
- **Botões "Em breve" até o Supabase ser ligado.** Assim ninguém paga antes de o aviso de pagamento ter onde cair. Quando o `config.js` tiver a URL e a chave, eles passam a vender sozinhos.
- **Webhook** (`supabase/functions/pagamento-webhook/index.ts`): confere o hottok, reconhece o "Enviar teste" da Hotmart e entende as três ofertas pelo código do link:
  - `5zsbpic5` → mensal
  - `3n24s3pp` → anual
  - `j9vhvxp4` → vitalício

  Cuida de compra, renovação, cancelamento (o acesso vale até o fim do período pago), reembolso, chargeback e Pix/boleto pendente.
- **Script `configurar_supabase.mjs`:** cria e configura todo o Supabase pela API (projeto em São Paulo, banco, função, login, `config.js`).
- **Imagens:** a versão paga usa só as 28 imagens de exame com licença que permite venda (CC BY, CC BY-SA, CC0). As 39 de licença não comercial ficaram só na versão dos colegas; esses exames mostram o laudo.
- **Testes, todos passando:**
  - banco (`teste_sql.mjs`)
  - webhook (`teste_webhook.mjs`, 69 verificações)
  - script de configuração (`teste_configurar.mjs`, 31 verificações)
  - páginas e jogo no navegador (`teste_paginas.mjs`, com o fluxo do teste grátis; passa também na simulação da Cloudflare com `SITE=http://127.0.0.1:8788`)
  - troca de endereço e redirecionamento do endereço antigo (`teste_endereco.mjs`)
  - plantão completo no jogo pago

---

## Passo 1 · Token do Supabase (você, 2 minutos)

1. Entre em `supabase.com` (pode ser com o GitHub) → avatar → **Account preferences → Access Tokens** → **Generate new token**. Dê o nome `claude-plantao`.
2. Na sessão do Claude Code na nuvem, abra o menu do ambiente na barra de título → **Edit** → **Network secrets** (em versões antigas do app, "API credentials").
3. Preencha:
   - **host:** `api.supabase.com`
   - **header:** `Authorization`
   - **valor:** `Bearer ` seguido do token
4. Salve. **Não cole o token no chat.**

Uma sessão **nova** já lê o segredo; a sessão em que você salvou, não.

> Prefere rodar no seu computador? `SUPABASE_ACCESS_TOKEN=seu_token node plantao-servidor/configurar_supabase.mjs` faz o mesmo (Node 20 ou mais novo).

## Passo 2 · Ligar o Supabase (Claude, numa sessão nova)

Abra uma sessão nova neste repositório e cole:

```
Nesta sessão o token do Supabase está nos segredos de rede do ambiente para api.supabase.com.
No repositório JeanFerrante/Jarvis, branch claude/gracious-dijkstra-icvza4, siga plantao-servidor/LANCAMENTO.md:
1. rode `node plantao-servidor/configurar_supabase.mjs` e me mostre o resultado;
2. rode os testes de plantao-servidor/supabase/testes (teste_configurar, teste_webhook, teste_sql e teste_paginas);
3. faça commit e push do plantao/js/config.js preenchido, abra o PR para o branch principal e faça o merge,
   para o site publicado passar a vender;
4. me passe a URL do webhook para eu cadastrar na Hotmart.
Quando eu disser que fiz o "Enviar teste" na Hotmart, rode `--verificar` e, se o aviso de teste tiver chegado,
`--ligar-cobranca`.
```

O script:

1. cria o projeto `plantao-na-upa` em São Paulo (`sa-east-1`) e espera ele subir;
2. aplica as migrações 0001 a 0003;
3. publica a função `pagamento-webhook` com a verificação de JWT **desligada**;
4. aponta o login para `/Jarvis/plantao/` e preenche `supabaseUrl` e `supabaseChave` (a chave **pública**) no `config.js`.

Ele pode rodar de novo sem estragar nada.

**Plano do Supabase.** O plano grátis pausa projetos parados por cerca de uma semana. Para um produto à venda, vale o plano **Pro** (Organization → Billing) logo que as vendas começarem, para nunca pausar.

## Passo 3 · Hottok (você, 2 minutos)

1. Na Hotmart: **Ferramentas → Webhook (API e notificações)** → aba **Autenticação** → copie o **Hottok de verificação**.
2. No Supabase: projeto **UPA** → **Edge Functions → Secrets** → **Add new secret**. Nome `HOTMART_HOTTOK`, valor: o hottok. Salve.

Sem esse segredo a função responde erro e a Hotmart tenta de novo mais tarde; nada se perde.

## Passo 4 · Cadastrar o webhook na Hotmart (você, 5 minutos)

1. **Ferramentas → Webhook → + Cadastrar Webhook**:
   - **Nome:** Plantão na UPA
   - **URL:** `https://arjivxbrrgwftpnkcnga.supabase.co/functions/v1/pagamento-webhook`
   - **Versão:** **2.0.0**
   - **Produtos:** os dois ("Plantão na UPA – Assinatura" e "Plantão na UPA – Vitalício")
2. Marque os eventos:
   - compras: `PURCHASE_APPROVED`, `PURCHASE_COMPLETE`, `PURCHASE_BILLET_PRINTED`, `PURCHASE_CANCELED`, `PURCHASE_EXPIRED`, `PURCHASE_REFUNDED`, `PURCHASE_CHARGEBACK`, `PURCHASE_DELAYED`, `PURCHASE_PROTEST`
   - assinaturas: `SUBSCRIPTION_CANCELLATION`, `SWITCH_PLAN`, `UPDATE_SUBSCRIPTION_CHARGE_DATE`

   Se aparecerem em português, marque todos os de compra e de assinatura.
3. Salve e clique em **Enviar teste**. A resposta esperada é `200` com `"resultado":"teste"`. O teste fica registrado e não cria plano para ninguém.

## Passo 5 · Endereços dos produtos na Hotmart (você, 3 minutos)

Faça nos dois produtos:

| Campo | Endereço |
|---|---|
| Página de vendas | `https://jeanferrante.github.io/Jarvis/plantao/` |
| Área de membros externa (entrega) | `https://jeanferrante.github.io/Jarvis/plantao/perfil.html` |
| Página de obrigado (Ferramentas → Configurações de pagamento → Pós-venda → Externa) | `https://jeanferrante.github.io/Jarvis/plantao/perfil.html?compra=ok` |

Os textos de cada campo do produto estão em `docs/hotmart/PRODUTOS.md`.

## Passo 6 · Conferir e ligar a cobrança (Claude)

```
node plantao-servidor/configurar_supabase.mjs --verificar
```

Isto mostra se a função está no ar, se o `HOTMART_HOTTOK` existe e os últimos avisos recebidos. O teste aparece como `teste:PURCHASE_...`. Com o teste lá:

```
node plantao-servidor/configurar_supabase.mjs --ligar-cobranca
```

A partir daí, na versão paga:

- sem plano: só o meio plantão grátis, um por navegador;
- com plano: tudo.

A versão dos colegas não muda. Para voltar atrás: `--desligar-cobranca`.

**Primeira compra de verdade.** Compre o mensal você mesmo, logado com uma conta sua. Confira se o plano aparece no perfil e depois peça o reembolso na Hotmart. O webhook também trata o reembolso.

## Passo 7 · Login com Google (você, 10 minutos, recomendado)

Muita gente prefere "Entrar com Google", e esse login não depende de e-mail.

1. **Google Cloud Console** (`console.cloud.google.com`):
   - crie um projeto;
   - em **APIs e serviços → Tela de permissão OAuth**, escolha o tipo **Externo** e use o nome "Plantão na UPA";
   - em **Credenciais → Criar credenciais → ID do cliente OAuth**, escolha **Aplicativo da Web**.
2. **URI de redirecionamento autorizado:** `https://arjivxbrrgwftpnkcnga.supabase.co/auth/v1/callback`
3. No Supabase: **Authentication → Sign In / Providers → Google** → ligue, cole o **Client ID** e o **Client Secret** e salve.
4. Peça ao Claude para rodar `node plantao-servidor/configurar_supabase.mjs` de novo: ele mostra o botão do Google no site (`google: true` no `config.js`).

## Passo 8 · E-mails da conta (você, quando tiver domínio)

O e-mail padrão do Supabase só entrega para a equipe do projeto e manda poucos por hora ([documentação](https://supabase.com/docs/guides/auth/auth-smtp)). Por isso o script deixa o cadastro por e-mail **sem confirmação**, para ninguém travar no cadastro.

**Consequência:** "esqueci a senha" não chega por e-mail até existir um SMTP próprio. Quem usa Google não é afetado.

Com um domínio:

1. Crie uma conta na **Resend** e verifique o domínio (ela mostra os registros DNS). Use a integração com o Supabase do painel da Resend, que preenche tudo, ou preencha à mão em **Authentication → SMTP Settings** com os dados da página de SMTP da Resend: servidor `smtp.resend.com`, usuário `resend`, senha = uma chave da Resend. A Brevo também serve.
2. Peça ao Claude para rodar `node plantao-servidor/configurar_supabase.mjs --confirmar-email`. O cadastro volta a pedir confirmação.

**Por que importa:** sem confirmação, quem cadastrar o e-mail de outra pessoa antes dela poderia ficar com uma compra feita *sem login* naquele e-mail. Compras feitas logado (o caminho da landing) não têm esse risco, porque vão pelo id da conta.

## Passo 9 · Termos e privacidade (você)

`plantao/termos.html` e `plantao/privacidade.html` têm campos marcados em amarelo que só você pode preencher:

- nome completo ou razão social de quem vende;
- CPF ou CNPJ;
- e-mail de contato (e do encarregado de dados, pela LGPD).

O Decreto 7.962/2013 pede essas informações em vendas pela internet. Mande os dados que o Claude preenche. O ideal é alguém da área jurídica revisar.

---

## Cloudflare Pages e domínio próprio (preparado em 22/12/2026)

Hoje o site está em `jeanferrante.github.io/Jarvis/plantao/`. O próximo passo é ter endereço próprio, por quatro motivos:

- passa confiança (`plantaonaupa.com.br` em vez de `github.io/Jarvis`);
- habilita o e-mail próprio (passo 8);
- a Cloudflare Pages entrega o site por uma rede mundial, com HTTPS, sem custo;
- a [documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) diz que ele não é para hospedar negócio online nem site voltado principalmente a vendas.

**Não precisa de repositório novo.** A Cloudflare publica só a pasta `plantao/` deste repositório, a cada push. A versão dos colegas (`/upa-plantao/`) continua no GitHub Pages, sem mudança.

**O que já está pronto:**

- `plantao/_headers`: cabeçalhos de segurança, imagens guardadas no navegador e o endereço `*.pages.dev` fora do Google;
- `plantao/404.html`: página "não encontrada". Sem ela, a Cloudflare devolveria a página inicial para qualquer endereço errado;
- redirecionamento do endereço antigo, desligado até a troca (campo `endereco` em `plantao/js/config.js`);
- `mudar_endereco.mjs`, que faz a troca inteira de uma vez;
- testes: as 70 checagens das páginas passam também na simulação oficial da Cloudflare (`wrangler pages dev`), e `teste_endereco.mjs` confere a troca e o redirecionamento.

A Cloudflare tira o `.html` dos endereços com um redirecionamento (`/ranking.html` vira `/ranking`), mantendo `?gratis=1`, `?compra=ok` e o `#`. Os links antigos continuam funcionando.

### Etapa A · Site na Cloudflare (você, 10 minutos)

1. Crie uma conta grátis em `dash.cloudflare.com`.
2. **Workers & Pages** → **Create application** → aba **Pages** → **Connect to Git** (ou "Import an existing Git repository").
3. Autorize o GitHub. Em "Only select repositories", escolha só `JeanFerrante/Jarvis`.
4. Preencha:

   | Campo | Valor |
   |---|---|
   | Project name | `plantao-na-upa` (o endereço provisório vira `plantao-na-upa.pages.dev`) |
   | Production branch | `claude/gracious-dijkstra-icvza4` (o mesmo do GitHub Pages: cada atualização vai aos dois) |
   | Framework preset | None |
   | Build command | vazio (se o campo exigir algo: `exit 0`) |
   | Build output directory | `plantao` |

5. **Save and Deploy.** Em um ou dois minutos o site abre no endereço `.pages.dev`.
6. Recomendado, em **Settings → Build**:
   - **Build watch paths**, em Include paths: `plantao/*`. Assim só publica quando o site muda; o plano grátis tem 500 publicações por mês.
   - **Branch control**, em Preview branch control: **None**. Assim os outros branches do repositório não viram cópias publicadas.
7. Mande o endereço `.pages.dev` para o Claude, que testa o site lá antes do domínio.

### Etapa B · Domínio (você, 15 minutos e uma espera)

1. **Registro.br:** registre o domínio, por exemplo `plantaonaupa.com.br`. Custa cerca de R$ 40 por ano e pede CPF.
2. **Cloudflare → Add a domain:** digite o domínio e escolha o plano **Free**. A Cloudflare mostra dois servidores DNS, do tipo `nome.ns.cloudflare.com`.
3. **Registro.br:** no domínio, **DNS → Alterar servidores DNS**, cole os dois da Cloudflare e salve. A troca leva de minutos a algumas horas, e a Cloudflare avisa por e-mail quando o domínio fica ativo.
4. **Cloudflare → Workers & Pages → plantao-na-upa → Custom domains → Set up a custom domain:** coloque `plantaonaupa.com.br` e depois `www.plantaonaupa.com.br`. A Cloudflare cria os registros e o HTTPS sozinha.
5. Avise o Claude. Ele roda `node plantao-servidor/mudar_endereco.mjs https://plantaonaupa.com.br/`, que:
   - troca o canonical e as imagens de compartilhamento da landing;
   - liga o redirecionamento do endereço antigo;
   - cria o `robots.txt` e o `sitemap.xml`;
   - acerta o login no Supabase. O endereço antigo continua permitido, para ninguém se perder no meio de um login.

   Depois ele faz o push e testa no domínio.

### Etapa C · Depois da troca (você, 5 minutos)

- **Hotmart**, nos dois produtos:
  - página de vendas: `https://plantaonaupa.com.br/`
  - área de membros externa: `https://plantaonaupa.com.br/perfil`
  - página de obrigado: `https://plantaonaupa.com.br/perfil?compra=ok`

  Os links de checkout e o webhook não mudam.
- **E-mail (passo 8):** os registros da Resend entram no DNS da Cloudflare.
- **Google Search Console** (opcional): adicione o domínio e envie o `sitemap.xml`.

**O endereço antigo depois da troca:** quem abrir `jeanferrante.github.io/Jarvis/plantao/...` vai para a mesma página no domínio novo, então links já divulgados continuam valendo. O navegador guarda login, tema e teste grátis separados por endereço. Por isso, no domínio novo cada pessoa entra na conta de novo, uma vez, e quem já usou o teste grátis no endereço antigo ganha mais um.

**Planos:** o grátis da Cloudflare serve para começar ([limites](https://developers.cloudflare.com/pages/platform/limits)). Se o site virar o seu negócio principal, avalie o plano pago, que tem suporte.

---

## Como funciona uma venda, de ponta a ponta

```
Landing (/plantao/) ── "Jogar grátis" ──▶ jogo, meio plantão grátis ──▶ fim: convite para os planos
     │
     └─ "Assinar" ──▶ entrar/criar conta ──▶ checkout Hotmart (e-mail + id da conta no link)
                                                  │ pagamento aprovado
                                                  ▼
                              Hotmart ── webhook 2.0.0 ──▶ função pagamento-webhook (Supabase)
                                                  │ confere o hottok, descobre o plano pela oferta
                                                  ▼
                                   banco: assinatura ativa na conta ──▶ perfil mostra o plano
                                                                       e o jogo libera tudo
```

## Limites honestos

- **A trava do jogo fica no navegador.** O jogo é um site estático: alguém com conhecimento técnico consegue contornar a trava mexendo no código da página. O que fica protegido de verdade no servidor é o que é da conta: ranking, histórico e o registro das partidas. Para o público e o preço deste produto, é o equilíbrio usual.
- **O teste grátis é contado no navegador:** quem limpar os dados do navegador ganha outro meio plantão. Tudo bem: é marketing.
- **Sem medição de visitas.** A landing não tem nenhum analytics, para não precisar de aviso de cookies. Se quiser medir conversão, dá para pôr uma ferramenta sem cookies e atualizar a política de privacidade. Os relatórios da Hotmart já mostram as vendas por oferta.

## Checklist do dia

- [ ] Passo 1: token do Supabase salvo nos segredos de rede
- [ ] Passo 2: sessão nova rodou o script e fez o merge do `config.js` (botões deixam de dizer "Em breve")
- [ ] Passo 3: `HOTMART_HOTTOK` salvo no Supabase
- [ ] Passo 4: webhook cadastrado e "Enviar teste" com resposta 200
- [ ] Passo 5: página de vendas, entrega e obrigado com os endereços de `/plantao/`
- [ ] Passo 6: `--verificar` mostra o teste; `--ligar-cobranca` feito; compra real de teste reembolsada
- [ ] Passo 7: login com Google (recomendado)
- [ ] Passo 9: termos e privacidade preenchidos
- [ ] Divulgar: `https://jeanferrante.github.io/Jarvis/plantao/`
