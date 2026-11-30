export type FiltroJogo = 'nome' | 'data' | 'autor';

export type FiltroPesquisa = FiltroJogo | 'usuarios';

export interface ParametrosPesquisa {
  filtro: FiltroPesquisa;
  termo: string;
  data: string;
}
