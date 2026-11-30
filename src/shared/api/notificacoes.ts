import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

export type TipoNotificacaoBackend =
  | 'CurtidaPost'
  | 'ComentarioPost'
  | 'CurtidaComentario'
  | 'SolicitacaoModeradorPrimeiraAprovacao'
  | 'SolicitacaoModeradorAprovada'
  | 'SolicitacaoModeradorRecusada'
  | 'ModeradorRebaixado'
  | 'SpoilerAlteradoNoPost'
  | 'NovaSolicitacaoModerador'
  | 'PromocaoJogo'
  | 'NovoSeguidor'
  | 'AcaoModeracaoRegistrada'
  | 'PostRemovidoPorModeracao'
  | 'ComentarioRemovidoPorModeracao'
  | 'SpoilerAlteradoNoComentario'
  | 'ContaSuspensa'
  | 'SuspensaoRemovida'
  | 'NovaDenuncia'
  | 'DenunciaAnalisada';

export interface NotificacaoBackendDto {
  idNotificacao: number;
  tipo: TipoNotificacaoBackend;
  titulo: string;
  mensagem: string;
  linkDestino?: string | null;
  idReferencia?: number | null;
  lida: boolean;
  tempoAtras: string;
  dataCriacao: string;
  dataLeitura?: string | null;
  idUsuarioOrigem?: number | null;
  nomeUsuarioOrigem?: string | null;
  fotoPerfilUsuarioOrigem?: string | null;
}

export interface PromocaoNotificacaoBackendDto {
  idJogo: number;
  steamAppId: number;
  nome: string;
  imagem: string;
  precoOriginalCentavos?: number | null;
  precoFinalCentavos?: number | null;
  percentualDesconto: number;
  consultadoEm?: string;
}

export interface ResumoNotificacoesBackendDto {
  totalNaoLidas: number;
  notificacoesPromocaoAtivas: boolean;
  itens: NotificacaoBackendDto[];
  promocoes: PromocaoNotificacaoBackendDto[];
}

export interface ContadorNotificacoesBackendDto {
  totalNaoLidas: number;
}

export interface MarcarTodasLidasBackendDto {
  quantidadeMarcadas: number;
}

export const notificacoesApi = {
  listar(opcoes?: {
    apenasNaoLidas?: boolean;
    limite?: number;
    incluirPromocoes?: boolean;
  }): Promise<ResumoNotificacoesBackendDto> {
    const params = new URLSearchParams();
    if (opcoes?.apenasNaoLidas !== undefined) {
      params.set('apenasNaoLidas', String(opcoes.apenasNaoLidas));
    }
    if (opcoes?.limite !== undefined) {
      params.set('limite', String(opcoes.limite));
    }
    if (opcoes?.incluirPromocoes !== undefined) {
      params.set('incluirPromocoes', String(opcoes.incluirPromocoes));
    }

    const query = params.toString();
    const sufixo = query ? `?${query}` : '';
    return clienteApi<ResumoNotificacoesBackendDto>(
      `${ENDPOINTS_API.NOTIFICACOES.LISTAR}${sufixo}`,
      { method: 'GET' }
    );
  },

  contarNaoLidas(): Promise<ContadorNotificacoesBackendDto> {
    return clienteApi<ContadorNotificacoesBackendDto>(
      ENDPOINTS_API.NOTIFICACOES.CONTADOR_NAO_LIDAS,
      { method: 'GET' }
    );
  },

  marcarComoLida(idNotificacao: number): Promise<NotificacaoBackendDto> {
    return clienteApi<NotificacaoBackendDto>(
      ENDPOINTS_API.NOTIFICACOES.MARCAR_LIDA(idNotificacao),
      { method: 'PATCH' }
    );
  },

  marcarTodasComoLidas(): Promise<MarcarTodasLidasBackendDto> {
    return clienteApi<MarcarTodasLidasBackendDto>(
      ENDPOINTS_API.NOTIFICACOES.LER_TODAS,
      { method: 'PATCH' }
    );
  },

  excluir(idNotificacao: number): Promise<void> {
    return clienteApi<void>(
      ENDPOINTS_API.NOTIFICACOES.EXCLUIR(idNotificacao),
      { method: 'DELETE' }
    );
  },
};
