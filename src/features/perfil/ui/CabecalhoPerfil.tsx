import React from 'react';
import type { PerfilUsuario } from '../model/tipos';
import { Botao, IconeChamaNota, URL_AVATAR_ANONIMO } from '@shared/ui';

interface CabecalhoPerfilProps {
  perfil: PerfilUsuario;
  aoAbrirEdicao: () => void;
  aoSelecionarSecao?: (
    secao: 'jogos' | 'diario' | 'avaliacoes' | 'pretendeJogar'
  ) => void;
}

export const CabecalhoPerfil: React.FC<CabecalhoPerfilProps> = ({
  perfil,
  aoAbrirEdicao,
  aoSelecionarSecao,
}) => {
  const handle = `@${perfil.nome
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20) || 'viajante'}`;

  return (
    <div className="w-full pb-8 border-b border-night-700/60">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        {/* Identificação Esquerda: Avatar + Nome + Bio */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          {/* Avatar com anel de fogo da develop */}
          <div className="relative shrink-0 rounded-full bg-linear-to-tr from-fire-600 via-ember-400 to-fire-400 p-1 shadow-[0_0_26px_rgba(255,107,43,0.28)]">
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-4 border-night-950 bg-night-950 flex items-center justify-center">
              <img
                src={perfil.fotoPerfil || URL_AVATAR_ANONIMO}
                alt={perfil.nome}
                className="h-full w-full object-cover select-none"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {perfil.nome}
              </h1>
              <Botao
                variante="contorno"
                tamanho="pequeno"
                onClick={aoAbrirEdicao}
                className="text-xs uppercase tracking-wider font-semibold border-night-600 text-night-300 hover:text-white hover:border-night-400 py-1 px-2.5 h-auto"
              >
                Editar Perfil
              </Botao>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1.5 text-xs text-night-300">
              <span className="text-night-400">{handle}</span>
              {perfil.email && (
                <>
                  <span>•</span>
                  <span className="text-ember-400 font-medium">{perfil.email}</span>
                </>
              )}
              {perfil.totalAvaliacoes > 0 && perfil.mediaFogueirasUsuario > 0 && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-fire-500/35 bg-fire-500/10 px-2 py-0.5 font-semibold text-ember-300">
                    <IconeChamaNota tamanho={12} />
                    <span>{perfil.mediaFogueirasUsuario.toFixed(1)} de média</span>
                  </span>
                </>
              )}
            </div>

            {perfil.biografiaGamer ? (
              <p className="mt-3 text-sm text-night-200 max-w-xl leading-relaxed">
                {perfil.biografiaGamer}
              </p>
            ) : (
              <p className="mt-2.5 text-xs text-night-400">
                Clique em Editar Perfil para adicionar uma biografia à sua fogueira.
              </p>
            )}
          </div>
        </div>

        {/* Estatísticas Reais do Usuário */}
        <div className="flex items-center justify-center md:justify-end gap-5 sm:gap-7 pt-3 md:pt-0 border-t md:border-t-0 border-night-800">
          <button
            type="button"
            onClick={() => aoSelecionarSecao?.('jogos')}
            className="flex flex-col items-center group cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-ember-300 transition-colors">
              {perfil.totalJogos}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
              Jogos
            </span>
          </button>

          <button
            type="button"
            onClick={() => aoSelecionarSecao?.('diario')}
            className="flex flex-col items-center group cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-ember-300 transition-colors">
              {perfil.jogosFinalizadosAno}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
              Este Ano
            </span>
          </button>

          <button
            type="button"
            onClick={() => aoSelecionarSecao?.('avaliacoes')}
            className="flex flex-col items-center group cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-ember-300 transition-colors">
              {perfil.totalAvaliacoes}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
              Avaliações
            </span>
          </button>

          <button
            type="button"
            onClick={() => aoSelecionarSecao?.('pretendeJogar')}
            className="flex flex-col items-center group cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-ember-300 transition-colors">
              {perfil.totalPretendeJogar}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-night-400 group-hover:text-night-200 transition-colors">
              Quero Jogar
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
