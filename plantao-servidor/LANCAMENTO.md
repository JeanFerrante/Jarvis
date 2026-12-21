# Lançamento do Plantão na UPA (versão paga)

Este é o passo a passo para colocar a venda no ar. Cada passo diz quem faz: **você**, nas suas contas, ou **o Claude**, numa sessão nova. Nenhum segredo (token, hottok, senha) entra no repositório nem no chat.

## Situação (21/12/2026)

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
  - webhook (`teste_webhook.mjs`, 65 verificações)
  - script de configuração (`teste_configurar.mjs`, 31 verificações)
  - páginas e jogo no navegador (`teste_paginas.mjs`, com o fluxo do teste grátis)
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
2. aplica as migrações 0001 e 0002;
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

## Domínio e estrutura próprios (recomendado logo depois do lançamento)

Hoje o site está em `jeanferrante.github.io/Jarvis/plantao/`, dentro do repositório do Jarvis. Para um produto pago, o melhor é ter endereço e casa próprios.

**Por quê:**

- passa confiança ("plantaonaupa.com.br" em vez de "github.io/Jarvis");
- habilita o e-mail próprio (passo 8);
- separa o produto do assistente Jarvis;
- algumas versões da [documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) dizem que ele não é para hospedar negócio online ou site voltado principalmente a vendas. A página atual é menos explícita, mas para um produto à venda é mais seguro não depender disso.

**Proposta:**

1. **Domínio** no Registro.br (`.com.br`, cerca de R$ 40 por ano), por exemplo `plantaonaupa.com.br`. A disponibilidade é conferida na hora, no site.
2. **Repositório próprio** no GitHub, por exemplo `plantao-na-upa`, com o conteúdo de `plantao/` na raiz e `plantao-servidor/` ao lado. Todos os caminhos de `plantao/` são relativos, então a mudança é só copiar.
3. **Hospedagem** na Cloudflare Pages, ligada a esse repositório: publica sozinha a cada push, com HTTPS e CDN.
   - O plano grátis serve para começar; a Cloudflare descreve o grátis como voltado a projetos pessoais, então avalie o plano pago quando o produto virar o seu negócio principal ([limites](https://developers.cloudflare.com/pages/platform/limits)).
   - Alternativa: GitHub Pages no repositório novo, com um arquivo `CNAME` e os registros DNS do GitHub.
4. **DNS** do domínio apontando para a hospedagem e os registros da Resend para o e-mail. Um e-mail de contato no domínio (ex.: `contato@`) pode ser só um redirecionamento grátis para o seu.
5. **Depois da troca:**
   - rodar `node configurar_supabase.mjs --site https://plantaonaupa.com.br/`;
   - atualizar os três endereços da Hotmart (passo 5);
   - trocar `canonical`, `og:url` e `og:image` em `plantao/index.html` (o Claude faz).

   Os links de checkout e o webhook não mudam.

Quando tiver o domínio (e, se quiser, o repositório novo), é só pedir: o Claude faz a migração inteira e testa.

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
