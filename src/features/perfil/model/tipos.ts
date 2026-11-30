export interface JogoResumoPerfil {
  id?: string;
  idJogo?: number;
  steamAppId: number;
  nome: string;
  imagemCapaUrl: string;
  generoPrincipal?: string;
  anoLancamento?: number;
  notaMetacritic?: number;
  percentualDesconto?: number;
  avaliacaoUsuario?: number;
  statusUsuario?: 'zerado' | 'jogando' | 'quero_jogar' | 'abandonado';
  jogado?: boolean;
  favorito?: boolean;
  queroJogar?: boolean;
  dataRegistro?: string;
  atualizadoEmIso?: string;
}

export type JogoResumo = JogoResumoPerfil;

export interface EstanteFavoritos {
  idCatalogo: number;
  exibirNoTopoPerfil: boolean;
  jogoDestaquePerfilId?: number | null;
  observacaoDestaque?: string | null;
  totalJogos: number;
  dataAtualizacao: string;
  jogos: JogoResumoPerfil[];
}

export interface EstantePretendeJogar {
  idCatalogo: number;
  nivelPrioridade: number;
  notificarEmPromocao: boolean;
  metaAnoConclusao?: number | null;
  totalJogos: number;
  dataAtualizacao: string;
  jogos: JogoResumoPerfil[];
}

export interface EstantesUsuario {
  idUsuario: number;
  favoritos: EstanteFavoritos;
  pretendeJogar: EstantePretendeJogar;
}

export type { DadosCustomizadosPerfil } from '@shared/lib';

export interface UsuarioResumoConexao {
  id: number;
  /** Código público opaco, usado na URL do perfil. */
  codigo?: string;
  nome: string;
  handle?: string;
  fotoPerfil?: string | null;
}

export interface PerfilUsuario {
  id: number;
  nome: string;
  email: string;
  fotoPerfil?: string | null;
  biografiaGamer?: string;
  quantidadeSeguidores: number;
  quantidadeSeguindo: number;
  seguidores: UsuarioResumoConexao[];
  seguindo: UsuarioResumoConexao[];
  totalJogos: number;
  jogosFinalizadosAno: number;
  totalAvaliacoes: number;
  totalReviews: number;
  totalPretendeJogar: number;
  mediaFogueirasUsuario: number;
  favoritos: JogoResumoPerfil[];
  pretendeJogar: JogoResumoPerfil[];
  atividadeRecente: JogoResumoPerfil[];
  distribuicaoNotas: Record<number, number>;
}
