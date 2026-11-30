import React, { useEffect, useId, useState } from 'react';
import { ErroApi } from '@shared/api';
import { cn } from '@shared/lib';
import { Button, IconeFechar } from '@shared/ui';
import {
  MAX_CARACTERES_MOTIVO_MODERACAO,
  MIN_CARACTERES_MOTIVO_MODERACAO,
} from '../model/acoes';

export interface ModalAcaoModeracaoProps {
  aberto: boolean;
  titulo: string;
  descricao: React.ReactNode;
  rotuloConfirmar: string;
  /** Pede o motivo (obrigatório) antes de confirmar. */
  pedirMotivo?: boolean;
  tom?: 'padrao' | 'perigo';
  /** Campos extras exibidos acima do motivo (ex.: duração da penalidade). */
  children?: React.ReactNode;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => Promise<void>;
}

export const ModalAcaoModeracao: React.FC<ModalAcaoModeracaoProps> = ({
  aberto,
  titulo,
  descricao,
  rotuloConfirmar,
  pedirMotivo = true,
  tom = 'padrao',
  children,
  aoFechar,
  aoConfirmar,
}) => {
  const idTitulo = useId();
  const idMotivo = useId();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setMotivo('');
    setErro(null);
    setEnviando(false);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const lidarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) aoFechar();
    };
    document.addEventListener('keydown', lidarEscape);
    return () => document.removeEventListener('keydown', lidarEscape);
  }, [aberto, enviando, aoFechar]);

  if (!aberto) return null;

  const perigo = tom === 'perigo';

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    const limpo = motivo.trim();
    if (pedirMotivo && limpo.length < MIN_CARACTERES_MOTIVO_MODERACAO) {
      setErro(`Informe o motivo com pelo menos ${MIN_CARACTERES_MOTIVO_MODERACAO} caracteres.`);
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      await aoConfirmar(limpo);
      aoFechar();
    } catch (falha) {
      setErro(
        falha instanceof ErroApi && falha.message
          ? falha.message
          : 'Não foi possível concluir a ação. Tente novamente.'
      );
      setEnviando(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      onClick={() => !enviando && aoFechar()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <form
        onSubmit={confirmar}
        onClick={(e) => e.stopPropagation()}
        noValidate
        className={cn(
          'w-full max-w-md space-y-4 rounded-2xl border bg-night-950 p-6 shadow-2xl',
          perigo ? 'border-red-500/35' : 'border-fire-500/30'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={idTitulo} className="text-base font-extrabold text-white">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            disabled={enviando}
            aria-label="Fechar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-night-400 transition-colors hover:bg-night-800 hover:text-white cursor-pointer"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        <div className="text-sm text-night-300">{descricao}</div>

        {children}

        {pedirMotivo && (
          <div className="space-y-1.5">
            <label
              htmlFor={idMotivo}
              className="block text-xs font-semibold uppercase tracking-wider text-night-300"
            >
              Motivo
            </label>
            <textarea
              id={idMotivo}
              rows={3}
              maxLength={MAX_CARACTERES_MOTIVO_MODERACAO}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              disabled={enviando}
              placeholder="Explique o motivo. Ele é enviado ao jogador e fica no histórico."
              className="w-full rounded-xl border border-night-700 bg-night-900 px-4 py-2.5 text-sm text-white placeholder:text-night-500 focus:border-fire-500 focus:outline-none focus:ring-2 focus:ring-fire-500/40"
            />
            <p className="text-right text-[11px] text-night-500 tabular-nums">
              {motivo.length}/{MAX_CARACTERES_MOTIVO_MODERACAO}
            </p>
          </div>
        )}

        {erro && (
          <p role="alert" className="text-xs font-medium text-red-400">
            {erro}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variante="contorno" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Button>
          <button
            type="submit"
            disabled={enviando}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
              perigo
                ? 'border-red-500/50 bg-red-600 hover:bg-red-500'
                : 'border-ember-400/30 bg-fire-600 hover:bg-fire-500'
            )}
          >
            {enviando && (
              <span
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                aria-hidden="true"
              />
            )}
            {rotuloConfirmar}
          </button>
        </div>
      </form>
    </div>
  );
};
