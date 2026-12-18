// Configuração da plataforma (contas, ranking, planos). Lida pelas páginas da plataforma e pelo jogo.
// Com supabaseUrl e supabaseChave vazios a plataforma fica desligada: o jogo segue aberto e igual,
// sem login e sem nenhuma requisição nova. Passo a passo para ligar: docs/PLATAFORMA.md, seção 16.
window.UPA_PLATAFORMA = {
  // Supabase → Project Settings → API. A chave aqui é a PÚBLICA ("anon" ou "publishable").
  // Nunca coloque a service_role (ou "secret") neste arquivo: ele é público.
  supabaseUrl: '',
  supabaseChave: '',

  // Links de checkout da Hotmart (https://pay.hotmart.com/...), um por plano. Vazios: os botões mostram
  // "Em breve". Preenchidos: quem está logado vai para o pagamento com o e-mail já preenchido e o id da
  // conta no link (xcod), para a compra cair na conta certa. (Um link da Kiwify também funcionaria.)
  checkout: { mensal: '', anual: '', vitalicio: '' },

  // Para quem estiver logado: enviar a pontuação e mostrar a posição no fim do plantão.
  rankingNoJogo: true

  // A cobrança (exigir plano para jogar) NÃO fica aqui: liga e desliga no Supabase, na tabela
  // "ajustes" (exigir_plano), para ninguém burlar mexendo neste arquivo. Começa desligada.
};
