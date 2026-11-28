import React from 'react';
import { Link } from 'react-router-dom';
import { ROTAS, rotaJogo } from '@shared/config';
import { IconeChamaNota } from '@shared/ui';
import type { JogoResumoPerfil } from '../model/tipos';

const ROTULOS_STATUS: Record<
  NonNullable<JogoResumoPerfil['statusUsuario']>,
  string
> = {
  zerado: 'Zerado',
  jogando: 'Jogando',
  quero_jogar: 'Quero jogar',
  abandonado: 'Pausado',
};

interface AtividadeRecenteProps {
  jogos: JogoResumoPerfil[];
  limite?: number;
  aoVerTudo?: () => void;
}

export const AtividadeRecente: React.FC<AtividadeRecenteProps> = ({
  jogos,
  limite = 4,
  aoVerTudo,
}) => {
  const exibidos = typeof limite === 'number' ? jogos.slice(0, limite) : jogos;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3 border-b border-night-800 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-night-400">
          Atividade Recente
        </h2>
        {aoVerTudo && jogos.length > exibidos.length && (
          <button
            type="button"
            onClick={aoVerTudo}
            className="text-[11px] font-semibold text-ember-400 hover:text-ember-300 cursor-pointer"
          >
            Ver Tudo
          </button>
        )}
      </div>

      {exibidos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-night-700/80 bg-night-950/40 p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-night-200">
            Nenhuma atividade recente registrada
          </p>
          <p className="text-xs text-night-400">
            Marque jogos como jogados, adicione à estante ou publique avaliações para acompanhar sua jornada aqui.
          </p>
          <div className="pt-1">
            <Link
              to={ROTAS.INICIO}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-ember-400 hover:text-ember-300 transition-colors"
            >
              <span>Explorar jogos na vitrine</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
          {exibidos.map((jogo) => {
            const destinoJogo = rotaJogo(jogo.id || String(jogo.steamAppId));
            const possuiNota =
              typeof jogo.avaliacaoUsuario === 'number' &&
              jogo.avaliacaoUsuario > 0;
            const rotuloStatus = jogo.statusUsuario
              ? ROTULOS_STATUS[jogo.statusUsuario]
              : jogo.jogado
                ? 'Jogado'
                : jogo.favorito
                  ? 'Favorito'
                  : jogo.queroJogar
                    ? 'Quero jogar'
                    : '';

            return (
              <Link
                key={`atividade-${jogo.steamAppId}`}
                to={destinoJogo}
                className="flex flex-col group"
              >
                <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-night-800 border border-night-700/80 group-hover:border-ember-400 transition-all shadow-md">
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
                </div>

                <div className="mt-2 flex flex-col">
                  <h3 className="text-xs font-bold text-white group-hover:text-ember-400 transition-colors line-clamp-1">
                    {jogo.nome}
                  </h3>
                  <div className="flex items-center justify-between mt-0.5 text-[11px] gap-1">
                    {possuiNota ? (
                      <span className="inline-flex items-center gap-1 text-ember-400 font-bold">
                        <IconeChamaNota tamanho={11} />
                        <span>{jogo.avaliacaoUsuario!.toFixed(1)}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-night-300 truncate">
                        {rotuloStatus}
                      </span>
                    )}
                    {jogo.dataRegistro && (
                      <span className="text-[10px] text-night-400 shrink-0">
                        {jogo.dataRegistro}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
