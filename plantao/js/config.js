// Configuração do site pago (plantao/): landing, contas, ranking, planos e o jogo em plantao/jogo/.
// Com supabaseUrl e supabaseChave vazios, a parte de contas fica desligada: os botões de compra mostram
// "Em breve" (para ninguém pagar antes de o webhook existir) e o jogo abre inteiro, sem login.
// Para ligar: plantao-servidor/LANCAMENTO.md (o script configurar_supabase.mjs preenche os dois campos).
window.UPA_PLATAFORMA = {
  // Supabase → Project Settings → API. A chave aqui é a PÚBLICA ("anon" ou "publishable").
  // Nunca coloque a service_role (ou "secret") neste arquivo: ele é público.
  supabaseUrl: 'https://arjivxbrrgwftpnkcnga.supabase.co',
  supabaseChave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFyaml2eGJycmd3ZnRwbmtjbmdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NDIyNjMsImV4cCI6MjExMzIxODI2M30._ViBwtH8hWsELK1SSjDNOGm494P6ADIHoYfAk6tOHlI',

  // Links de checkout da Hotmart, um por plano. Quem está logado vai para o pagamento com o e-mail já
  // preenchido e o id da conta no link (xcod), para a compra cair na conta certa.
  checkout: {
    mensal: 'https://pay.hotmart.com/Q109049723F?off=5zsbpic5',
    anual: 'https://pay.hotmart.com/Q109049723F?off=3n24s3pp',
    vitalicio: 'https://pay.hotmart.com/G109051937C?off=j9vhvxp4'
  },

  // Teste grátis: quantos meios plantões completos cada navegador joga sem plano (0 = sem limite).
  // Só vale com a cobrança ligada no Supabase (tabela ajustes: exigir_plano e demo_meio_plantao).
  testeGratis: 1,

  // Botão "Continuar com o Google" na página de entrar. Fica escondido até o Google ser ligado no Supabase
  // (Authentication → Providers → Google); o configurar_supabase.mjs acerta este valor sozinho.
  google: false,

  // Para quem estiver logado: enviar a pontuação e mostrar a posição no fim do plantão.
  rankingNoJogo: true,

  // Endereço próprio do site, quando houver (por exemplo 'https://plantaonaupa.com.br/'). Preenchido, quem
  // abrir o endereço antigo (jeanferrante.github.io/Jarvis/plantao/...) vai para a mesma página no novo.
  // Quem preenche é o plantao-servidor/mudar_endereco.mjs, junto com o resto da troca.
  endereco: ''

  // A cobrança (exigir plano para jogar) NÃO fica aqui: liga e desliga no Supabase, na tabela
  // "ajustes" (exigir_plano), para ninguém burlar mexendo neste arquivo.
};

// Endereço antigo → endereço próprio (só age no github.io, e só com "endereco" preenchido).
(function () {
  var novo = window.UPA_PLATAFORMA.endereco, antigo = '/Jarvis/plantao/';
  if (!novo || location.hostname !== 'jeanferrante.github.io' || location.pathname.indexOf(antigo) !== 0) return;
  try {
    var alvo = new URL(location.pathname.slice(antigo.length) + location.search + location.hash, novo);
    if (alvo.origin !== location.origin) location.replace(alvo.href);
  } catch (e) { /* endereço inválido: fica onde está */ }
})();
