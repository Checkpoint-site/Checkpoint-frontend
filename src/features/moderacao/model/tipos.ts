import type {
  StatusSolicitacaoModerador,
  SolicitacaoModeradorResponseDto,
  CriarSolicitacaoModeradorRequestDto,
  RecusarSolicitacaoModeradorRequestDto,
} from '@shared/api';
import type { PayloadJwt } from '@shared/lib';

export type {
  StatusSolicitacaoModerador,
  SolicitacaoModeradorResponseDto,
  CriarSolicitacaoModeradorRequestDto,
  RecusarSolicitacaoModeradorRequestDto,
};

export type TipoPerfilUsuario = 'Regular' | 'Moderador' | 'Admin';

export const MIN_CARACTERES_MOTIVO_SOLICITACAO = 10;
export const MAX_CARACTERES_MOTIVO_SOLICITACAO = 500;
export const MIN_CARACTERES_MOTIVO_RECUSA = 5;
export const MAX_CARACTERES_MOTIVO_RECUSA = 500;

export interface MetadadosStatusModeracao {
  rotulo: string;
  descricaoCurta: string;
  classeBadge: string;
}

export const METADADOS_STATUS_MODERACAO: Record<
  StatusSolicitacaoModerador,
  MetadadosStatusModeracao
> = {
  Pendente: {
    rotulo: 'Pendente',
    descricaoCurta: 'Aguardando a primeira análise da equipe de moderação.',
    classeBadge:
      'border-ember-400/35 bg-fire-500/15 text-ember-300',
  },
  AguardandoSegundaAprovacao: {
    rotulo: 'Aguardando 2ª aprovação',
    descricaoCurta:
      'Já recebeu a primeira aprovação e aguarda a confirmação de outro moderador ou administrador.',
    classeBadge:
      'border-fire-400/45 bg-fire-500/20 text-fire-300',
  },
  Aprovada: {
    rotulo: 'Aprovada',
    descricaoCurta: 'Sua conta foi promovida para Moderador do Checkpoint.',
    classeBadge:
      'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  Recusada: {
    rotulo: 'Recusada',
    descricaoCurta:
      'Sua última solicitação não foi aprovada. Você pode revisar o motivo e enviar um novo pedido.',
    classeBadge:
      'border-red-500/40 bg-red-950/50 text-red-300',
  },
  Revogada: {
    rotulo: 'Revogada',
    descricaoCurta:
      'Você foi moderador, mas um administrador removeu esse acesso. Você pode pedir de novo.',
    classeBadge:
      'border-night-600 bg-night-800/80 text-night-300',
  },
  Cancelada: {
    rotulo: 'Cancelada',
    descricaoCurta:
      'Esta solicitação foi cancelada por você. Quando quiser, pode enviar uma nova.',
    classeBadge:
      'border-night-600 bg-night-800/80 text-night-300',
  },
};

const CLAIM_ROLE_MS =
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

export function obterPerfilUsuarioDoPayload(
  payload: PayloadJwt | null
): TipoPerfilUsuario {
  if (!payload) return 'Regular';

  const valorBruto =
    (typeof payload.role === 'string' ? payload.role : undefined) ??
    (typeof payload[CLAIM_ROLE_MS] === 'string'
      ? (payload[CLAIM_ROLE_MS] as string)
      : undefined);

  if (!valorBruto) return 'Regular';

  const normalizado = valorBruto.trim().toLowerCase();
  if (normalizado === 'admin') return 'Admin';
  if (normalizado === 'moderador') return 'Moderador';
  return 'Regular';
}

export function obterIdUsuarioDoPayload(
  payload: PayloadJwt | null
): number | null {
  if (!payload) return null;
  const bruto = payload.sub ?? payload.nameid;
  if (typeof bruto !== 'string' && typeof bruto !== 'number') return null;
  const numero = Number(bruto);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export function rotuloPerfilUsuario(perfil: TipoPerfilUsuario): string {
  switch (perfil) {
    case 'Admin':
      return 'Administrador';
    case 'Moderador':
      return 'Moderador';
    default:
      return 'Jogador';
  }
}

export function solicitacaoEstaAberta(
  status: StatusSolicitacaoModerador
): boolean {
  return status === 'Pendente' || status === 'AguardandoSegundaAprovacao';
}

export function formatarDataHoraModeracao(iso?: string | null): string {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(data);
}
