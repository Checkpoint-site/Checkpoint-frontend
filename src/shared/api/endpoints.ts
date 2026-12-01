/**
 * Mapeamento centralizado dos Endpoints do Checkpoint-backend (.NET 10)
 * Baseado em Api/Program.cs -> app.MapGroup("/api/v1")
 */
export const ENDPOINTS_API = {
  AUTENTICACAO: {
    LOGIN: '/login',
    CADASTRO: '/cadastro',
    VERIFICAR_DISPONIBILIDADE: '/cadastro/verificar-disponibilidade',
    SOLICITAR_CODIGO: '/cadastro/solicitar-codigo',
  },
  VITRINE: {
    HOME: '/vitrine/home',
    /** Endpoint de fallback quando ainda não existem jogos salvos no banco */
    FALLBACK: '/vitrine/fallback',
  },
  CATALOGO: {
    BUSCA: '/jogos/busca',
    DESTAQUES: '/jogos/destaques',
    TENDENCIAS_GENEROS: '/jogos/tendencias/generos',
    USUARIOS_POPULARES: '/jogos/comunidade/usuarios-populares',
    DETALHES: (steamAppId: number) => `/jogos/${steamAppId}`,
  },
  POSTS: {
    RECENTES: '/posts',
    DETALHES: (idPost: number) => `/posts/${idPost}`,
    POR_JOGO: (steamAppId: number) => `/posts/jogo/${steamAppId}`,
    EXCLUIR: (idPost: number) => `/posts/${idPost}`,
    CURTIR: (idPost: number) => `/posts/${idPost}/curtir`,
    COMENTARIOS: (idPost: number) => `/posts/${idPost}/comentarios`,
    CURTIR_COMENTARIO: (idComentario: number) =>
      `/posts/comentarios/${idComentario}/curtir`,
  },
  DIARIO: {
    ME: '/diario/me',
    AVALIAR_JOGO: (steamAppId: number) => `/diario/jogos/${steamAppId}/avaliacao`,
    ALTERNAR_JOGADO: (steamAppId: number) => `/diario/jogos/${steamAppId}/jogado`,
  },
  ESTANTES: {
    ME: '/estantes/me',
    MINHAS: '/estantes/me',
    PROMOCOES_PRETENDE_JOGAR: '/estantes/pretende-jogar/promocoes',
    CONFIG_FAVORITOS: '/estantes/favoritos/configuracoes',
    CONFIG_PRETENDE_JOGAR: '/estantes/pretende-jogar/configuracoes',
    ALTERAR_JOGO: (
      tipoEstante: 'favoritos' | 'pretende-jogar',
      steamAppId: number
    ) => `/estantes/${tipoEstante}/jogos/${steamAppId}`,
  },
  MODERACAO: {
    SOLICITACOES: '/moderacao/solicitacoes',
    MINHA_SOLICITACAO: '/moderacao/solicitacoes/minha',
    CANCELAR_SOLICITACAO: (id: number) => `/moderacao/solicitacoes/${id}/cancelar`,
    APROVAR_SOLICITACAO: (id: number) => `/moderacao/solicitacoes/${id}/aprovar`,
    RECUSAR_SOLICITACAO: (id: number) => `/moderacao/solicitacoes/${id}/recusar`,
    REMOVER_POST: (idPost: number) => `/moderacao/posts/${idPost}`,
    SPOILER_POST: (idPost: number) => `/moderacao/posts/${idPost}/spoiler`,
    REMOVER_COMENTARIO: (idComentario: number) => `/moderacao/comentarios/${idComentario}`,
    SPOILER_COMENTARIO: (idComentario: number) =>
      `/moderacao/comentarios/${idComentario}/spoiler`,
    SITUACAO_USUARIO: (idUsuario: number) => `/moderacao/usuarios/${idUsuario}`,
    SUSPENDER_USUARIO: (idUsuario: number) => `/moderacao/usuarios/${idUsuario}/suspender`,
    REMOVER_SUSPENSAO: (idUsuario: number) => `/moderacao/usuarios/${idUsuario}/suspensao`,
    BANIR_USUARIO: (idUsuario: number) => `/moderacao/usuarios/${idUsuario}/banir`,
    REBAIXAR_MODERADOR: (idUsuario: number) => `/moderacao/usuarios/${idUsuario}/rebaixar`,
    MODERADORES: '/moderacao/moderadores',
    HISTORICO: '/moderacao/historico',
  },
  NOTIFICACOES: {
    LISTAR: '/notificacoes',
    CONTADOR_NAO_LIDAS: '/notificacoes/nao-lidas/contador',
    MARCAR_LIDA: (idNotificacao: number) => `/notificacoes/${idNotificacao}/lida`,
    LER_TODAS: '/notificacoes/ler-todas',
    EXCLUIR: (idNotificacao: number) => `/notificacoes/${idNotificacao}`,
  },
  USUARIOS: {
    ME: '/usuarios/me',
    MINHA_FOTO: '/usuarios/me/foto',
    FOTO: (idUsuario: number) => `/usuarios/${idUsuario}/foto`,
    MEUS_SEGUIDORES: '/usuarios/me/seguidores',
    MEU_SEGUINDO: '/usuarios/me/seguindo',
    PERFIL_PUBLICO: (codigoPublico: string) =>
      `/usuarios/${encodeURIComponent(codigoPublico)}`,
    SEGUIR: (idUsuario: number) => `/usuarios/${idUsuario}/seguir`,
  },
  RECOMENDACOES: {
    PARA_VOCE: '/recomendacoes/para-voce',
    JOGADORES_COMPATIVEIS: '/recomendacoes/jogadores-compativeis',
    COMPATIBILIDADE: (idUsuario: number) => `/recomendacoes/compatibilidade/${idUsuario}`,
    JOGOS_SIMILARES: (steamAppId: number) => `/recomendacoes/jogos/${steamAppId}/similares`,
  },
  PESQUISA: {
    GLOBAL: '/pesquisa',
  },
  CONTA: {
    RAIZ: '/conta',
    SENHA: '/conta/senha',
    EMAIL: '/conta/email',
    SOLICITAR_TROCA_EMAIL: '/conta/email/solicitar-codigo',
  },
  DENUNCIAS: {
    RAIZ: '/denuncias',
    RESOLVER: (idDenuncia: number) => `/denuncias/${idDenuncia}/resolver`,
    DESCARTAR: (idDenuncia: number) => `/denuncias/${idDenuncia}/descartar`,
  },
} as const;
