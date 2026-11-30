import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rotaPerfilUsuario } from '@shared/config';
import {
  IconeFechar,
  IconePerfil,
  IconeSeguidores,
  URL_AVATAR_ANONIMO,
} from '@shared/ui';
import type { UsuarioResumoConexao } from '../model/tipos';

export type AbaConexoesPerfil = 'seguidores' | 'seguindo';

interface ModalConexoesPerfilProps {
  aberto: boolean;
  abaInicial: AbaConexoesPerfil;
  seguidores: UsuarioResumoConexao[];
  seguindo: UsuarioResumoConexao[];
  aoFechar: () => void;
}

export const ModalConexoesPerfil: React.FC<ModalConexoesPerfilProps> = ({
  aberto,
  abaInicial,
  seguidores,
  seguindo,
  aoFechar,
}) => {
  const [aba, setAba] = useState<AbaConexoesPerfil>(abaInicial);

  useEffect(() => {
    if (aberto) {
      setAba(abaInicial);
    }
  }, [aberto, abaInicial]);

  useEffect(() => {
    if (!aberto) return;
    const lidarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
    };
    document.addEventListener('keydown', lidarEscape);
    return () => document.removeEventListener('keydown', lidarEscape);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  const listaAtiva = aba === 'seguidores' ? seguidores : seguindo;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Conexões do perfil"
      onClick={aoFechar}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-night-950 border border-night-700/80 rounded-2xl p-5 shadow-2xl flex flex-col max-h-[80vh]"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-night-800">
          <div className="flex items-center gap-2 text-white">
            <IconeSeguidores tamanho={18} className="text-ember-400" />
            <h2 className="text-base font-bold">Rede na Fogueira</h2>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar conexões"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-night-400 hover:text-white hover:bg-night-800 transition-colors cursor-pointer"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        {/* Abas Seguidores / Seguindo */}
        <div
          role="tablist"
          aria-label="Alternar entre seguidores e seguindo"
          className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-xl border border-night-800 bg-night-900/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'seguidores'}
            onClick={() => setAba('seguidores')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              aba === 'seguidores'
                ? 'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow'
                : 'text-night-300 hover:text-white'
            }`}
          >
            <IconeSeguidores tamanho={14} />
            <span>Seguidores ({seguidores.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={aba === 'seguindo'}
            onClick={() => setAba('seguindo')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              aba === 'seguindo'
                ? 'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow'
                : 'text-night-300 hover:text-white'
            }`}
          >
            <IconePerfil tamanho={14} />
            <span>Seguindo ({seguindo.length})</span>
          </button>
        </div>

        {/* Lista de Usuários */}
        <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
          {listaAtiva.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-2.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-night-700/80 bg-night-900 text-ember-400/80">
                <IconeSeguidores tamanho={22} />
              </div>
              <p className="text-sm font-semibold text-night-200">
                {aba === 'seguidores'
                  ? 'Nenhum seguidor ainda'
                  : 'Você ainda não está seguindo ninguém'}
              </p>
              <p className="text-xs text-night-400 max-w-64">
                {aba === 'seguidores'
                  ? 'Quando outros jogadores seguirem você na Fogueira, eles aparecerão aqui.'
                  : 'Interaja nas análises da comunidade para descobrir outros jogadores.'}
              </p>
            </div>
          ) : (
            listaAtiva.map((usuario) => {
              const handleExibido =
                usuario.handle ||
                `@${usuario.nome
                  .toLowerCase()
                  .replace(/[^a-z0-9_]/g, '')
                  .slice(0, 18)}`;

              return (
                <Link
                  key={`${aba}-${usuario.id}-${handleExibido}`}
                  to={rotaPerfilUsuario(
                    usuario.codigo || usuario.handle || usuario.nome
                  )}
                  onClick={aoFechar}
                  className="flex items-center gap-3 rounded-xl border border-night-800 bg-night-900/65 hover:border-fire-500/45 hover:bg-night-800/85 p-3 transition-colors"
                >
                  <img
                    src={usuario.fotoPerfil || URL_AVATAR_ANONIMO}
                    alt={usuario.nome}
                    className="h-10 w-10 shrink-0 rounded-full object-cover border border-night-700"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {usuario.nome}
                    </p>
                    <p className="text-xs text-night-400 truncate">
                      {handleExibido}
                    </p>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
