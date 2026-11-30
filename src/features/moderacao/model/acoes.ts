import { decodificarPayloadToken } from '@shared/lib';
import type { TipoAcaoModeracao } from '@shared/api';
import { obterIdUsuarioDoPayload, obterPerfilUsuarioDoPayload } from './tipos';

/** Espelha ModeracaoService.TamanhoMinimoMotivo / TamanhoMaximoMotivo no backend. */
export const MIN_CARACTERES_MOTIVO_MODERACAO = 5;
export const MAX_CARACTERES_MOTIVO_MODERACAO = 500;

export interface OpcaoDuracaoPenalidade {
  horas: number;
  rotulo: string;
}

export const DURACOES_PENALIDADE: ReadonlyArray<OpcaoDuracaoPenalidade> = [
  { horas: 1, rotulo: '1 hora' },
  { horas: 24, rotulo: '1 dia' },
  { horas: 72, rotulo: '3 dias' },
  { horas: 168, rotulo: '7 dias' },
  { horas: 720, rotulo: '30 dias' },
];

export const ROTULOS_ACAO_MODERACAO: Record<TipoAcaoModeracao, string> = {
  PostRemovido: 'Review removida',
  ComentarioRemovido: 'Comentário removido',
  SpoilerPostAlterado: 'Spoiler em review',
  SpoilerComentarioAlterado: 'Spoiler em comentário',
  UsuarioSuspenso: 'Penalidade',
  SuspensaoRemovida: 'Penalidade encerrada',
  UsuarioBanido: 'Banimento',
  ModeradorRebaixado: 'Saiu da moderação',
  DenunciaResolvida: 'Denúncia resolvida',
  DenunciaDescartada: 'Denúncia descartada',
};

export interface PapelModeracao {
  idUsuario: number | null;
  podeModerar: boolean;
  ehAdmin: boolean;
}

/**
 * Papel do usuário logado segundo o token. O backend confere o perfil real a cada
 * requisição, então isto só decide o que mostrar na tela.
 */
export function obterPapelModeracaoAtual(): PapelModeracao {
  const payload = decodificarPayloadToken();
  const perfil = obterPerfilUsuarioDoPayload(payload);
  return {
    idUsuario: obterIdUsuarioDoPayload(payload),
    podeModerar: perfil === 'Moderador' || perfil === 'Admin',
    ehAdmin: perfil === 'Admin',
  };
}
