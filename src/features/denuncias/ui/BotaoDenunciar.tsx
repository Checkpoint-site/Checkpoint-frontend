import React, { useState } from 'react';
import { cn, possuiToken } from '@shared/lib';
import { IconeAlerta } from '@shared/ui';
import type { TipoAlvoDenuncia } from '../model/tipos';
import { ModalDenuncia } from './ModalDenuncia';

export interface BotaoDenunciarProps {
  tipoAlvo: TipoAlvoDenuncia;
  idAlvo: number;
  descricaoAlvo?: string;
  rotulo?: string;
  variante?: 'icone' | 'texto';
  className?: string;
}

export const BotaoDenunciar: React.FC<BotaoDenunciarProps> = ({
  tipoAlvo,
  idAlvo,
  descricaoAlvo,
  rotulo = 'Denunciar',
  variante = 'icone',
  className,
}) => {
  const [modalAberto, setModalAberto] = useState(false);

  if (!possuiToken() || !idAlvo || idAlvo <= 0) {
    return null;
  }

  const ariaLabel =
    tipoAlvo === 'Post'
      ? 'Denunciar review'
      : tipoAlvo === 'Comentario'
        ? 'Denunciar comentário'
        : 'Denunciar jogador';

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setModalAberto(true);
        }}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
          variante === 'icone'
            ? 'h-8 w-8 rounded-lg border border-night-700/80 bg-night-900/80 text-night-400 hover:border-red-500/45 hover:bg-red-950/40 hover:text-red-300'
            : 'rounded-xl border border-night-700/80 bg-night-900/75 px-3 py-1.5 text-xs font-semibold text-night-300 hover:border-red-500/50 hover:bg-red-950/35 hover:text-red-200',
          className
        )}
      >
        <IconeAlerta tamanho={variante === 'icone' ? 14 : 14} />
        {variante === 'texto' && <span>{rotulo}</span>}
      </button>

      <ModalDenuncia
        aberto={modalAberto}
        tipoAlvo={tipoAlvo}
        idAlvo={idAlvo}
        descricaoAlvo={descricaoAlvo}
        aoFechar={() => setModalAberto(false)}
      />
    </>
  );
};
