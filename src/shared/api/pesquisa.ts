import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

export type TipoPesquisaGlobal = 'todos' | 'jogos' | 'usuarios';

export interface JogoPesquisaBackendDto {
  idJogo: number;
  steamAppId: number;
  nome: string;
  imagem: string;
  desenvolvedora: string;
  anoLancamento?: number | null;
  mediaFogueiras: number;
  totalAvaliacoes: number;
}

export interface UsuarioPesquisaBackendDto {
  idUsuario: number;
  codigo?: string | null;
  nome: string;
  fotoPerfil?: string | null;
  biografiaGamer?: string | null;
  quantidadeSeguidores: number;
}

export interface PesquisaBackendDto {
  termo: string;
  tipo: TipoPesquisaGlobal;
  totalJogos: number;
  totalUsuarios: number;
  jogos: JogoPesquisaBackendDto[];
  usuarios: UsuarioPesquisaBackendDto[];
}

export const pesquisaApi = {
  pesquisar(
    termo: string,
    tipo: TipoPesquisaGlobal = 'todos',
    limite = 6
  ): Promise<PesquisaBackendDto> {
    const params = new URLSearchParams({
      termo,
      tipo,
      limite: String(limite),
    });
    return clienteApi<PesquisaBackendDto>(
      `${ENDPOINTS_API.PESQUISA.GLOBAL}?${params.toString()}`
    );
  },
};
