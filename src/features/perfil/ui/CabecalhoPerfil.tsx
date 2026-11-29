import React from 'react';
import type { PerfilUsuario } from '../model/tipos';
import type { AbaConexoesPerfil } from './ModalConexoesPerfil';
import {
  Botao,
  IconeChamaNota,
  IconeSeguidores,
  URL_AVATAR_ANONIMO,
} from '@shared/ui';

interface CabecalhoPerfilProps {
  perfil: PerfilUsuario;
  modoVisitante?: boolean;
  seguindoUsuario?: boolean;
  aoAbrirEdicao?: () => void;
  aoAlternarSeguir?: () => void;
  aoAbrirConexoes?: (aba: AbaConexoesPerfil) => void;
  aoSelecionarSecao?: (
    secao: 'jogos' | 'diario' | 'avaliacoes' | 'pretendeJogar'
  ) => void;
}

export const CabecalhoPerfil: React.FC<CabecalhoPerfilProps> = ({
  perfil,
  modoVisitante = false,
  seguindoUsuario = false,
  aoAbrirEdicao,
  aoAlternarSeguir,
  aoAbrirConexoes,
  aoSelecionarSecao,
}) => {
  const handle = `@${perfil.nome
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20) || 'viajante'}`;

  const anoAtual = new Date().getFullYear();
  const capaDestaqueFundo =
    perfil.favoritos[0]?.imagemCapaUrl ||
    perfil.atividadeRecente[0]?.imagemCapaUrl;
  const possuiMedia =
    perfil.totalAvaliacoes > 0 && perfil.mediaFogueirasUsuario > 0;

  const itensEstatisticas: {
    secao: 'jogos' | 'diario' | 'avaliacoes' | 'pretendeJogar';
    valor: number;
    rotulo: string;
  }[] = [
    {
      secao: 'jogos',
      valor: perfil.totalJogos,
      rotulo: perfil.totalJogos === 1 ? 'Jogo Jogado' : 'Jogos Jogados',
    },
    {
      secao: 'diario',
      valor: perfil.jogosFinalizadosAno,
      rotulo: `Jogados em ${anoAtual}`,
    },
    {
      secao: 'avaliacoes',
      valor: perfil.totalAvaliacoes,
      rotulo:
        perfil.totalAvaliacoes === 1 ? 'Avaliação Feita' : 'Avaliações Feitas',
    },
    modoVisitante
      ? {
          secao: 'avaliacoes',
          valor: perfil.totalReviews,
          rotulo:
            perfil.totalReviews === 1
              ? 'Análise Publicada'
              : 'Análises Publicadas',
        }
      : {
          secao: 'pretendeJogar',
          valor: perfil.totalPretendeJogar,
          rotulo: 'Quero Jogar',
        },
  ];

  return (
    <section className="relative w-full overflow-hidden rounded-3xl border border-night-700/80 bg-linear-to-br from-night-900/95 via-night-900/90 to-night-950/95 p-6 sm:p-8 shadow-2xl">
      {/* Atmosfera sutil ao fundo */}
      {capaDestaqueFundo && (
        <img
          src={capaDestaqueFundo}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-10 blur-2xl scale-110 select-none"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-fire-500/10 blur-3xl"
      />

      {/* Bloco Superior: Identidade à esquerda + Ação no canto superior direito */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 text-center sm:text-left min-w-0">
          {/* Avatar */}
          <div className="relative shrink-0 rounded-full bg-linear-to-tr from-fire-600 via-ember-400 to-fire-400 p-1 shadow-[0_0_26px_rgba(255,107,43,0.28)]">
            <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-4 border-night-950 bg-night-950 flex items-center justify-center">
              <img
                src={perfil.fotoPerfil || URL_AVATAR_ANONIMO}
                alt={perfil.nome}
                className="h-full w-full object-cover select-none"
              />
            </div>
          </div>

          {/* Ordem clara: 1. Nome e @handle -> 2. Bio -> 3. Seguidores / Seguindo */}
          <div className="flex flex-col min-w-0 pt-0.5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight truncate">
                {perfil.nome}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-night-400 mt-0.5">
                {handle}
              </p>
            </div>

            {perfil.biografiaGamer && (
              <p className="mt-3 text-sm text-night-200 max-w-xl leading-relaxed">
                {perfil.biografiaGamer}
              </p>
            )}

            {/* Linha limpa de conexões sociais */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-night-300">
              <button
                type="button"
                onClick={() => aoAbrirConexoes?.('seguidores')}
                aria-label={`${perfil.quantidadeSeguidores} ${perfil.quantidadeSeguidores === 1 ? 'seguidor' : 'seguidores'}`}
                className="group inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
              >
                <IconeSeguidores
                  tamanho={15}
                  className="text-ember-400 group-hover:scale-105 transition-transform"
                />
                <span className="font-extrabold text-white tabular-nums">
                  {perfil.quantidadeSeguidores}
                </span>
                <span className="text-night-400 group-hover:text-night-200 transition-colors">
                  {perfil.quantidadeSeguidores === 1 ? 'seguidor' : 'seguidores'}
                </span>
              </button>

              <span className="text-night-700 select-none" aria-hidden="true">
                •
              </span>

              <button
                type="button"
                onClick={() => aoAbrirConexoes?.('seguindo')}
                aria-label={`${perfil.quantidadeSeguindo} seguindo`}
                className="group inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
              >
                <span className="font-extrabold text-white tabular-nums">
                  {perfil.quantidadeSeguindo}
                </span>
                <span className="text-night-400 group-hover:text-night-200 transition-colors">
                  seguindo
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Botão de Ação isolado no canto superior direito: Editar Perfil (próprio) ou Seguir (visitante) */}
        <div className="flex justify-center sm:justify-end shrink-0">
          {modoVisitante ? (
            <Botao
              variante={seguindoUsuario ? 'contorno' : 'primario'}
              tamanho="pequeno"
              onClick={aoAlternarSeguir}
              className={
                seguindoUsuario
                  ? 'text-xs font-bold border-ember-400/60 bg-fire-500/15 text-ember-300 hover:border-red-400/60 hover:text-red-300 px-4 py-2'
                  : 'text-xs font-bold px-4 py-2'
              }
            >
              <IconeSeguidores tamanho={14} />
              <span>{seguindoUsuario ? '✓ Seguindo' : 'Seguir'}</span>
            </Botao>
          ) : (
            <Botao
              variante="contorno"
              tamanho="pequeno"
              onClick={aoAbrirEdicao}
              className="text-xs font-semibold border-night-600/90 bg-night-950/60 text-night-200 hover:text-white hover:border-fire-500/50 px-3.5 py-2"
            >
              Editar Perfil
            </Botao>
          )}
        </div>
      </div>

      {/* Faixa Inferior Unificada de Estatísticas da Jornada */}
      <div
        aria-label="Resumo da jornada"
        className="relative z-10 mt-6 pt-5 border-t border-night-800/90 grid grid-cols-2 sm:grid-cols-5 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-night-800/90"
      >
        {itensEstatisticas.map((item, indice) => (
          <button
            key={`${item.secao}-${indice}`}
            type="button"
            onClick={() => aoSelecionarSecao?.(item.secao)}
            className="group flex flex-col items-center sm:items-start sm:px-5 first:sm:pl-0 text-center sm:text-left cursor-pointer"
          >
            <span className="text-xl sm:text-2xl font-black tabular-nums tracking-tight text-white group-hover:text-ember-300 transition-colors">
              {item.valor}
            </span>
            <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
              {item.rotulo}
            </span>
          </button>
        ))}

        {/* 5ª Coluna: Média das notas dadas */}
        <button
          type="button"
          onClick={() => aoSelecionarSecao?.('avaliacoes')}
          title={
            modoVisitante
              ? `Média aritmética das notas dadas por ${perfil.nome}`
              : 'Média aritmética das notas que você deu aos jogos'
          }
          className="col-span-2 sm:col-span-1 group flex flex-col items-center sm:items-start sm:pl-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-night-800/70 text-center sm:text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xl sm:text-2xl font-black tabular-nums tracking-tight text-ember-300 group-hover:text-ember-200 transition-colors">
            <IconeChamaNota tamanho={18} />
            <span>
              {possuiMedia ? perfil.mediaFogueirasUsuario.toFixed(1) : '—'}
            </span>
          </span>
          <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
            Média Dada
          </span>
        </button>
      </div>
    </section>
  );
};
