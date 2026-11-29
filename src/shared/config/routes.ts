export const ROTAS = {
  INICIO: '/',
  LOGIN: '/login',
  CADASTRO: '/cadastro',
  PERFIL: '/perfil',
  PERFIL_USUARIO: '/perfil/:identificador',
  JOGO: '/jogo/:id',
  AVALIAR_JOGO: '/jogo/:id/avaliar',
  REVIEW: '/review/:id',
  CONFIGURACOES: '/configuracoes',
} as const;

export const rotaJogo = (id: string) => `/jogo/${encodeURIComponent(id)}`;
export const rotaAvaliarJogo = (id: string) => `/jogo/${encodeURIComponent(id)}/avaliar`;
export const rotaReview = (id: string) => `/review/${encodeURIComponent(id)}`;
export const rotaPerfilUsuario = (identificador: string | number) => {
  const limpo = String(identificador).trim().replace(/^@/, '');
  return `/perfil/${encodeURIComponent(limpo || 'jogador')}`;
};

export const ROUTES = {
  HOME: ROTAS.INICIO,
  LOGIN: ROTAS.LOGIN,
  REGISTER: ROTAS.CADASTRO,
  PROFILE: ROTAS.PERFIL,
  USER_PROFILE: ROTAS.PERFIL_USUARIO,
  GAME: ROTAS.JOGO,
  RATE_GAME: ROTAS.AVALIAR_JOGO,
  REVIEW: ROTAS.REVIEW,
  SETTINGS: ROTAS.CONFIGURACOES,
} as const;
