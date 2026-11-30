import React, { useId, useState } from 'react';
import { cn } from '@shared/lib';
import { IconeSetaBaixo } from '@shared/ui';

export interface PainelExpansivelProps {
  titulo: string;
  descricao: React.ReactNode;
  icone: React.ReactNode;
  tom?: 'padrao' | 'perigo';
  abertoInicial?: boolean;
  children: React.ReactNode;
}

/**
 * Cartão com cabeçalho clicável e seta: o conteúdo abre e fecha deslizando.
 */
export const PainelExpansivel: React.FC<PainelExpansivelProps> = ({
  titulo,
  descricao,
  icone,
  tom = 'padrao',
  abertoInicial = false,
  children,
}) => {
  const [aberto, setAberto] = useState(abertoInicial);
  const idConteudo = useId();
  const perigo = tom === 'perigo';

  return (
    <div
      className={cn(
        'rounded-2xl border transition-colors duration-200',
        perigo
          ? 'border-red-500/25 bg-red-950/20'
          : 'border-night-700/80 bg-night-950/65',
        aberto &&
          (perigo
            ? 'border-red-500/45'
            : 'border-fire-500/40 shadow-lg shadow-fire-500/5'),
      )}
    >
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={idConteudo}
        onClick={() => setAberto((v) => !v)}
        className="group flex w-full items-center gap-3 rounded-2xl p-5 text-left cursor-pointer"
      >
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105',
            perigo
              ? 'border-red-500/35 bg-red-950/50 text-red-400'
              : 'border-ember-400/30 bg-fire-500/10 text-ember-400',
          )}
        >
          {icone}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-white">{titulo}</span>
          <span className="block text-xs text-night-400">{descricao}</span>
        </span>

        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300',
            aberto
              ? perigo
                ? 'rotate-180 border-red-500/45 bg-red-500/15 text-red-300'
                : 'rotate-180 border-fire-500/45 bg-fire-500/15 text-ember-300'
              : 'border-night-700 bg-night-900 text-night-400 group-hover:text-white group-hover:border-night-600',
          )}
        >
          <IconeSetaBaixo tamanho={16} />
        </span>
      </button>

      <div
        id={idConteudo}
        role="region"
        aria-label={titulo}
        aria-hidden={!aberto}
        inert={!aberto}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
          aberto ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-night-800/80 px-5 pb-5 pt-4">{children}</div>
        </div>
      </div>
    </div>
  );
};
