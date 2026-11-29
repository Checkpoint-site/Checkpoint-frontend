import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

export type StatusSolicitacaoModerador =
  | 'Pendente'
  | 'AguardandoSegundaAprovacao'
  | 'Aprovada'
  | 'Recusada'
  | 'Cancelada';

export interface CriarSolicitacaoModeradorRequestDto {
  motivo: string;
}

export interface RecusarSolicitacaoModeradorRequestDto {
  motivo: string;
}

export interface SolicitacaoModeradorResponseDto {
  id: number;
  idUsuarioSolicitante: number;
  nomeSolicitante: string;
  emailSolicitante: string;
  motivo: string;
  status: StatusSolicitacaoModerador;
  idPrimeiroAprovador?: number | null;
  nomePrimeiroAprovador?: string | null;
  dataPrimeiraAprovacao?: string | null;
  idSegundoAprovador?: number | null;
  nomeSegundoAprovador?: string | null;
  dataSegundaAprovacao?: string | null;
  idAvaliadorRecusa?: number | null;
  motivoRecusa?: string | null;
  dataCriacao: string;
  dataAtualizacao: string;
}

export const moderacaoApi = {
  async obterMinhaSolicitacao(): Promise<SolicitacaoModeradorResponseDto | null> {
    const resposta = await clienteApi<SolicitacaoModeradorResponseDto | undefined>(
      ENDPOINTS_API.MODERACAO.MINHA_SOLICITACAO,
      { method: 'GET' }
    );
    return resposta ?? null;
  },

  criarSolicitacao(
    dados: CriarSolicitacaoModeradorRequestDto
  ): Promise<SolicitacaoModeradorResponseDto> {
    return clienteApi<SolicitacaoModeradorResponseDto>(
      ENDPOINTS_API.MODERACAO.SOLICITACOES,
      {
        method: 'POST',
        body: JSON.stringify(dados),
      }
    );
  },

  cancelarSolicitacao(id: number): Promise<SolicitacaoModeradorResponseDto> {
    return clienteApi<SolicitacaoModeradorResponseDto>(
      ENDPOINTS_API.MODERACAO.CANCELAR_SOLICITACAO(id),
      { method: 'POST' }
    );
  },

  listarSolicitacoes(
    status?: StatusSolicitacaoModerador
  ): Promise<SolicitacaoModeradorResponseDto[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return clienteApi<SolicitacaoModeradorResponseDto[]>(
      `${ENDPOINTS_API.MODERACAO.SOLICITACOES}${query}`,
      { method: 'GET' }
    );
  },

  aprovarSolicitacao(id: number): Promise<SolicitacaoModeradorResponseDto> {
    return clienteApi<SolicitacaoModeradorResponseDto>(
      ENDPOINTS_API.MODERACAO.APROVAR_SOLICITACAO(id),
      { method: 'POST' }
    );
  },

  recusarSolicitacao(
    id: number,
    dados: RecusarSolicitacaoModeradorRequestDto
  ): Promise<SolicitacaoModeradorResponseDto> {
    return clienteApi<SolicitacaoModeradorResponseDto>(
      ENDPOINTS_API.MODERACAO.RECUSAR_SOLICITACAO(id),
      {
        method: 'POST',
        body: JSON.stringify(dados),
      }
    );
  },
};
