import React, { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { denunciasApi, ErroApi } from '@shared/api';
import { cn } from '@shared/lib';
import { Button, IconeAlerta, IconeCheckCirculo, IconeFechar } from '@shared/ui';
import {
  CATEGORIAS_DENUNCIA,
  MAX_CARACTERES_DESCRICAO_DENUNCIA,
  MIN_CARACTERES_DESCRICAO_DENUNCIA,
  ROTULOS_TIPO_ALVO_DENUNCIA,
  type CategoriaDenuncia,
  type TipoAlvoDenuncia,
} from '../model/tipos';

export interface ModalDenunciaProps {
  aberto: boolean;
  tipoAlvo: TipoAlvoDenuncia;
  idAlvo: number;
  descricaoAlvo?: string;
  aoFechar: () => void;
  aoEnviarComSucesso?: () => void;
}

export const ModalDenuncia: React.FC<ModalDenunciaProps> = ({
  aberto,
  tipoAlvo,
  idAlvo,
  descricaoAlvo,
  aoFechar,
  aoEnviarComSucesso,
}) => {
  const idTitulo = useId();
  const idDescricao = useId();

  const categoriasDisponiveis =
    tipoAlvo === 'Usuario'
      ? CATEGORIAS_DENUNCIA.filter((c) => c.valor !== 'SpoilerSemAviso')
      : CATEGORIAS_DENUNCIA;

  const [categoria, setCategoria] = useState<CategoriaDenuncia>('OfensivoOuAssedio');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setCategoria('OfensivoOuAssedio');
    setDescricao('');
    setErro(null);
    setEnviando(false);
    setEnviada(false);
  }, [aberto, tipoAlvo, idAlvo]);

  useEffect(() => {
    if (!aberto) return;
    const lidarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) aoFechar();
    };
    document.addEventListener('keydown', lidarEscape);
    return () => document.removeEventListener('keydown', lidarEscape);
  }, [aberto, enviando, aoFechar]);

  if (!aberto) return null;

  const rotuloAlvo = ROTULOS_TIPO_ALVO_DENUNCIA[tipoAlvo].toLowerCase();
  const tamanhoLimpo = descricao.trim().length;

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setErro(null);

    const textoLimpo = descricao.trim();
    if (textoLimpo.length < MIN_CARACTERES_DESCRICAO_DENUNCIA) {
      setErro(
        `Descreva o motivo da denúncia com pelo menos ${MIN_CARACTERES_DESCRICAO_DENUNCIA} caracteres.`
      );
      return;
    }

    if (textoLimpo.length > MAX_CARACTERES_DESCRICAO_DENUNCIA) {
      setErro(
        `A descrição deve ter no máximo ${MAX_CARACTERES_DESCRICAO_DENUNCIA} caracteres.`
      );
      return;
    }

    setEnviando(true);
    try {
      await denunciasApi.criar({
        tipoAlvo,
        idAlvo,
        categoria,
        descricao: textoLimpo,
      });
      setEnviada(true);
      aoEnviarComSucesso?.();
    } catch (falha) {
      setErro(
        falha instanceof ErroApi && falha.message
          ? falha.message
          : 'Não foi possível enviar sua denúncia. Tente novamente.'
      );
    } finally {
      setEnviando(false);
    }
  };

  const conteudoModal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      onClick={() => !enviando && aoFechar()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-red-500/35 bg-night-950 p-6 shadow-2xl shadow-black/80 space-y-5 animar-entrada-painel"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/35 bg-red-950/60 text-red-400">
              <IconeAlerta tamanho={18} />
            </span>
            <div>
              <h2 id={idTitulo} className="text-base font-extrabold text-white">
                Denunciar {rotuloAlvo}
              </h2>
              {descricaoAlvo && (
                <p className="text-xs text-night-400 truncate max-w-xs sm:max-w-sm">
                  {descricaoAlvo}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            disabled={enviando}
            aria-label="Fechar modal de denúncia"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-night-400 transition-colors hover:bg-night-800 hover:text-white cursor-pointer"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        {enviada ? (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-200"
            >
              <IconeCheckCirculo tamanho={18} className="mt-0.5 shrink-0 text-emerald-400" />
              <div className="space-y-1">
                <p className="font-bold text-white">Denúncia enviada com sucesso</p>
                <p className="leading-relaxed text-emerald-100/90">
                  A equipe de moderação já foi notificada. Assim que a análise for concluída,
                  você receberá um aviso nas suas notificações.
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="button" variante="primario" onClick={aoFechar}>
                Entendi
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={enviar} noValidate className="space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-night-300">
                Motivo principal
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {categoriasDisponiveis.map((opcao) => {
                  const ativa = categoria === opcao.valor;
                  return (
                    <button
                      key={opcao.valor}
                      type="button"
                      aria-pressed={ativa}
                      disabled={enviando}
                      onClick={() => setCategoria(opcao.valor)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition-all cursor-pointer',
                        ativa
                          ? 'border-fire-500 bg-fire-500/15 shadow-sm shadow-fire-500/15'
                          : 'border-night-800 bg-night-900/70 hover:border-night-600 hover:bg-night-800/70'
                      )}
                    >
                      <span
                        className={cn(
                          'block text-xs font-bold',
                          ativa ? 'text-white' : 'text-night-200'
                        )}
                      >
                        {opcao.rotulo}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-night-400">
                        {opcao.descricao}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={idDescricao}
                  className="text-xs font-semibold uppercase tracking-wider text-night-300"
                >
                  Detalhes da denúncia *
                </label>
                <span
                  className={cn(
                    'text-[11px] font-semibold tabular-nums',
                    tamanhoLimpo >= MIN_CARACTERES_DESCRICAO_DENUNCIA
                      ? 'text-ember-300'
                      : 'text-night-400'
                  )}
                >
                  {tamanhoLimpo}/{MAX_CARACTERES_DESCRICAO_DENUNCIA}
                </span>
              </div>

              <textarea
                id={idDescricao}
                rows={3}
                maxLength={MAX_CARACTERES_DESCRICAO_DENUNCIA}
                value={descricao}
                onChange={(e) => {
                  setDescricao(e.target.value);
                  if (erro) setErro(null);
                }}
                disabled={enviando}
                placeholder="Explique o que aconteceu para ajudar a moderação a avaliar rapidamente..."
                className={cn(
                  'w-full resize-y rounded-xl border bg-night-900 px-3.5 py-2.5 text-sm text-white placeholder:text-night-500 focus:outline-none focus:ring-2',
                  erro
                    ? 'border-red-500/70 focus:border-red-400 focus:ring-red-500/30'
                    : 'border-night-700 focus:border-fire-500 focus:ring-fire-500/35'
                )}
              />
              <p className="text-[11px] text-night-400">
                Obrigatório · mínimo de {MIN_CARACTERES_DESCRICAO_DENUNCIA} caracteres.
              </p>
            </div>

            {erro && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {erro}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variante="contorno"
                onClick={aoFechar}
                disabled={enviando}
              >
                Cancelar
              </Button>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {enviando ? 'Enviando...' : 'Enviar denúncia'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return conteudoModal;
  }

  return createPortal(conteudoModal, document.body);
};
