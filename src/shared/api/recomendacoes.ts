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

export const recomendacoesApi = {
  /** Jogos recomendados para o jogador logado (filtragem colaborativa + afinidade de gêneros). */
  obterParaVoce(limite = 20): Promise<RecomendacoesParaVoceBackendDto> {
    return clienteApi<RecomendacoesParaVoceBackendDto>(
      `${ENDPOINTS_API.RECOMENDACOES.PARA_VOCE}?limite=${limite}`
    );
  },

  /** "Quem jogou este jogo também jogou". Lista vazia enquanto não houver dados suficientes. */
  obterJogosSimilares(steamAppId: number, limite = 12): Promise<JogosSimilaresBackendDto> {
    return clienteApi<JogosSimilaresBackendDto>(
      `${ENDPOINTS_API.RECOMENDACOES.JOGOS_SIMILARES(steamAppId)}?limite=${limite}`
    );
  },

  /** Jogadores com gosto parecido que o usuário logado ainda não segue. */
  obterJogadoresCompativeis(limite = 10): Promise<JogadorCompativelBackendDto[]> {
    return clienteApi<JogadorCompativelBackendDto[]>(
      `${ENDPOINTS_API.RECOMENDACOES.JOGADORES_COMPATIVEIS}?limite=${limite}`
    );
  },

  /** Percentual de compatibilidade de gosto entre o usuário logado e outro jogador. */
  obterCompatibilidade(idUsuario: number): Promise<CompatibilidadeJogadorBackendDto> {
    return clienteApi<CompatibilidadeJogadorBackendDto>(
      ENDPOINTS_API.RECOMENDACOES.COMPATIBILIDADE(idUsuario)
    );
  },
};
