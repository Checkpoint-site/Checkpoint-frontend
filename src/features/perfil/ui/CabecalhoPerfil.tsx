import React from 'react';
import type { PerfilUsuario } from '../model/tipos';
import type { AbaConexoesPerfil } from './ModalConexoesPerfil';
import {
  Botao,
  IconeChamaNota,
  IconePerfil,
  IconeSeguidores,
  URL_AVATAR_ANONIMO,
} from '@shared/ui';

interface CabecalhoPerfilProps {
  perfil: PerfilUsuario;
  aoAbrirEdicao: () => void;
  aoAbrirConexoes?: (aba: AbaConexoesPerfil) => void;
  aoSelecionarSecao?: (
    secao: 'jogos' | 'diario' | 'avaliacoes' | 'pretendeJogar'
  ) => void;
}

export const CabecalhoPerfil: React.FC<CabecalhoPerfilProps> = ({
  perfil,
  aoAbrirEdicao,
  aoAbrirConexoes,
  aoSelecionarSecao,
}) => {
  const handle = `@${perfil.nome
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20) || 'viajante'}`;

  const anoAtual = new Date().getFullYear();
  const capaDestaqueFundo = perfil.favoritos[0]?.imagemCapaUrl;

  const itensEstatisticas: {
    secao: 'jogos' | 'diario' | 'avaliacoes' | 'pretendeJogar';
    valor: number;
    rotulo: string;
    destaque?: boolean;
  }[] = [
    {
      secao: 'jogos',
      valor: perfil.totalJogos,
      rotulo: perfil.totalJogos === 1 ? 'Jogado' : 'Jogados',
    },
    {
      secao: 'diario',
      valor: perfil.jogosFinalizadosAno,
      rotulo: `Em ${anoAtual}`,
    },
    {
      secao: 'avaliacoes',
      valor: perfil.totalAvaliacoes,
      rotulo: perfil.totalAvaliacoes === 1 ? 'Avaliação' : 'Avaliações',
      destaque: true,
    },
    {
      secao: 'pretendeJogar',
      valor: perfil.totalPretendeJogar,
      rotulo: 'Na Fila',
    },
  ];

  return (
    <section className="relative w-full overflow-hidden rounded-3xl border border-night-700/80 bg-linear-to-br from-night-900/95 via-night-900/90 to-night-950/95 p-6 sm:p-8 shadow-2xl">
      {/* Atmosfera sutil de fogueira ao fundo */}
      {capaDestaqueFundo && (
        <img
          src={capaDestaqueFundo}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-12 blur-2xl scale-110 select-none"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-fire-500/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-10 h-64 w-64 rounded-full bg-ember-500/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
        {/* Identificação Esquerda: Avatar + Nome + Handle + Bio */}
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-6 text-center sm:text-left min-w-0">
          <div className="relative shrink-0 rounded-full bg-linear-to-tr from-fire-600 via-ember-400 to-fire-400 p-1 shadow-[0_0_28px_rgba(255,107,43,0.3)]">
            <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-4 border-night-950 bg-night-950 flex items-center justify-center">
              <img
                src={perfil.fotoPerfil || URL_AVATAR_ANONIMO}
                alt={perfil.nome}
                className="h-full w-full object-cover select-none"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight truncate">
                {perfil.nome}
              </h1>
              <Botao
                variante="contorno"
                tamanho="pequeno"
                onClick={aoAbrirEdicao}
                className="text-[11px] uppercase tracking-wider font-semibold border-night-600 bg-night-950/60 text-night-200 hover:text-white hover:border-fire-500/50 py-1.5 px-3 h-auto"
              >
                Editar Perfil
              </Botao>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2.5 text-xs">
              <span className="font-medium text-night-300 mr-1">{handle}</span>

              <button
                type="button"
                onClick={() => aoAbrirConexoes?.('seguidores')}
                aria-label={`${perfil.quantidadeSeguidores} ${perfil.quantidadeSeguidores === 1 ? 'seguidor' : 'seguidores'}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-night-700/90 bg-night-950/75 px-3 py-1 text-night-200 hover:border-fire-500/50 hover:text-white transition-all cursor-pointer"
              >
                <IconeSeguidores tamanho={14} className="text-ember-400" />
                <span className="font-extrabold text-white tabular-nums">
                  {perfil.quantidadeSeguidores}
                </span>
                <span className="text-night-300">
                  {perfil.quantidadeSeguidores === 1 ? 'seguidor' : 'seguidores'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => aoAbrirConexoes?.('seguindo')}
                aria-label={`${perfil.quantidadeSeguindo} seguindo`}
                className="inline-flex items-center gap-1.5 rounded-full border border-night-700/90 bg-night-950/75 px-3 py-1 text-night-200 hover:border-fire-500/50 hover:text-white transition-all cursor-pointer"
              >
                <IconePerfil tamanho={14} className="text-ember-400" />
                <span className="font-extrabold text-white tabular-nums">
                  {perfil.quantidadeSeguindo}
                </span>
                <span className="text-night-300">seguindo</span>
              </button>

              {perfil.totalAvaliacoes > 0 && perfil.mediaFogueirasUsuario > 0 && (
                <span
                  title="Média das notas que você deu nas suas avaliações"
                  className="inline-flex items-center gap-1.5 rounded-full border border-fire-500/35 bg-night-950/80 px-2.5 py-1 font-semibold text-ember-300"
                >
                  <IconeChamaNota tamanho={12} />
                  <span>Sua média dada: {perfil.mediaFogueirasUsuario.toFixed(1)}</span>
                </span>
              )}
            </div>

            {perfil.biografiaGamer && (
              <p className="mt-3 text-sm text-night-200 max-w-xl leading-relaxed">
                {perfil.biografiaGamer}
              </p>
            )}
          </div>
        </div>

        {/* Painel Estruturado de Estatísticas do Jogador */}
        <div
          aria-label="Resumo da jornada"
          className="w-full xl:w-auto rounded-2xl border border-night-700/80 bg-night-950/75 p-1.5 backdrop-blur-md shadow-inner"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {itensEstatisticas.map((item) => (
              <button
                key={item.secao}
                type="button"
                onClick={() => aoSelecionarSecao?.(item.secao)}
                className="group flex flex-col items-center justify-center rounded-xl border border-night-800/80 bg-night-900/65 px-4 py-3 min-w-[104px] transition-all duration-200 hover:border-fire-500/45 hover:bg-night-800/90 cursor-pointer"
              >
                <span
                  className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight transition-colors ${
                    item.destaque
                      ? 'text-ember-300 group-hover:text-ember-200'
                      : 'text-white group-hover:text-ember-300'
                  }`}
                >
                  {item.valor}
                </span>
                <span className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-night-400 group-hover:text-night-200 transition-colors whitespace-nowrap">
                  {item.rotulo}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
