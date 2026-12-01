import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AvatarUsuario } from '@entities/index';
import {
  recomendacoesApi,
  resolverUrlMidiaApi,
  type JogadorCompativelBackendDto,
} from '@shared/api';
import { rotaPerfilUsuario } from '@shared/config';
import { useAutenticado } from '@shared/lib';

interface FileiraJogadoresCompativeisProps {
  limite?: number;
}

/**
 * "Jogadores com gosto parecido": pessoas com os mesmos jogos e notas parecidas
 * que o usuário logado ainda não segue. Some quando não há sugestões.
 */
export const FileiraJogadoresCompativeis: React.FC<FileiraJogadoresCompativeisProps> = ({
  limite = 10,
}) => {
  const autenticado = useAutenticado();
  const [jogadores, setJogadores] = useState<JogadorCompativelBackendDto[]>([]);

  useEffect(() => {
    if (!autenticado) {
      setJogadores([]);
      return;
    }

    let ativo = true;
    recomendacoesApi
      .obterJogadoresCompativeis(limite)
      .then((lista) => {
        if (ativo) setJogadores(Array.isArray(lista) ? lista : []);
      })
      .catch(() => {
        if (ativo) setJogadores([]);
      });

    return () => {
      ativo = false;
    };
  }, [autenticado, limite]);

  if (jogadores.length === 0) return null;

  return (
    <section
      id="secao-jogadores-compativeis"
      aria-labelledby="titulo-jogadores-compativeis"
      className="mx-auto max-w-[1600px] px-6 sm:px-10 space-y-3"
    >
      <div>
        <h2
          id="titulo-jogadores-compativeis"
          className="text-lg sm:text-xl font-bold tracking-tight text-white"
        >
          Jogadores com Gosto Parecido
        </h2>
        <p className="text-xs sm:text-sm text-night-400 mt-0.5">
          Gente que jogou e curtiu os mesmos jogos que você
        </p>
      </div>

      <div className="flex gap-4 overflow-x-auto ocultar-scrollbar py-2 snap-x snap-proximity">
        {jogadores.map((jogador) => (
          <Link
            key={jogador.idUsuario}
            to={rotaPerfilUsuario(jogador.codigo)}
            className="snap-start shrink-0 w-[230px] rounded-2xl border border-night-700 bg-night-800/60 p-4 space-y-3 hover:border-fire-500/60 hover:bg-night-800 transition-colors"
          >
            <div className="flex items-center gap-3">
              <AvatarUsuario
                nome={jogador.nomeUsuario}
                fotoUrl={resolverUrlMidiaApi(jogador.fotoPerfil)}
                tamanho={44}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{jogador.nomeUsuario}</p>
                <p className="truncate text-[11px] text-night-400">{jogador.rotulo}</p>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-extrabold text-ember-300 text-lg">
                  {jogador.compatibilidade}%
                </span>
                <span className="text-night-400">
                  {jogador.totalJogosEmComum}{' '}
                  {jogador.totalJogosEmComum === 1 ? 'jogo em comum' : 'jogos em comum'}
                </span>
              </div>
              <div
                className="mt-1 h-1.5 rounded-full bg-night-700 overflow-hidden"
                role="meter"
                aria-label={`Compatibilidade com ${jogador.nomeUsuario}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={jogador.compatibilidade}
              >
                <div
                  className="h-full rounded-full bg-linear-to-r from-fire-500 to-ember-400"
                  style={{ width: `${jogador.compatibilidade}%` }}
                />
              </div>
            </div>

            {jogador.jogosEmComum.length > 0 && (
              <div className="flex -space-x-2">
                {jogador.jogosEmComum.map((jogo) => (
                  <img
                    key={jogo.steamAppId}
                    src={jogo.imagem}
                    alt={jogo.nome}
                    title={jogo.nome}
                    className="h-8 w-14 rounded-md object-cover ring-2 ring-night-800"
                  />
                ))}
              </div>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
};
