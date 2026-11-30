import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@shared/lib';
import {
  IconeAutor,
  IconeCalendario,
  IconeCheckCirculo,
  IconeNome,
  IconeSeguidores,
  IconeSetaBaixo,
} from '@shared/ui';
import type { FiltroJogo, FiltroPesquisa } from '../model/tipos';

export interface SeletorModoPesquisaProps {
  filtro: FiltroPesquisa;
  aoAlterarFiltro: (filtro: FiltroPesquisa) => void;
  larguraTotal?: boolean;
}

export const OPCOES_FILTRO_JOGO: ReadonlyArray<{
  valor: FiltroJogo;
  rotulo: string;
  descricao: string;
  icone: React.ReactNode;
}> = [
  {
    valor: 'nome',
    rotulo: 'Nome',
    descricao: 'Título do jogo',
    icone: <IconeNome tamanho={14} />,
  },
  {
    valor: 'data',
    rotulo: 'Data',
    descricao: 'Ano de lançamento',
    icone: <IconeCalendario tamanho={14} />,
  },
  {
    valor: 'autor',
    rotulo: 'Autor',
    descricao: 'Estúdio ou publicadora',
    icone: <IconeAutor tamanho={14} />,
  },
];

const CLASSE_ATIVO =
  'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow-[0_0_10px_rgba(255,107,43,0.35)]';
const CLASSE_INATIVO = 'text-night-300 hover:text-white hover:bg-night-800/70';

export const SeletorModoPesquisa: React.FC<SeletorModoPesquisaProps> = ({
  filtro,
  aoAlterarFiltro,
  larguraTotal = false,
}) => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [ultimoFiltroJogo, setUltimoFiltroJogo] = useState<FiltroJogo>(
    filtro === 'usuarios' ? 'nome' : filtro
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const modoJogos = filtro !== 'usuarios';
  const filtroJogoAtual = modoJogos ? filtro : ultimoFiltroJogo;
  const opcaoAtual =
    OPCOES_FILTRO_JOGO.find((o) => o.valor === filtroJogoAtual) ?? OPCOES_FILTRO_JOGO[0];

  useEffect(() => {
    if (filtro !== 'usuarios') setUltimoFiltroJogo(filtro);
  }, [filtro]);

  useEffect(() => {
    if (!menuAberto) return;
    const lidarCliqueFora = (evento: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(evento.target as Node)) {
        setMenuAberto(false);
      }
    };
    document.addEventListener('mousedown', lidarCliqueFora);
    return () => document.removeEventListener('mousedown', lidarCliqueFora);
  }, [menuAberto]);

  const selecionarFiltroJogo = (valor: FiltroJogo) => {
    setMenuAberto(false);
    aoAlterarFiltro(valor);
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label="O que você quer buscar"
      className={cn(
        'relative flex shrink-0 items-center gap-0.5 rounded-lg border border-night-700/80 bg-night-950/90 p-0.5 text-[11px] font-semibold',
        larguraTotal && 'w-full'
      )}
    >
      <button
        type="button"
        role="tab"
        aria-selected={!modoJogos}
        onClick={() => {
          setMenuAberto(false);
          aoAlterarFiltro('usuarios');
        }}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1 transition-all duration-200 cursor-pointer',
          larguraTotal && 'flex-1 py-1.5 text-xs',
          !modoJogos ? CLASSE_ATIVO : CLASSE_INATIVO
        )}
      >
        <IconeSeguidores tamanho={13} />
        <span>Jogadores</span>
      </button>

      <div
        className={cn(
          'flex items-stretch rounded-md transition-all duration-200',
          larguraTotal && 'flex-1',
          modoJogos ? CLASSE_ATIVO : CLASSE_INATIVO
        )}
      >
        <button
          type="button"
          role="tab"
          aria-selected={modoJogos}
          onClick={() => {
            setMenuAberto(false);
            aoAlterarFiltro(filtroJogoAtual);
          }}
          className={cn(
            'inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 cursor-pointer',
            larguraTotal && 'flex-1 justify-center py-1.5 text-xs'
          )}
        >
          <IconeNome tamanho={13} />
          <span>Jogos</span>
          {modoJogos && (
            <span className="font-medium text-white/75">· {opcaoAtual.rotulo}</span>
          )}
        </button>
        <button
          type="button"
          aria-label="Escolher tipo de busca de jogos"
          aria-haspopup="menu"
          aria-expanded={menuAberto}
          onClick={() => setMenuAberto((aberto) => !aberto)}
          className={cn(
            'flex items-center border-l px-1.5 cursor-pointer',
            modoJogos ? 'border-white/25' : 'border-night-700/80'
          )}
        >
          <IconeSetaBaixo
            tamanho={12}
            className={cn('transition-transform duration-200', menuAberto && 'rotate-180')}
          />
        </button>
      </div>

      {menuAberto && (
        <div
          role="menu"
          aria-label="Tipos de busca de jogos"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-night-700/80 bg-night-900/98 p-1 shadow-2xl backdrop-blur-xl animar-entrada-painel"
        >
          {OPCOES_FILTRO_JOGO.map((opcao) => {
            const selecionada = modoJogos && filtro === opcao.valor;
            return (
              <button
                key={opcao.valor}
                type="button"
                role="menuitemradio"
                aria-checked={selecionada}
                onClick={() => selecionarFiltroJogo(opcao.valor)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                  selecionada ? 'bg-night-800/90' : 'hover:bg-night-800/60'
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                    selecionada
                      ? 'border-fire-500/50 bg-fire-500/10 text-ember-400'
                      : 'border-night-700 bg-night-950/80 text-night-300'
                  )}
                >
                  {opcao.icone}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-white">{opcao.rotulo}</span>
                  <span className="block text-[11px] font-normal text-night-400">
                    {opcao.descricao}
                  </span>
                </span>
                {selecionada && (
                  <IconeCheckCirculo tamanho={14} className="shrink-0 text-ember-400" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
