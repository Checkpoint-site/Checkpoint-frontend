import React, { useEffect, useState } from 'react';
import { Botao, CampoTexto, IconeFechar, URL_AVATAR_ANONIMO } from '@shared/ui';
import type { PerfilUsuario } from '../model/tipos';

interface ModalEditarPerfilProps {
  aberto: boolean;
  perfil: PerfilUsuario;
  aoFechar: () => void;
  aoSalvar: (novosDados: Partial<PerfilUsuario>) => void;
}

export const ModalEditarPerfil: React.FC<ModalEditarPerfilProps> = ({
  aberto,
  perfil,
  aoFechar,
  aoSalvar,
}) => {
  const [nome, setNome] = useState(perfil.nome);
  const [fotoPerfil, setFotoPerfil] = useState(perfil.fotoPerfil || '');
  const [biografiaGamer, setBiografiaGamer] = useState(perfil.biografiaGamer || '');

  useEffect(() => {
    if (!aberto) return;
    setNome(perfil.nome);
    setFotoPerfil(perfil.fotoPerfil || '');
    setBiografiaGamer(perfil.biografiaGamer || '');
  }, [aberto, perfil.nome, perfil.fotoPerfil, perfil.biografiaGamer]);

  if (!aberto) return null;

  const lidarComSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) return;

    aoSalvar({
      nome: nomeLimpo,
      fotoPerfil: fotoPerfil.trim() ? fotoPerfil.trim() : null,
      biografiaGamer: biografiaGamer.trim(),
    });
    aoFechar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar Perfil Gamer"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg bg-night-950 border border-night-700/80 rounded-2xl p-6 shadow-2xl relative">
        <div className="flex items-center justify-between pb-4 border-b border-night-800">
          <h2 className="text-lg font-bold text-white">Editar Perfil Gamer</h2>
          <button
            onClick={aoFechar}
            aria-label="Fechar edição de perfil"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-night-400 hover:text-white hover:bg-night-800 transition-colors cursor-pointer"
            type="button"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        <form onSubmit={lidarComSalvar} className="mt-5 space-y-4">
          <CampoTexto
            rotulo="Nome de Exibição"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Seu nome ou gamertag"
            required
          />

          <CampoTexto
            rotulo="URL da Foto de Perfil"
            value={fotoPerfil}
            onChange={(e) => setFotoPerfil(e.target.value)}
            placeholder="https://..."
            dica="Informe uma URL de imagem pública ou deixe em branco para usar o avatar padrão."
          />

          {fotoPerfil.trim() && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-night-900 border border-night-800">
              <img
                src={fotoPerfil}
                alt="Prévia do avatar"
                className="h-12 w-12 rounded-full object-cover border border-fire-500"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = URL_AVATAR_ANONIMO;
                }}
              />
              <span className="text-xs text-night-300">
                Prévia do novo avatar
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-night-300 mb-1.5">
              Biografia Gamer
            </label>
            <textarea
              value={biografiaGamer}
              onChange={(e) => setBiografiaGamer(e.target.value)}
              rows={3}
              placeholder="Fale sobre seus gêneros favoritos e sua jornada nos jogos..."
              className="w-full bg-night-900 border border-night-700 rounded-lg p-3 text-sm text-white placeholder-night-500 focus:outline-none focus:border-fire-500 transition-colors"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-night-800">
            <Botao
              type="button"
              variante="fantasma"
              tamanho="pequeno"
              onClick={aoFechar}
            >
              Cancelar
            </Botao>
            <Botao
              type="submit"
              variante="primario"
              tamanho="pequeno"
            >
              Salvar Alterações
            </Botao>
          </div>
        </form>
      </div>
    </div>
  );
};
