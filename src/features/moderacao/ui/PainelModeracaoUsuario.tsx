import React, { useEffect, useState } from 'react';
import { ErroApi, moderacaoApi, type SituacaoUsuarioModeracaoDto } from '@shared/api';
import { IconeEscudo, IconeLixeira, IconeRelogio, IconeSair } from '@shared/ui';
import { formatarDataHoraModeracao, rotuloPerfilUsuario } from '../model/tipos';
import { ModalAcaoModeracao } from './ModalAcaoModeracao';
import { ModalPenalidade } from './ModalPenalidade';

export interface PainelModeracaoUsuarioProps {
  idUsuario: number;
  /** Chamado depois que um administrador bane o jogador. */
  aoBanir?: () => void;
}

type ModalAberto = 'penalidade' | 'encerrar' | 'banir' | 'rebaixar' | null;

/**
 * Faixa de moderação no perfil público, visível só para moderadores e administradores.
 * As ações exibidas vêm do backend, que aplica a hierarquia.
 */
export const PainelModeracaoUsuario: React.FC<PainelModeracaoUsuarioProps> = ({
  idUsuario,
  aoBanir,
}) => {
  const [situacao, setSituacao] = useState<SituacaoUsuarioModeracaoDto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalAberto>(null);

  useEffect(() => {
    let ativo = true;
    setErro(null);
    moderacaoApi
      .obterSituacaoUsuario(idUsuario)
      .then((dados) => {
        if (ativo) setSituacao(dados);
      })
      .catch((falha) => {
        if (!ativo) return;
        setErro(
          falha instanceof ErroApi && falha.message
            ? falha.message
            : 'Não foi possível carregar a situação do jogador.'
        );
      });
    return () => {
      ativo = false;
    };
  }, [idUsuario]);

  if (erro) {
    return (
      <p role="alert" className="text-xs text-red-400">
        {erro}
      </p>
    );
  }

  if (!situacao) return null;

  const semAcoes = !situacao.podeSuspender && !situacao.podeBanir;
  const botao =
    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer';

  return (
    <section
      aria-label="Moderação do jogador"
      className="rounded-2xl border border-ember-400/25 bg-fire-500/5 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-ember-400/30 bg-fire-500/10 text-ember-400">
            <IconeEscudo tamanho={17} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ember-400">
              Moderação
            </p>
            <p className="text-sm text-night-200">
              {rotuloPerfilUsuario(situacao.tipoPerfil)}
              {situacao.suspenso && situacao.suspensoAte ? (
                <span className="ml-2 rounded-full border border-red-500/40 bg-red-950/50 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                  Penalizado até {formatarDataHoraModeracao(situacao.suspensoAte)}
                </span>
              ) : (
                <span className="ml-2 text-xs text-night-400">· sem penalidade ativa</span>
              )}
            </p>
          </div>
        </div>

        {semAcoes ? (
          <p className="text-xs text-night-400">
            Você não tem permissão para moderar este jogador.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {situacao.podeSuspender &&
              (situacao.suspenso ? (
                <button
                  type="button"
                  onClick={() => setModal('encerrar')}
                  className={`${botao} border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`}
                >
                  <IconeRelogio tamanho={14} />
                  Encerrar penalidade
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setModal('penalidade')}
                  className={`${botao} border-night-600 bg-night-900 text-night-100 hover:border-red-500/50 hover:text-red-200`}
                >
                  <IconeRelogio tamanho={14} />
                  Aplicar penalidade
                </button>
              ))}
            {situacao.podeRebaixar && (
              <button
                type="button"
                onClick={() => setModal('rebaixar')}
                className={`${botao} border-night-600 bg-night-900 text-night-100 hover:border-ember-400/50 hover:text-ember-200`}
              >
                <IconeSair tamanho={14} />
                Tirar da moderação
              </button>
            )}
            {situacao.podeBanir && (
              <button
                type="button"
                onClick={() => setModal('banir')}
                className={`${botao} border-red-500/50 bg-red-600/90 text-white hover:bg-red-500`}
              >
                <IconeLixeira tamanho={14} />
                Banir
              </button>
            )}
          </div>
        )}
      </div>

      <ModalPenalidade
        aberto={modal === 'penalidade'}
        idUsuario={situacao.idUsuario}
        nomeUsuario={situacao.nome}
        aoFechar={() => setModal(null)}
        aoPenalizar={setSituacao}
      />

      <ModalAcaoModeracao
        aberto={modal === 'encerrar'}
        titulo={`Encerrar a penalidade de ${situacao.nome}?`}
        descricao="O jogador volta a ter acesso imediatamente e é avisado."
        rotuloConfirmar="Encerrar penalidade"
        pedirMotivo={false}
        aoFechar={() => setModal(null)}
        aoConfirmar={async () => {
          setSituacao(await moderacaoApi.removerSuspensao(situacao.idUsuario));
        }}
      />

      <ModalAcaoModeracao
        aberto={modal === 'rebaixar'}
        titulo={`Tirar ${situacao.nome} da moderação?`}
        descricao="Ele volta a ser jogador comum na hora e perde o acesso às ferramentas de moderação."
        rotuloConfirmar="Tirar da moderação"
        pedirMotivo={false}
        aoFechar={() => setModal(null)}
        aoConfirmar={async () => {
          await moderacaoApi.rebaixarModerador(situacao.idUsuario);
          setSituacao(await moderacaoApi.obterSituacaoUsuario(situacao.idUsuario));
        }}
      />

      <ModalAcaoModeracao
        aberto={modal === 'banir'}
        titulo={`Banir ${situacao.nome}?`}
        descricao={
          <>
            A conta é <strong className="text-red-300">excluída</strong> e o e-mail dela fica{' '}
            <strong className="text-red-300">bloqueado</strong>: não pode mais criar conta no
            Checkpoint. Não dá para desfazer.
          </>
        }
        rotuloConfirmar="Banir jogador"
        tom="perigo"
        aoFechar={() => setModal(null)}
        aoConfirmar={async (motivo) => {
          await moderacaoApi.banirUsuario(situacao.idUsuario, motivo);
          aoBanir?.();
        }}
      />
    </section>
  );
};
