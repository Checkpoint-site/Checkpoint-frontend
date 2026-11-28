import React from 'react';
import { Link } from 'react-router-dom';
import { rotaJogo } from '@shared/config';
import { IconeChamaNota, IconeFechar } from '@shared/ui';
import type { JogoResumoPerfil } from '../model/tipos';

interface JogosFavoritosGridProps {
  jogos: JogoResumoPerfil[];
  aoAdicionarFavorito?: () => void;
  aoRemoverFavorito?: (jogo: JogoResumoPerfil) => void;
}

export const JogosFavoritosGrid: React.FC<JogosFavoritosGridProps> = ({
  jogos,
  aoAdicionarFavorito,
  aoRemoverFavorito,
}) => {
  const slots = Array.from({ length: 4 }).map((_, idx) => jogos[idx] || null);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3 border-b border-night-800 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-night-400">
          Jogos Favoritos
        </h2>
        <span className="text-xs text-night-400">
          {jogos.length === 0
            ? 'Escolha até 4 jogos favoritos'
            : `${Math.min(jogos.length, 4)} / 4 selecionados`}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
        {slots.map((jogo, index) => {
          if (!jogo) {
            return (
              <button
                key={`slot-vazio-${index}`}
                onClick={aoAdicionarFavorito}
                type="button"
                className="group aspect-[2/3] w-full rounded-xl border-2 border-dashed border-night-700/80 hover:border-fire-500/80 bg-night-950/40 hover:bg-night-800/40 transition-all flex flex-col items-center justify-center p-3 text-center cursor-pointer shadow-inner"
              >
                <div className="h-9 w-9 rounded-full bg-night-800 group-hover:bg-fire-600/20 group-hover:text-fire-400 text-night-400 flex items-center justify-center text-lg mb-2 transition-colors">
                  +
                </div>
                <span className="text-xs font-semibold text-night-400 group-hover:text-night-200">
                  Adicionar Jogo
                </span>
              </button>
            );
          }

          const destinoJogo = rotaJogo(jogo.id || String(jogo.steamAppId));
          const possuiNota =
            typeof jogo.avaliacaoUsuario === 'number' && jogo.avaliacaoUsuario > 0;

          return (
            <div
              key={`${jogo.steamAppId}-${index}`}
              className="group relative flex flex-col aspect-[2/3] rounded-xl overflow-hidden bg-night-800 border border-night-700/80 hover:border-fire-500 transition-all duration-300 shadow-md hover:shadow-fire-500/15"
            >
              <Link
                to={destinoJogo}
                aria-label={`Abrir página de ${jogo.nome}`}
                className="block h-full w-full"
              >
                {jogo.imagemCapaUrl ? (
                  <img
                    src={jogo.imagemCapaUrl}
                    alt={jogo.nome}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center p-3 text-center bg-linear-to-br from-night-800 to-night-950 text-xs font-bold text-white">
                    {jogo.nome}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night-950 via-night-950/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                  <p className="text-xs font-bold text-white line-clamp-2 leading-tight">
                    {jogo.nome}
                  </p>
                  <div className="flex items-center justify-between mt-1 text-[11px] text-ember-400 font-medium">
                    {possuiNota ? (
                      <span className="inline-flex items-center gap-1">
                        <IconeChamaNota tamanho={11} />
                        <span>{jogo.avaliacaoUsuario!.toFixed(1)}</span>
                      </span>
                    ) : (
                      <span className="text-rose-300">♥ Favorito</span>
                    )}
                    {jogo.anoLancamento && (
                      <span className="text-night-300">{jogo.anoLancamento}</span>
                    )}
                  </div>
                </div>
              </Link>

              {aoRemoverFavorito && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    aoRemoverFavorito(jogo);
                  }}
                  aria-label={`Remover ${jogo.nome} dos favoritos`}
                  title="Remover dos favoritos"
                  className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-night-950/85 text-night-300 opacity-0 group-hover:opacity-100 hover:border-red-500/60 hover:text-red-300 transition-all cursor-pointer"
                >
                  <IconeFechar tamanho={13} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
