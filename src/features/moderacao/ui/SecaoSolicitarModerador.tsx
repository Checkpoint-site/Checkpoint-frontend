import React, { useCallback, useEffect, useState } from 'react';
import { ErroApi, moderacaoApi } from '@shared/api';
import { cn } from '@shared/lib';
import {
  Botao,
  IconeAlerta,
  IconeCheckCirculo,
  IconeEscudo,
  IconeRelogio,
} from '@shared/ui';
import {
  formatarDataHoraModeracao,
  MAX_CARACTERES_MOTIVO_SOLICITACAO,
  METADADOS_STATUS_MODERACAO,
  MIN_CARACTERES_MOTIVO_SOLICITACAO,
  solicitacaoEstaAberta,
  type SolicitacaoModeradorResponseDto,
} from '../model/tipos';

export interface SecaoSolicitarModeradorProps {
  aoAlterarSolicitacao?: (solicitacao: SolicitacaoModeradorResponseDto | null) => void;
}

export const SecaoSolicitarModerador: React.FC<SecaoSolicitarModeradorProps> = ({
  aoAlterarSolicitacao,
}) => {
  const [solicitacao, setSolicitacao] =
    useState<SolicitacaoModeradorResponseDto | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const [motivo, setMotivo] = useState('');
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null);

  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const carregarMinhaSolicitacao = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento(null);

    try {
      const resposta = await moderacaoApi.obterMinhaSolicitacao();
      setSolicitacao(resposta);
      aoAlterarSolicitacao?.(resposta);
    } catch (erro) {
      const mensagem =
        erro instanceof ErroApi
          ? erro.message
          : 'Não foi possível consultar o status da sua solicitação de moderação.';
      setErroCarregamento(mensagem);
    } finally {
      setCarregando(false);
    }
  }, [aoAlterarSolicitacao]);

  useEffect(() => {
    void carregarMinhaSolicitacao();
  }, [carregarMinhaSolicitacao]);

  const tamanhoMotivoLimpo = motivo.trim().length;

  const lidarComEnvio = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setErroFormulario(null);
    setMensagemSucesso(null);

    const textoLimpo = motivo.trim();
    if (textoLimpo.length < MIN_CARACTERES_MOTIVO_SOLICITACAO) {
      setErroFormulario(
        `Descreva o motivo com pelo menos ${MIN_CARACTERES_MOTIVO_SOLICITACAO} caracteres.`
      );
      return;
    }

    if (textoLimpo.length > MAX_CARACTERES_MOTIVO_SOLICITACAO) {
      setErroFormulario(
        `O motivo deve ter no máximo ${MAX_CARACTERES_MOTIVO_SOLICITACAO} caracteres.`
      );
      return;
    }

    setEnviando(true);
    try {
      const criada = await moderacaoApi.criarSolicitacao({ motivo: textoLimpo });
      setSolicitacao(criada);
      aoAlterarSolicitacao?.(criada);
      setMotivo('');
      setConfirmandoCancelamento(false);
      setMensagemSucesso(
        'Solicitação enviada! Agora a equipe de moderação poderá avaliar seu pedido.'
      );
    } catch (erro) {
      const mensagem =
        erro instanceof ErroApi
          ? erro.message
          : 'Não foi possível enviar sua solicitação. Tente novamente.';
      setErroFormulario(mensagem);
    } finally {
      setEnviando(false);
    }
  };

  const lidarComCancelamento = async () => {
    if (!solicitacao) return;

    setCancelando(true);
    setErroCancelamento(null);
    setMensagemSucesso(null);

    try {
      const atualizada = await moderacaoApi.cancelarSolicitacao(solicitacao.id);
      setSolicitacao(atualizada);
      aoAlterarSolicitacao?.(atualizada);
      setConfirmandoCancelamento(false);
      setMensagemSucesso(
        'Sua solicitação foi cancelada. Você pode enviar uma nova quando quiser.'
      );
    } catch (erro) {
      const mensagem =
        erro instanceof ErroApi
          ? erro.message
          : 'Não foi possível cancelar a solicitação.';
      setErroCancelamento(mensagem);
    } finally {
      setCancelando(false);
    }
  };

  const estaAberta = solicitacao ? solicitacaoEstaAberta(solicitacao.status) : false;
  const metaStatus = solicitacao
    ? METADADOS_STATUS_MODERACAO[solicitacao.status]
    : null;

  return (
    <div className="space-y-6">
      {/* Explicação do programa de moderação */}
      <div className="rounded-2xl border border-night-700/80 bg-night-950/65 p-5 space-y-3">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fire-500/35 bg-fire-500/15 text-ember-400">
            <IconeEscudo tamanho={20} />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">
              Como funciona a aprovação de moderadores
            </h3>
            <p className="text-xs leading-relaxed text-night-300">
              Moderadores ajudam a manter a fogueira acolhedora marcando spoilers em
              reviews e avaliando novas solicitações da comunidade. Para ser promovido,
              seu pedido precisa de{' '}
              <strong className="text-ember-300">2 aprovações de moderadores</strong>{' '}
              distintos ou{' '}
              <strong className="text-ember-300">1 aprovação de um administrador</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback de sucesso */}
      {mensagemSucesso && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3.5 text-xs text-emerald-200 animar-entrada-painel"
        >
          <IconeCheckCirculo tamanho={18} className="mt-0.5 shrink-0 text-emerald-400" />
          <p className="leading-relaxed">{mensagemSucesso}</p>
        </div>
      )}

      {/* Estado de carregamento */}
      {carregando && (
        <div
          aria-busy="true"
          aria-label="Carregando status da solicitação de moderação"
          className="rounded-2xl border border-night-800 bg-night-950/60 p-6 space-y-3 animate-pulse"
        >
          <div className="h-4 w-44 rounded-lg bg-night-800" />
          <div className="h-3 w-full rounded-lg bg-night-800/80" />
          <div className="h-3 w-3/4 rounded-lg bg-night-800/60" />
        </div>
      )}

      {/* Erro ao consultar o backend */}
      {!carregando && erroCarregamento && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-950/35 p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <IconeAlerta tamanho={18} className="mt-0.5 shrink-0 text-red-400" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-red-200">
                Não foi possível carregar sua solicitação
              </p>
              <p className="text-xs text-red-300/90">{erroCarregamento}</p>
            </div>
          </div>
          <div>
            <Botao
              type="button"
              variante="contorno"
              tamanho="pequeno"
              onClick={() => void carregarMinhaSolicitacao()}
            >
              Tentar novamente
            </Botao>
          </div>
        </div>
      )}

      {/* Solicitação aberta (Pendente ou AguardandoSegundaAprovacao) */}
      {!carregando && !erroCarregamento && solicitacao && estaAberta && metaStatus && (
        <section
          aria-label="Solicitação de moderação em andamento"
          className="rounded-2xl border border-fire-500/35 bg-night-950/75 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-night-800 pb-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-night-400">
                Solicitação #{solicitacao.id}
              </p>
              <h3 className="text-base font-extrabold text-white">
                Seu pedido está em análise
              </h3>
              <p className="text-xs text-night-300">{metaStatus.descricaoCurta}</p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                metaStatus.classeBadge
              )}
            >
              <IconeRelogio tamanho={14} />
              <span>{metaStatus.rotulo}</span>
            </span>
          </div>

          {/* Progresso das 2 aprovações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={cn(
                'rounded-xl border p-3.5 transition-colors',
                solicitacao.idPrimeiroAprovador
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-night-800 bg-night-900/70'
              )}
            >
              <div className="flex items-center gap-2">
                {solicitacao.idPrimeiroAprovador ? (
                  <IconeCheckCirculo tamanho={16} className="text-emerald-400 shrink-0" />
                ) : (
                  <IconeRelogio tamanho={16} className="text-ember-400 shrink-0" />
                )}
                <span className="text-xs font-bold text-white">1ª Aprovação</span>
              </div>
              <p className="mt-1.5 text-[11px] text-night-300">
                {solicitacao.idPrimeiroAprovador
                  ? `Aprovada por ${solicitacao.nomePrimeiroAprovador || 'Moderador'} em ${formatarDataHoraModeracao(solicitacao.dataPrimeiraAprovacao)}`
                  : 'Aguardando avaliação de um moderador ou administrador.'}
              </p>
            </div>

            <div
              className={cn(
                'rounded-xl border p-3.5 transition-colors',
                solicitacao.idSegundoAprovador
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-night-800 bg-night-900/70'
              )}
            >
              <div className="flex items-center gap-2">
                {solicitacao.idSegundoAprovador ? (
                  <IconeCheckCirculo tamanho={16} className="text-emerald-400 shrink-0" />
                ) : (
                  <IconeRelogio tamanho={16} className="text-night-400 shrink-0" />
                )}
                <span className="text-xs font-bold text-white">2ª Aprovação</span>
              </div>
              <p className="mt-1.5 text-[11px] text-night-300">
                {solicitacao.idSegundoAprovador
                  ? `Aprovada por ${solicitacao.nomeSegundoAprovador || 'Moderador'} em ${formatarDataHoraModeracao(solicitacao.dataSegundaAprovacao)}`
                  : 'Necessária para concluir a promoção (ou aprovação direta de um Admin).'}
              </p>
            </div>
          </div>

          {/* Motivo enviado */}
          <div className="rounded-xl border border-night-800 bg-night-900/70 p-4 space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-night-400">
              Motivo enviado
            </span>
            <p className="text-sm leading-relaxed text-night-100 whitespace-pre-wrap">
              {solicitacao.motivo}
            </p>
            <p className="pt-1 text-[11px] text-night-400">
              Enviada em {formatarDataHoraModeracao(solicitacao.dataCriacao)}
            </p>
          </div>

          {erroCancelamento && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-300"
            >
              {erroCancelamento}
            </div>
          )}

          {/* Cancelamento (permitido pelo backend apenas quando Pendente) */}
          <div className="border-t border-night-800 pt-4">
            {solicitacao.status === 'Pendente' ? (
              confirmandoCancelamento ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-950/25 px-4 py-3">
                  <p className="text-xs text-red-200">
                    Tem certeza que deseja cancelar sua solicitação de moderação?
                  </p>
                  <div className="flex items-center gap-2">
                    <Botao
                      type="button"
                      variante="fantasma"
                      tamanho="pequeno"
                      disabled={cancelando}
                      onClick={() => setConfirmandoCancelamento(false)}
                    >
                      Voltar
                    </Botao>
                    <button
                      type="button"
                      disabled={cancelando}
                      onClick={() => void lidarComCancelamento()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/50 bg-red-950/70 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900/70 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-night-400">
                    Mudou de ideia? Você pode cancelar enquanto a solicitação ainda está pendente.
                  </p>
                  <Botao
                    type="button"
                    variante="contorno"
                    tamanho="pequeno"
                    onClick={() => {
                      setErroCancelamento(null);
                      setConfirmandoCancelamento(true);
                    }}
                  >
                    Cancelar solicitação
                  </Botao>
                </div>
              )
            ) : (
              <p className="text-xs text-night-400">
                Sua solicitação já recebeu a primeira aprovação e não pode mais ser cancelada.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Solicitação já aprovada (enquanto o token ainda é Regular antes de relogar) */}
      {!carregando &&
        !erroCarregamento &&
        solicitacao &&
        solicitacao.status === 'Aprovada' && (
          <section
            aria-label="Solicitação de moderação aprovada"
            className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-3"
          >
            <div className="flex items-center gap-2.5 text-emerald-300">
              <IconeCheckCirculo tamanho={22} />
              <h3 className="text-base font-extrabold text-white">
                Parabéns! Sua solicitação foi aprovada
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-emerald-100/90">
              Seu perfil já foi atualizado para <strong>Moderador</strong>. Saia e entre
              novamente na sua conta para renovar sua sessão e liberar o painel de
              moderação.
            </p>
            <p className="text-[11px] text-emerald-200/80">
              Aprovada em {formatarDataHoraModeracao(solicitacao.dataAtualizacao)}
              {solicitacao.nomePrimeiroAprovador
                ? ` · Aprovador(es): ${[
                    solicitacao.nomePrimeiroAprovador,
                    solicitacao.nomeSegundoAprovador,
                  ]
                    .filter(Boolean)
                    .join(', ')}`
                : ''}
            </p>
          </section>
        )}

      {/* Sem solicitação aberta (nenhuma, Recusada, Cancelada ou Revogada) -> formulário */}
      {!carregando &&
        !erroCarregamento &&
        (!solicitacao ||
          solicitacao.status === 'Recusada' ||
          solicitacao.status === 'Cancelada' ||
          solicitacao.status === 'Revogada') && (
          <div className="space-y-5">
            {solicitacao?.status === 'Revogada' && (
              <div
                role="status"
                className="rounded-2xl border border-night-700/80 bg-night-950/60 p-4 space-y-1.5"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-night-200">
                  <IconeAlerta tamanho={15} />
                  <span>Seu acesso de moderador foi removido</span>
                </span>
                <p className="text-xs leading-relaxed text-night-300">
                  Um administrador tirou você da moderação. Obrigado por ter ajudado a cuidar
                  da comunidade! Se quiser voltar, envie um novo pedido abaixo.
                </p>
              </div>
            )}

            {solicitacao?.status === 'Recusada' && (
              <div className="rounded-2xl border border-red-500/35 bg-red-950/30 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-300">
                    <IconeAlerta tamanho={15} />
                    <span>Última solicitação recusada</span>
                  </span>
                  <span className="text-[11px] text-night-400">
                    {formatarDataHoraModeracao(solicitacao.dataAtualizacao)}
                  </span>
                </div>
                {solicitacao.motivoRecusa && (
                  <p className="text-xs leading-relaxed text-red-100/90">
                    <strong>Motivo informado:</strong> {solicitacao.motivoRecusa}
                  </p>
                )}
                <p className="text-[11px] text-night-300">
                  Você pode enviar uma nova solicitação explicando como pretende contribuir
                  com a comunidade.
                </p>
              </div>
            )}

            {solicitacao?.status === 'Cancelada' && (
              <div className="rounded-2xl border border-night-700/80 bg-night-950/60 px-4 py-3 text-xs text-night-300">
                Sua solicitação anterior (#{solicitacao.id}) foi cancelada em{' '}
                {formatarDataHoraModeracao(solicitacao.dataAtualizacao)}. Caso queira,
                envie um novo pedido abaixo.
              </div>
            )}

            <form
              onSubmit={lidarComEnvio}
              noValidate
              aria-label="Formulário de solicitação para moderador"
              className="space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="motivo-solicitacao-moderador"
                    className="text-sm font-bold text-white"
                  >
                    Por que você gostaria de ser moderador?
                  </label>
                  <span
                    className={cn(
                      'text-[11px] font-semibold tabular-nums',
                      tamanhoMotivoLimpo > MAX_CARACTERES_MOTIVO_SOLICITACAO
                        ? 'text-red-400'
                        : tamanhoMotivoLimpo >= MIN_CARACTERES_MOTIVO_SOLICITACAO
                          ? 'text-ember-300'
                          : 'text-night-400'
                    )}
                  >
                    {tamanhoMotivoLimpo}/{MAX_CARACTERES_MOTIVO_SOLICITACAO}
                  </span>
                </div>

                <textarea
                  id="motivo-solicitacao-moderador"
                  name="motivo"
                  rows={5}
                  maxLength={MAX_CARACTERES_MOTIVO_SOLICITACAO}
                  value={motivo}
                  onChange={(evento) => {
                    setMotivo(evento.target.value);
                    if (erroFormulario) setErroFormulario(null);
                  }}
                  placeholder="Conte sua experiência na comunidade, os gêneros de jogos que acompanha e como pretende ajudar na moderação de reviews e spoilers..."
                  className={cn(
                    'w-full resize-y rounded-2xl border bg-night-950/80 px-4 py-3 text-sm text-white placeholder:text-night-400/80 transition-colors focus:outline-none',
                    erroFormulario
                      ? 'border-red-500/70 focus:border-red-400'
                      : 'border-night-700/90 focus:border-fire-500/70'
                  )}
                />

                <p className="text-[11px] text-night-400">
                  Mínimo de {MIN_CARACTERES_MOTIVO_SOLICITACAO} e máximo de{' '}
                  {MAX_CARACTERES_MOTIVO_SOLICITACAO} caracteres.
                </p>

                {erroFormulario && (
                  <p role="alert" className="text-xs font-medium text-red-400">
                    {erroFormulario}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Botao
                  type="submit"
                  variante="primario"
                  tamanho="medio"
                  carregando={enviando}
                >
                  {enviando ? 'Enviando solicitação...' : 'Enviar solicitação'}
                </Botao>
              </div>
            </form>
          </div>
        )}
    </div>
  );
};
