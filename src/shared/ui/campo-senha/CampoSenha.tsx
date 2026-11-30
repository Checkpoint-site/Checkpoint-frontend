import React, { useState } from 'react';
import { CampoTexto, type CampoTextoProps } from '../campo-texto';
import { IconeOlho, IconeOlhoFechado } from '../icones';

export type CampoSenhaProps = Omit<CampoTextoProps, 'type' | 'elementoDireita'>;

/**
 * Campo de senha com o botão de olho para mostrar ou esconder o que foi digitado.
 */
export const CampoSenha = React.forwardRef<HTMLInputElement, CampoSenhaProps>(
  ({ disabled, ...props }, ref) => {
    const [visivel, setVisivel] = useState(false);

    return (
      <CampoTexto
        ref={ref}
        type={visivel ? 'text' : 'password'}
        disabled={disabled}
        elementoDireita={
          <button
            type="button"
            onClick={() => setVisivel((v) => !v)}
            disabled={disabled}
            aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={visivel}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-night-400 transition-colors hover:bg-night-800 hover:text-ember-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            {visivel ? <IconeOlhoFechado tamanho={17} /> : <IconeOlho tamanho={17} />}
          </button>
        }
        {...props}
      />
    );
  }
);

CampoSenha.displayName = 'CampoSenha';
