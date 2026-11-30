import React from 'react';
import { Link } from 'react-router-dom';
import { AvatarUsuario, type UsuarioResumo } from '@entities/index';
import { rotaPerfilUsuario } from '@shared/config';

export interface ListaResultadosUsuariosProps {
  termo: string;
  usuarios: UsuarioResumo[] | null;
  buscando: boolean;
  aoSelecionar: () => void;
}

export const ListaResultadosUsuarios: React.FC<ListaResultadosUsuariosProps> = ({
  termo,
  usuarios,
  buscando,
  aoSelecionar,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2 px-1">
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-night-400">
        Jogadores
        {usuarios && !buscando && (
          <span className="text-night-500"> · {usuarios.length}</span>
        )}
      </span>
      {buscando && (
        <span className="text-[11px] font-medium text-fire-400 animate-pulse">Buscando...</span>
      )}
    </div>

    {!buscando && usuarios && usuarios.length > 0 && (
      <ul
        aria-label="Jogadores encontrados"
        className="max-h-80 overflow-y-auto border-t border-night-800/80 pt-1"
      >
        {usuarios.map((usuario) => {
          const conteudo = (
            <>
              <AvatarUsuario nome={usuario.nome} fotoUrl={usuario.fotoPerfilUrl} tamanho={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white group-hover:text-ember-300 transition-colors">
                  {usuario.nome}
                </p>
                <p className="truncate text-[11px] text-night-400">
                  {usuario.biografia ?? usuario.handle}
                </p>
              </div>
              <span className="shrink-0 text-[11px] text-night-500 tabular-nums">
                {usuario.quantidadeSeguidores}{' '}
                {usuario.quantidadeSeguidores === 1 ? 'seguidor' : 'seguidores'}
              </span>
            </>
          );

          return (
            <li key={usuario.codigo || `${usuario.id}-${usuario.nome}`}>
              {usuario.codigo ? (
                <Link
                  to={rotaPerfilUsuario(usuario.codigo)}
                  onClick={aoSelecionar}
                  className="group flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-night-800/70 transition-colors"
                >
                  {conteudo}
                </Link>
              ) : (
                // Sem código público não há rota segura de perfil: exibe sem link (nunca cai no id).
                <div className="flex items-center gap-3 rounded-xl px-2 py-1.5 opacity-80">
                  {conteudo}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    )}

    {!buscando && usuarios && usuarios.length === 0 && (
      <p className="border-t border-night-800 pt-2.5 pb-1 text-center text-[11px] text-night-400">
        Nenhum jogador encontrado para <strong className="text-night-200">“{termo}”</strong>.
      </p>
    )}
  </div>
);
