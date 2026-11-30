import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

export type TipoAlvoDenuncia = 'Post' | 'Comentario' | 'Usuario';

export type CategoriaDenuncia =
  | 'Spam'
  | 'OfensivoOuAssedio'
  | 'SpoilerSemAviso'
  | 'ConteudoImproprio'
  | 'Outro';

export type StatusDenuncia = 'Pendente' | 'Resolvida' | 'Descartada';

export type AcaoResolucaoDenuncia =
  | 'ApenasResolver'
  | 'RemoverConteudo'
  | 'MarcarSpoiler';

export interface CriarDenunciaRequestDto {
  tipoAlvo: TipoAlvoDenuncia;
  idAlvo: number;
  categoria: CategoriaDenuncia;
  descricao: string;
}

export interface ResolverDenunciaRequestDto {
  acao: AcaoResolucaoDenuncia;
  observacao?: string;
}

export interface DescartarDenunciaRequestDto {
  observacao?: string;
}

export interface DenunciaBackendDto {
  idDenuncia: number;
  idUsuarioDenunciante: number;
  nomeDenunciante: string;
  codigoPublicoDenunciante: string;
  tipoAlvo: TipoAlvoDenuncia;
  idPost?: number | null;
  idComentario?: number | null;
  idUsuarioAlvo?: number | null;
  nomeUsuarioAlvo?: string | null;
  codigoPublicoUsuarioAlvo?: string | null;
  previaConteudoAlvo?: string | null;
  linkAlvo?: string | null;
  categoria: CategoriaDenuncia;
  descricao: string;
  status: StatusDenuncia;
  idAvaliador?: number | null;
  nomeAvaliador?: string | null;
  observacaoResolucao?: string | null;
  tempoAtras: string;
  dataCriacao: string;
  dataResolucao?: string | null;
}

export interface ListaDenunciasBackendDto {
  totalPendentes: number;
  itens: DenunciaBackendDto[];
}

export const denunciasApi = {
  criar(dados: CriarDenunciaRequestDto): Promise<DenunciaBackendDto> {
    return clienteApi<DenunciaBackendDto>(ENDPOINTS_API.DENUNCIAS.RAIZ, {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  listar(opcoes?: {
    status?: StatusDenuncia;
    tipoAlvo?: TipoAlvoDenuncia;
    limite?: number;
  }): Promise<ListaDenunciasBackendDto> {
    const params = new URLSearchParams();
    if (opcoes?.status) params.set('status', opcoes.status);
    if (opcoes?.tipoAlvo) params.set('tipoAlvo', opcoes.tipoAlvo);
    if (opcoes?.limite !== undefined) params.set('limite', String(opcoes.limite));

    const query = params.toString();
    const sufixo = query ? `?${query}` : '';
    return clienteApi<ListaDenunciasBackendDto>(
      `${ENDPOINTS_API.DENUNCIAS.RAIZ}${sufixo}`,
      { method: 'GET' }
    );
  },

  resolver(
    idDenuncia: number,
    dados: ResolverDenunciaRequestDto
  ): Promise<DenunciaBackendDto> {
    return clienteApi<DenunciaBackendDto>(
      ENDPOINTS_API.DENUNCIAS.RESOLVER(idDenuncia),
      {
        method: 'POST',
        body: JSON.stringify(dados),
      }
    );
  },

  descartar(
    idDenuncia: number,
    dados: DescartarDenunciaRequestDto = {}
  ): Promise<DenunciaBackendDto> {
    return clienteApi<DenunciaBackendDto>(
      ENDPOINTS_API.DENUNCIAS.DESCARTAR(idDenuncia),
      {
        method: 'POST',
        body: JSON.stringify(dados),
      }
    );
  },
};
