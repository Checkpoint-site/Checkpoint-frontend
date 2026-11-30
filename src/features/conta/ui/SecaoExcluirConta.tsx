import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { contaApi } from '@shared/api';
import { ROTAS } from '@shared/config';
import { Button, CampoSenha, IconeAlerta, IconeFechar, IconeLixeira } from '@shared/ui';
import { mensagemDeErro } from '../model/regras';
import { PainelExpansivel } from './PainelExpansivel';

export const SecaoExcluirConta: React.FC = () => {
  const navigate = useNavigate();
  const [modalAberto, setModalAberto] = useState(false);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const fecharModal = useCallback(() => {
    if (excluindo) return;
    setModalAberto(false);
    setSenha('');
    setErro(null);
  }, [excluindo]);

  useEffect(() => {
    if (!modalAberto) return;
    const lidarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fecharModal();
    };
    document.addEventListener('keydown', lidarEscape);
    return () => document.removeEventListener('keydown', lidarEscape);
  }, [modalAberto, fecharModal]);

  const confirmarExclusao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senha) {
      setErro('Informe sua senha para confirmar.');
      return;
    }

    setErro(null);
    setExcluindo(true);
    try {
      await contaApi.excluirConta({ senha });
      navigate(ROTAS.INICIO, { replace: true });
    } catch (falha) {
      setErro(
        mensagemDeErro(falha, 'Não foi possível excluir a conta. Tente novamente.'),
      );
      setExcluindo(false);
    }
  };

  return (
    <>
      <PainelExpansivel
        titulo="Excluir conta"
        tom="perigo"
        icone={<IconeAlerta tamanho={20} />}
        descricao="Encerrar sua conta de forma definitiva"
      >
        <div className="space-y-4">
          <p className="text-xs text-night-300">
            Sua conta deixa de existir no Checkpoint: perfil, diário, reviews, estantes e
            seguidores somem para todos e não é possível desfazer. O e-mail fica livre
            para você criar uma conta nova no futuro.
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setModalAberto(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-600/90 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 cursor-pointer"
            >
              <IconeLixeira tamanho={16} />
              Excluir minha conta
            </button>
          </div>
        </div>
      </PainelExpansivel>

      {modalAberto && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="titulo-excluir-conta"
          aria-describedby="descricao-excluir-conta"
          onClick={fecharModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <form
            onSubmit={confirmarExclusao}
            onClick={(e) => e.stopPropagation()}
            noValidate
            className="w-full max-w-md bg-night-950 border border-red-500/30 rounded-2xl p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/35 bg-red-950/50 text-red-400">
                  <IconeAlerta tamanho={20} />
                </span>
                <h2
                  id="titulo-excluir-conta"
                  className="text-base font-extrabold text-white"
                >
                  Tem certeza que quer excluir sua conta?
                </h2>
              </div>
              <button
                type="button"
                onClick={fecharModal}
                aria-label="Fechar confirmação"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-night-400 hover:text-white hover:bg-night-800 transition-colors cursor-pointer"
              >
                <IconeFechar tamanho={16} />
              </button>
            </div>

            <p id="descricao-excluir-conta" className="text-sm text-night-300">
              Você vai perder{' '}
              <strong className="text-red-300">todos os seus dados</strong>: perfil,
              diário, reviews, estantes e seguidores. Essa ação não pode ser desfeita.
            </p>

            <CampoSenha
              rotulo="Digite sua senha para confirmar"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              disabled={excluindo}
              autoFocus
            />

            {erro && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {erro}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variante="contorno"
                onClick={fecharModal}
                disabled={excluindo}
              >
                Cancelar
              </Button>
              <button
                type="submit"
                disabled={excluindo}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {excluindo && (
                  <span
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                )}
                Sim, excluir minha conta
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
