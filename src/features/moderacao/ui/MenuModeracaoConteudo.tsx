import React, { useEffect, useRef, useState } from 'react';
import { ErroApi, moderacaoApi } from '@shared/api';
import { cn } from '@shared/lib';
import { IconeAlerta, IconeEscudo, IconeLixeira, IconeRelogio } from '@shared/ui';
import { ModalAcaoModeracao } from './ModalAcaoModeracao';
import { ModalPenalidade } from './ModalPenalidade';

export interface MenuModeracaoConteudoProps {
  tipo: 'post' | 'comentario';
  /** Id do post ou do comentário no backend. */
  idConteudo: number;
  autor: { id: number; nome: string };
  temSpoiler: boolean;
  aoAlterarSpoiler?: (temSpoiler: boolean) => void;
  aoRemover?: () => void;
}

type ModalAberto = 'remover' | 'penalidade' | null;

/**
 * Menu do escudo exibido para moderadores e administradores em reviews e comentários.
 */
export const MenuModeracaoConteudo: React.FC<MenuModeracaoConteudoProps> = ({
  tipo,
  idConteudo,
  autor,
  temSpoiler,
  aoAlterarSpoiler,
  aoRemover,
}) => {
  const [aberto, setAberto] = useState(false);
  const [modal, setModal] = useState<ModalAberto>(null);
  const [alterandoSpoiler, setAlterandoSpoiler] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const nomeConteudo = tipo === 'post' ? 'review' : 'comentário';

  useEffect(() => {
    if (!aberto) return;
    const lidarCliqueFora = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    };
    const lidarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    document.addEventListener('mousedown', lidarCliqueFora);
    document.addEventListener('keydown', lidarEscape);
    return () => {
      document.removeEventListener('mousedown', lidarCliqueFora);
      document.removeEventListener('keydown', lidarEscape);
    };
  }, [aberto]);

  const abrirModal = (qual: ModalAberto) => {
    setAberto(false);
    setErro(null);
    setModal(qual);
  };

  const alternarSpoiler = async () => {
    setAberto(false);
    setErro(null);
    setAlterandoSpoiler(true);
    try {
      const resposta =
        tipo === 'post'
          ? await moderacaoApi.alterarSpoilerPost(idConteudo, !temSpoiler)
          : await moderacaoApi.alterarSpoilerComentario(idConteudo, !temSpoiler);
      aoAlterarSpoiler?.(resposta?.temSpoiler ?? !temSpoiler);
    } catch (falha) {
      setErro(
        falha instanceof ErroApi && falha.message
          ? falha.message
          : 'Não foi possível alterar o aviso de spoiler.'
      );
    } finally {
      setAlterandoSpoiler(false);
    }
  };

  const itemClasse =
    'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Moderar ${nomeConteudo}`}
        aria-haspopup="menu"
        aria-expanded={aberto}
        disabled={alterandoSpoiler}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50',
          aberto
            ? 'border-ember-400/50 bg-fire-500/15 text-ember-300'
            : 'border-night-700 bg-night-900/80 text-night-400 hover:border-ember-400/40 hover:text-ember-300'
        )}
      >
        <IconeEscudo tamanho={15} />
      </button>

      {aberto && (
        <div
          role="menu"
          aria-label={`Moderação do ${nomeConteudo}`}
          className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-xl border border-night-700 bg-night-950 shadow-2xl shadow-black/60"
        >
          <p className="border-b border-night-800 px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-ember-400">
            Moderação
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => void alternarSpoiler()}
            className={cn(itemClasse, 'text-night-200 hover:bg-night-800 hover:text-white')}
          >
            <IconeAlerta tamanho={14} />
            {temSpoiler ? 'Remover aviso de spoiler' : 'Censurar como spoiler'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => abrirModal('penalidade')}
            className={cn(itemClasse, 'text-night-200 hover:bg-night-800 hover:text-white')}
          >
            <IconeRelogio tamanho={14} />
            Penalizar {autor.nome}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => abrirModal('remover')}
            className={cn(itemClasse, 'text-red-300 hover:bg-red-950/50 hover:text-red-200')}
          >
            <IconeLixeira tamanho={14} />
            Remover {nomeConteudo}
          </button>
        </div>
      )}

      {erro && (
        <p
          role="alert"
          className="absolute right-0 top-full z-20 mt-2 w-60 rounded-lg border border-red-500/40 bg-red-950/90 px-3 py-2 text-[11px] font-medium text-red-200"
        >
          {erro}
        </p>
      )}

      <ModalAcaoModeracao
        aberto={modal === 'remover'}
        titulo={`Remover ${nomeConteudo} de ${autor.nome}?`}
        descricao={`O ${nomeConteudo} some para todos. ${autor.nome} recebe o motivo e os administradores são avisados.`}
        rotuloConfirmar={`Remover ${nomeConteudo}`}
        tom="perigo"
        aoFechar={() => setModal(null)}
        aoConfirmar={async (motivo) => {
          if (tipo === 'post') {
            await moderacaoApi.removerPost(idConteudo, motivo);
          } else {
            await moderacaoApi.removerComentario(idConteudo, motivo);
          }
          aoRemover?.();
        }}
      />

      <ModalPenalidade
        aberto={modal === 'penalidade'}
        idUsuario={autor.id}
        nomeUsuario={autor.nome}
        aoFechar={() => setModal(null)}
      />
    </div>
  );
};
