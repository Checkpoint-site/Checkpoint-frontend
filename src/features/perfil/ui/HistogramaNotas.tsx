import React from 'react';
import { IconeChamaNota } from '@shared/ui';

interface HistogramaNotasProps {
  distribuicao: Record<number, number>;
  totalAvaliacoes?: number;
  mediaFogueiras?: number;
}

export const HistogramaNotas: React.FC<HistogramaNotasProps> = ({
  distribuicao,
  totalAvaliacoes,
  mediaFogueiras = 0,
}) => {
  const somaDistribuicao = [1, 2, 3, 4, 5].reduce(
    (acc, nota) => acc + (distribuicao[nota] || 0),
    0
  );
  const totalReal =
    typeof totalAvaliacoes === 'number' ? totalAvaliacoes : somaDistribuicao;
  const maxValor = Math.max(
    ...[1, 2, 3, 4, 5].map((n) => distribuicao[n] || 0),
    1
  );

  return (
    <div className="w-full bg-night-950/60 p-4 rounded-xl border border-night-800">
      <div className="flex items-center justify-between mb-3 border-b border-night-800 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-night-400">
          Avaliações
        </h3>
        <div className="flex items-center gap-2 text-[11px] font-semibold text-night-300">
          {totalReal > 0 && mediaFogueiras > 0 && (
            <span className="inline-flex items-center gap-1 text-ember-400">
              <IconeChamaNota tamanho={11} />
              <span>{mediaFogueiras.toFixed(1)}</span>
              <span className="text-night-500">·</span>
            </span>
          )}
          <span className="text-night-400">
            {totalReal} {totalReal === 1 ? 'avaliação' : 'avaliações'}
          </span>
        </div>
      </div>

      {/* Gráfico de barras com dados reais do usuário */}
      <div className="h-24 flex items-end gap-2.5 pt-2 px-1">
        {[1, 2, 3, 4, 5].map((nota) => {
          const qtd = distribuicao[nota] || 0;
          const alturaPercentual =
            qtd > 0 ? Math.max(Math.round((qtd / maxValor) * 100), 14) : 0;

          return (
            <div
              key={`nota-${nota}`}
              className="flex-1 flex flex-col items-center h-full justify-end group"
            >
              <div className="w-full flex-1 flex items-end">
                <div
                  style={{
                    height: qtd > 0 ? `${alturaPercentual}%` : '4px',
                  }}
                  className={
                    qtd > 0
                      ? 'w-full rounded-t bg-linear-to-t from-fire-600 to-ember-400 group-hover:from-fire-500 group-hover:to-ember-300 transition-all relative'
                      : 'w-full rounded-t bg-night-800/80 relative'
                  }
                >
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-night-900 border border-night-700 text-white text-[10px] py-0.5 px-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg z-10">
                    {qtd} {qtd === 1 ? 'jogo' : 'jogos'}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-night-400 mt-1.5 font-semibold group-hover:text-ember-400">
                <span>{nota}</span>
                <IconeChamaNota tamanho={10} />
              </span>
            </div>
          );
        })}
      </div>

      {totalReal === 0 && (
        <p className="mt-2.5 text-center text-[11px] text-night-400">
          Nenhuma avaliação registrada ainda.
        </p>
      )}
    </div>
  );
};
