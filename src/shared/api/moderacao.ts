import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

export type StatusSolicitacaoModerador =
  | 'Pendente'
  | 'AguardandoSegundaAprovacao'
  | 'Aprovada'
  | 'Recusada'
  | 'Cancelada'
  | 'Revogada';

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

export type TipoAcaoModeracao =
  | 'PostRemovido'
  | 'ComentarioRemovido'
  | 'SpoilerPostAlterado'
  | 'SpoilerComentarioAlterado'
  | 'UsuarioSuspenso'
  | 'SuspensaoRemovida'
  | 'UsuarioBanido'
  | 'ModeradorRebaixado'
  | 'DenunciaResolvida'
  | 'DenunciaDescartada';

export interface SituacaoUsuarioModeracaoDto {
  idUsuario: number;
  nome: string;
  tipoPerfil: 'Regular' | 'Moderador' | 'Admin';
  suspensoAte?: string | null;
  suspenso: boolean;
  podeSuspender: boolean;
  podeBanir: boolean;
  podeRebaixar: boolean;
}

export interface AcaoModeracaoDto {
  id: number;
  tipo: TipoAcaoModeracao;
  idModerador: number;
  nomeModerador: string;
  perfilModerador: string;
  idUsuarioAlvo?: number | null;
  nomeUsuarioAlvo?: string | null;
  codigoUsuarioAlvo?: string | null;
  idPost?: number | null;
  idComentario?: number | null;
  motivo?: string | null;
  descricao: string;
  dataCriacao: string;
}

export interface ModeradorDto {
  id: number;
  nome: string;
  codigoPublico: string;
  fotoPerfil?: string | null;
  totalAcoes: number;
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

  // ---------- Conteúdo (Moderador e Admin) ----------

  removerPost(idPost: number, motivo: string): Promise<void> {
    return clienteApi<void>(ENDPOINTS_API.MODERACAO.REMOVER_POST(idPost), {
      method: 'DELETE',
      body: JSON.stringify({ motivo }),
    });
  },

  removerComentario(idComentario: number, motivo: string): Promise<void> {
    return clienteApi<void>(ENDPOINTS_API.MODERACAO.REMOVER_COMENTARIO(idComentario), {
      method: 'DELETE',
      body: JSON.stringify({ motivo }),
    });
  },

  alterarSpoilerPost(idPost: number, temSpoiler: boolean): Promise<{ temSpoiler: boolean }> {
    return clienteApi<{ temSpoiler: boolean }>(ENDPOINTS_API.MODERACAO.SPOILER_POST(idPost), {
      method: 'PATCH',
      body: JSON.stringify({ temSpoiler }),
    });
  },

  alterarSpoilerComentario(
    idComentario: number,
    temSpoiler: boolean
  ): Promise<{ temSpoiler: boolean }> {
    return clienteApi<{ temSpoiler: boolean }>(
      ENDPOINTS_API.MODERACAO.SPOILER_COMENTARIO(idComentario),
      {
        method: 'PATCH',
        body: JSON.stringify({ temSpoiler }),
      }
    );
  },

  // ---------- Usuários (Moderador e Admin) ----------

  obterSituacaoUsuario(idUsuario: number): Promise<SituacaoUsuarioModeracaoDto> {
    return clienteApi<SituacaoUsuarioModeracaoDto>(
      ENDPOINTS_API.MODERACAO.SITUACAO_USUARIO(idUsuario),
      { method: 'GET' }
    );
  },

  suspenderUsuario(
    idUsuario: number,
    duracaoHoras: number,
    motivo: string
  ): Promise<SituacaoUsuarioModeracaoDto> {
    return clienteApi<SituacaoUsuarioModeracaoDto>(
      ENDPOINTS_API.MODERACAO.SUSPENDER_USUARIO(idUsuario),
      {
        method: 'POST',
        body: JSON.stringify({ duracaoHoras, motivo }),
      }
    );
  },

  removerSuspensao(idUsuario: number): Promise<SituacaoUsuarioModeracaoDto> {
    return clienteApi<SituacaoUsuarioModeracaoDto>(
      ENDPOINTS_API.MODERACAO.REMOVER_SUSPENSAO(idUsuario),
      { method: 'DELETE' }
    );
  },

  // ---------- Somente Admin ----------

  banirUsuario(idUsuario: number, motivo: string): Promise<void> {
    return clienteApi<void>(ENDPOINTS_API.MODERACAO.BANIR_USUARIO(idUsuario), {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    });
  },

  rebaixarModerador(idUsuario: number): Promise<void> {
    return clienteApi<void>(ENDPOINTS_API.MODERACAO.REBAIXAR_MODERADOR(idUsuario), {
      method: 'POST',
    });
  },

  listarModeradores(): Promise<ModeradorDto[]> {
    return clienteApi<ModeradorDto[]>(ENDPOINTS_API.MODERACAO.MODERADORES, {
      method: 'GET',
    });
  },

  listarHistorico(limite = 50): Promise<AcaoModeracaoDto[]> {
    return clienteApi<AcaoModeracaoDto[]>(
      `${ENDPOINTS_API.MODERACAO.HISTORICO}?limite=${limite}`,
      { method: 'GET' }
    );
  },
};
