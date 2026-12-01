import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { obterIdCanonicoJogo } from '@entities/index';
import {
  recomendacoesApi,
  type CompatibilidadeJogadorBackendDto,
} from '@shared/api';
import { rotaJogo } from '@shared/config';
import { useAutenticado } from '@shared/lib';

interface SeloCompatibilidadeProps {
  idUsuario: number;
  nomeUsuario: string;
}

/**
 * Compatibilidade de gosto entre o visitante logado e o dono do perfil,
 * com os jogos que os dois têm em comum.
 */
export const SeloCompatibilidade: React.FC<SeloCompatibilidadeProps> = ({
  idUsuario,
  nomeUsuario,
}) => {
  const autenticado = useAutenticado();
  const [dados, setDados] = useState<CompatibilidadeJogadorBackendDto | null>(null);

  useEffect(() => {
    if (!autenticado || !idUsuario || idUsuario <= 0) {
      setDados(null);
      return;
    }

    let ativo = true;
    recomendacoesApi
      .obterCompatibilidade(idUsuario)
      .then((resposta) => {
        if (ativo) setDados(resposta);
      })
      .catch(() => {
        if (ativo) setDados(null);
      });

    return () => {
      ativo = false;
    };
  }, [autenticado, idUsuario]);

  if (!dados) return null;

  return (
    <section
      aria-label={`Compatibilidade com ${nomeUsuario}`}
      className="rounded-2xl border border-fire-500/25 bg-linear-to-r from-fire-500/10 via-night-800/60 to-night-800/40 p-4 sm:p-5 flex flex-wrap items-center gap-4 sm:gap-6"
    >
      <div className="flex items-center gap-3">
        <span className="text-3xl sm:text-4xl font-black text-ember-300">
          {dados.compatibilidade}%
        </span>
        <div>
          <p className="text-sm font-bold text-white">{dados.rotulo}</p>
          <p className="text-xs text-night-400">
            {dados.totalJogosEmComum === 0
              ? `Você e ${nomeUsuario} ainda não registraram os mesmos jogos`
              : `${dados.totalJogosEmComum} ${dados.totalJogosEmComum === 1 ? 'jogo' : 'jogos'} em comum com ${nomeUsuario}`}
          </p>
        </div>
      </div>

      {dados.jogosEmComum.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {dados.jogosEmComum.map((jogo) => (
            <Link
              key={jogo.steamAppId}
              to={rotaJogo(obterIdCanonicoJogo(jogo.steamAppId))}
              title={jogo.nome}
              className="block overflow-hidden rounded-md ring-1 ring-white/10 hover:ring-fire-500/70 transition"
            >
              <img src={jogo.imagem} alt={jogo.nome} className="h-10 w-[86px] object-cover" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
};
