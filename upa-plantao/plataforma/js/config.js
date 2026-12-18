// Configuração da plataforma (contas, ranking, planos). Lida pelas páginas da plataforma e pelo jogo.
// Com supabaseUrl e supabaseChave vazios a plataforma fica desligada: o jogo segue aberto e igual,
// sem login e sem nenhuma requisição nova. Passo a passo para ligar: docs/PLATAFORMA.md, seção 16.
window.UPA_PLATAFORMA = {
  // Supabase → Project Settings → API. A chave aqui é a PÚBLICA ("anon" ou "publishable").
  // Nunca coloque a service_role (ou "secret") neste arquivo: ele é público.
  supabaseUrl: '',
  supabaseChave: '',

  // Links de checkout do gateway de pagamento (fase 2). Vazios: os botões mostram "Em breve".
  checkout: { mensal: '', anual: '', vitalicio: '' },

  // Fase 2: exigir plano para jogar. Fica desligado até os testes terminarem.
  exigirPlano: false,

  // Para quem estiver logado: enviar a pontuação e mostrar a posição no fim do plantão.
  rankingNoJogo: true
};
