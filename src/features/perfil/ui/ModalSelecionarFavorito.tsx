import React, { useEffect, useMemo, useState } from 'react';
import {
  CapaVerticalJogo,
  adaptarJogoResumoBackend,
  listarTodosJogosConhecidos,
  type JogoResumo as JogoCatalogo,
} from '@entities/index';
import { catalogoApi } from '@shared/api';
import { Botao, IconeFechar, IconeLupa } from '@shared/ui';

interface ModalSelecionarFavoritoProps {
  aberto: boolean;
  idsFavoritosAtuais: Set<string>;
  aoFechar: () => void;
  aoSelecionarJogo: (jogo: JogoCatalogo) => void;
}

export const ModalSelecionarFavorito: React.FC<ModalSelecionarFavoritoProps> = ({
  aberto,
  idsFavoritosAtuais,
  aoFechar,
  aoSelecionarJogo,
}) => {
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosRemotos, setResultadosRemotos] = useState<JogoCatalogo[]>([]);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (!aberto) {
      setTermoBusca('');
      setResultadosRemotos([]);
      setBuscando(false);
    }
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const termo = termoBusca.trim();
    if (termo.length < 2) {
      setResultadosRemotos([]);
      setBuscando(false);
      return;
    }

    let ativo = true;
    setBuscando(true);
    const timer = window.setTimeout(() => {
      catalogoApi
        .buscar(termo, 'nome')
        .then((res) => {
          if (!ativo) return;
          const adaptados = (res.itens ?? []).map(adaptarJogoResumoBackend);
          setResultadosRemotos(adaptados);
        })
        .catch(() => {
          if (ativo) setResultadosRemotos([]);
        })
        .finally(() => {
          if (ativo) setBuscando(false);
        });
    }, 280);

    return () => {
      ativo = false;
      window.clearTimeout(timer);
    };
  }, [aberto, termoBusca]);

  const jogosSugeridos = useMemo(() => {
    if (!aberto) return [];
    const conhecidos = listarTodosJogosConhecidos();
    const termo = termoBusca.trim().toLowerCase();
    if (!termo) return conhecidos.slice(0, 12);

    const mapa = new Map<string, JogoCatalogo>();
    for (const j of resultadosRemotos) {
      mapa.set(j.id, j);
    }
    for (const j of conhecidos) {
      if (j.titulo.toLowerCase().includes(termo) && !mapa.has(j.id)) {
        mapa.set(j.id, j);
      }
    }
    return Array.from(mapa.values()).slice(0, 16);
  }, [aberto, termoBusca, resultadosRemotos]);

  if (!aberto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adicionar jogo aos favoritos"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-night-950 border border-night-700/80 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between pb-4 border-b border-night-800">
          <div>
            <h2 className="text-lg font-bold text-white">
              Adicionar aos Favoritos
            </h2>
            <p className="text-xs text-night-400 mt-0.5">
              Busque no catálogo da Steam ou escolha um jogo da sua biblioteca
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar seleção de favorito"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-night-400 hover:text-white hover:bg-night-800 transition-colors cursor-pointer"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        <div className="mt-4 relative flex items-center">
          <span className="pointer-events-none absolute left-3.5 text-night-400">
            <IconeLupa tamanho={16} />
          </span>
          <input
            type="search"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            placeholder="Digite o nome de um jogo..."
            aria-label="Buscar jogo para favoritar"
            autoFocus
            className="w-full rounded-xl border border-night-700 bg-night-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-night-400 focus:border-fire-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
          {buscando && (
            <p className="py-6 text-center text-xs text-night-400">
              Buscando jogos no catálogo...
            </p>
          )}

          {!buscando && jogosSugeridos.length === 0 && (
            <p className="py-8 text-center text-xs text-night-400">
              {termoBusca.trim().length >= 2
                ? 'Nenhum jogo encontrado para essa busca.'
                : 'Digite o nome de um jogo acima para buscar no catálogo.'}
            </p>
          )}

          {jogosSugeridos.map((jogo) => {
            const jaFavorito = idsFavoritosAtuais.has(jogo.id);
            return (
              <div
                key={jogo.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-night-800 bg-night-900/70 p-2.5 hover:border-fire-500/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-13 w-9 shrink-0 rounded-md overflow-hidden bg-night-800 ring-1 ring-white/10">
                    <CapaVerticalJogo
                      titulo={jogo.titulo}
                      ano={jogo.ano}
                      steamAppId={jogo.steamAppId}
                      capaUrl={jogo.capaUrl}
                      compacta
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {jogo.titulo}
                    </p>
                    <p className="text-[11px] text-night-400 truncate">
                      {jogo.desenvolvedora} · {jogo.ano}
                    </p>
                  </div>
                </div>

                <Botao
                  type="button"
                  variante={jaFavorito ? 'contorno' : 'primario'}
                  tamanho="pequeno"
                  disabled={jaFavorito}
                  onClick={() => {
                    aoSelecionarJogo(jogo);
                    aoFechar();
                  }}
                >
                  {jaFavorito ? 'Nos Favoritos' : 'Favoritar'}
                </Botao>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
