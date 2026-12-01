import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';
import type { JogoResumoBackendDto } from './fogueiraApi';

export type OrigemRecomendacao = 'colaborativo' | 'hibrido' | 'conteudo' | 'sem-historico';

export interface RecomendacoesParaVoceBackendDto {
  origem: OrigemRecomendacao;
  itens: JogoResumoBackendDto[];
}

export interface JogosSimilaresBackendDto {
  steamAppId: number;
  itens: JogoResumoBackendDto[];
}

export interface JogoEmComumBackendDto {
  steamAppId: number;
  nome: string;
  imagem: string;
}

export interface JogadorCompativelBackendDto {
  idUsuario: number;
  codigo: string;
  nomeUsuario: string;
  fotoPerfil?: string | null;
  compatibilidade: number;
  rotulo: string;
  totalJogosEmComum: number;
  jogosEmComum: JogoEmComumBackendDto[];
}

export interface CompatibilidadeJogadorBackendDto {
  idUsuario: number;
  compatibilidade: number;
  rotulo: string;
  totalJogosEmComum: number;
  jogosEmComum: JogoEmComumBackendDto[];
}

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const normalizarJogosEmComum = (valor: unknown): JogoEmComumBackendDto[] =>
  Array.isArray(valor)
    ? valor.filter(
        (j): j is JogoEmComumBackendDto =>
          ehObjeto(j) && typeof j.steamAppId === 'number' && typeof j.nome === 'string'
      )
    : [];

/**
 * Garante o formato esperado antes de chegar na UI: uma resposta inesperada
 * (proxy, versão antiga do backend, mock) vira "sem dados" em vez de quebrar a página.
 */
export const normalizarCompatibilidade = (
  valor: unknown
): CompatibilidadeJogadorBackendDto | null => {
  if (!ehObjeto(valor) || typeof valor.compatibilidade !== 'number') return null;
  return {
    idUsuario: typeof valor.idUsuario === 'number' ? valor.idUsuario : 0,
    compatibilidade: Math.max(0, Math.min(100, Math.round(valor.compatibilidade))),
    rotulo: typeof valor.rotulo === 'string' ? valor.rotulo : '',
    totalJogosEmComum: typeof valor.totalJogosEmComum === 'number' ? valor.totalJogosEmComum : 0,
    jogosEmComum: normalizarJogosEmComum(valor.jogosEmComum),
  };
};

export const normalizarJogadoresCompativeis = (valor: unknown): JogadorCompativelBackendDto[] => {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((item) => {
    if (
      !ehObjeto(item) ||
      typeof item.idUsuario !== 'number' ||
      typeof item.nomeUsuario !== 'string' ||
      typeof item.compatibilidade !== 'number'
    ) {
      return [];
    }
    return [
      {
        idUsuario: item.idUsuario,
        codigo: typeof item.codigo === 'string' ? item.codigo : '',
        nomeUsuario: item.nomeUsuario,
        fotoPerfil: typeof item.fotoPerfil === 'string' ? item.fotoPerfil : null,
        compatibilidade: Math.max(0, Math.min(100, Math.round(item.compatibilidade))),
        rotulo: typeof item.rotulo === 'string' ? item.rotulo : '',
        totalJogosEmComum: typeof item.totalJogosEmComum === 'number' ? item.totalJogosEmComum : 0,
        jogosEmComum: normalizarJogosEmComum(item.jogosEmComum),
      },
    ];
  });
};

const normalizarItensJogos = (valor: unknown): JogoResumoBackendDto[] =>
  ehObjeto(valor) && Array.isArray(valor.itens)
    ? valor.itens.filter(
        (j): j is JogoResumoBackendDto =>
          ehObjeto(j) && typeof j.steamAppId === 'number' && typeof j.nome === 'string'
      )
    : [];

export const recomendacoesApi = {
  /** Jogos recomendados para o jogador logado (filtragem colaborativa + afinidade de gêneros). */
  async obterParaVoce(limite = 20): Promise<RecomendacoesParaVoceBackendDto> {
    const resposta = await clienteApi<unknown>(
      `${ENDPOINTS_API.RECOMENDACOES.PARA_VOCE}?limite=${limite}`
    );
    const itens = normalizarItensJogos(resposta);
    const origem =
      ehObjeto(resposta) && typeof resposta.origem === 'string'
        ? (resposta.origem as OrigemRecomendacao)
        : 'sem-historico';
    return { origem: itens.length > 0 ? origem : 'sem-historico', itens };
  },

  /** "Quem jogou este jogo também jogou". Lista vazia enquanto não houver dados suficientes. */
  async obterJogosSimilares(steamAppId: number, limite = 12): Promise<JogosSimilaresBackendDto> {
    const resposta = await clienteApi<unknown>(
      `${ENDPOINTS_API.RECOMENDACOES.JOGOS_SIMILARES(steamAppId)}?limite=${limite}`
    );
    return { steamAppId, itens: normalizarItensJogos(resposta) };
  },

  /** Jogadores com gosto parecido que o usuário logado ainda não segue. */
  async obterJogadoresCompativeis(limite = 10): Promise<JogadorCompativelBackendDto[]> {
    const resposta = await clienteApi<unknown>(
      `${ENDPOINTS_API.RECOMENDACOES.JOGADORES_COMPATIVEIS}?limite=${limite}`
    );
    return normalizarJogadoresCompativeis(resposta);
  },

  /** Percentual de compatibilidade de gosto entre o usuário logado e outro jogador. */
  async obterCompatibilidade(idUsuario: number): Promise<CompatibilidadeJogadorBackendDto | null> {
    const resposta = await clienteApi<unknown>(ENDPOINTS_API.RECOMENDACOES.COMPATIBILIDADE(idUsuario));
    return normalizarCompatibilidade(resposta);
  },
};
