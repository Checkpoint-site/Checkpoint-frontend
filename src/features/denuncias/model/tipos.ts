import type {
  AcaoResolucaoDenuncia,
  CategoriaDenuncia,
  DenunciaBackendDto,
  StatusDenuncia,
  TipoAlvoDenuncia,
} from '@shared/api';

export type {
  AcaoResolucaoDenuncia,
  CategoriaDenuncia,
  DenunciaBackendDto,
  StatusDenuncia,
  TipoAlvoDenuncia,
};

export const MIN_CARACTERES_DESCRICAO_DENUNCIA = 10;
export const MAX_CARACTERES_DESCRICAO_DENUNCIA = 500;
export const MAX_CARACTERES_OBSERVACAO_DENUNCIA = 500;

export interface OpcaoCategoriaDenuncia {
  valor: CategoriaDenuncia;
  rotulo: string;
  descricao: string;
}

export const CATEGORIAS_DENUNCIA: ReadonlyArray<OpcaoCategoriaDenuncia> = [
  {
    valor: 'OfensivoOuAssedio',
    rotulo: 'Ofensivo ou assédio',
    descricao: 'Xingamentos, ataques pessoais ou discurso de ódio',
  },
  {
    valor: 'SpoilerSemAviso',
    rotulo: 'Spoiler sem aviso',
    descricao: 'Revela partes importantes sem marcação de spoiler',
  },
  {
    valor: 'Spam',
    rotulo: 'Spam ou propaganda',
    descricao: 'Links suspeitos, repetição abusiva ou autopromoção',
  },
  {
    valor: 'ConteudoImproprio',
    rotulo: 'Conteúdo impróprio',
    descricao: 'Material inadequado ou fora das diretrizes da comunidade',
  },
  {
    valor: 'Outro',
    rotulo: 'Outro motivo',
    descricao: 'Outra violação que merece atenção da moderação',
  },
];

export const ROTULOS_CATEGORIA_DENUNCIA: Record<CategoriaDenuncia, string> = {
  Spam: 'Spam ou propaganda',
  OfensivoOuAssedio: 'Ofensivo ou assédio',
  SpoilerSemAviso: 'Spoiler sem aviso',
  ConteudoImproprio: 'Conteúdo impróprio',
  Outro: 'Outro motivo',
};

export const ROTULOS_TIPO_ALVO_DENUNCIA: Record<TipoAlvoDenuncia, string> = {
  Post: 'Review',
  Comentario: 'Comentário',
  Usuario: 'Jogador',
};

export const METADADOS_STATUS_DENUNCIA: Record<
  StatusDenuncia,
  { rotulo: string; classeBadge: string }
> = {
  Pendente: {
    rotulo: 'Pendente',
    classeBadge: 'border-ember-400/35 bg-fire-500/15 text-ember-300',
  },
  Resolvida: {
    rotulo: 'Resolvida',
    classeBadge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  Descartada: {
    rotulo: 'Descartada',
    classeBadge: 'border-night-600 bg-night-800/80 text-night-300',
  },
};
