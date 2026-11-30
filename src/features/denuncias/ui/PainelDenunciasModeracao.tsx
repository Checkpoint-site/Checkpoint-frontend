import React, { useCallback, useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { denunciasApi, ErroApi } from '@shared/api';
import { rotaPerfilUsuario } from '@shared/config';
import { cn } from '@shared/lib';
import {
  Botao,
  IconeAlerta,
  IconeCheckCirculo,
  IconeFechar,
  PainelExpansivel,
} from '@shared/ui';
import { formatarDataHoraModeracao } from '@features/moderacao';
import {
  MAX_CARACTERES_OBSERVACAO_DENUNCIA,
  METADADOS_STATUS_DENUNCIA,
  ROTULOS_CATEGORIA_DENUNCIA,
  ROTULOS_TIPO_ALVO_DENUNCIA,
  type AcaoResolucaoDenuncia,
  type DenunciaBackendDto,
  type StatusDenuncia,
  type TipoAlvoDenuncia,
} from '../model/tipos';

type FiltroTipoDenuncia = 'todos' | TipoAlvoDenuncia;

const OPCOES_STATUS: ReadonlyArray<{ valor: StatusDenuncia; rotulo: string }> = [
  { valor: 'Pendente', rotulo: 'Pendentes' },
  { valor: 'Resolvida', rotulo: 'Resolvidas' },
  { valor: 'Descartada', rotulo: 'Descartadas' },
];

const OPCOES_TIPO: ReadonlyArray<{ valor: FiltroTipoDenuncia; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'Post', rotulo: 'Reviews' },
  { valor: 'Comentario', rotulo: 'Comentários' },
  { valor: 'Usuario', rotulo: 'Jogadores' },
];

interface ModalDecisaoEstado {
  modo: 'resolver' | 'descartar';
  denuncia: DenunciaBackendDto;
}

export const PainelDenunciasModeracao: React.FC = () => {
  const idTituloModal = useId();
  const idObservacao = useId();

  const [statusFiltro, setStatusFiltro] = useState<StatusDenuncia>('Pendente');
  const [tipoFiltro, setTipoFiltro] = useState<FiltroTipoDenuncia>('todos');
  const [itens, setItens] = useState<DenunciaBackendDto[]>([]);
  const [totalPendentes, setTotalPendentes] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const [modalDecisao, setModalDecisao] = useState<ModalDecisaoEstado | null>(null);
  const [acaoResolucao, setAcaoResolucao] =
    useState<AcaoResolucaoDenuncia>('ApenasResolver');
  const [observacao, setObservacao] = useState('');
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const carregarDenuncias = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      const resposta = await denunciasApi.listar({
        status: statusFiltro,
        tipoAlvo: tipoFiltro === 'todos' ? undefined : tipoFiltro,
      });
      setItens(resposta.itens);
      setTotalPendentes(resposta.totalPendentes);
    } catch (falha) {
      setErroLista(
        falha instanceof ErroApi && falha.message
          ? falha.message
          : 'Não foi possível carregar a fila de denúncias.'
      );
    } finally {
      setCarregando(false);
    }
  }, [statusFiltro, tipoFiltro]);

  useEffect(() => {
    void carregarDenuncias();
  }, [carregarDenuncias]);

  const abrirModal = (modo: 'resolver' | 'descartar', denuncia: DenunciaBackendDto) => {
    setModalDecisao({ modo, denuncia });
    setAcaoResolucao('ApenasResolver');
    setObservacao('');
    setErroModal(null);
    setProcessando(false);
  };

  const fecharModal = () => {
    if (processando) return;
    setModalDecisao(null);
  };

  const confirmarDecisao = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!modalDecisao) return;

    setProcessando(true);
    setErroModal(null);
    setMensagemSucesso(null);

    try {
      const obsLimpa = observacao.trim() || undefined;
      if (modalDecisao.modo === 'resolver') {
        await denunciasApi.resolver(modalDecisao.denuncia.idDenuncia, {
          acao: acaoResolucao,
          observacao: obsLimpa,
        });
        setMensagemSucesso(
          `Denúncia #${modalDecisao.denuncia.idDenuncia} marcada como resolvida e registrada no histórico.`
        );
      } else {
        await denunciasApi.descartar(modalDecisao.denuncia.idDenuncia, {
          observacao: obsLimpa,
        });
        setMensagemSucesso(
          `Denúncia #${modalDecisao.denuncia.idDenuncia} descartada e registrada no histórico.`
        );
      }

      setModalDecisao(null);
      await carregarDenuncias();
    } catch (falha) {
      setErroModal(
        falha instanceof ErroApi && falha.message
          ? falha.message
          : 'Não foi possível concluir a análise da denúncia.'
      );
      setProcessando(false);
    }
  };

  const descricaoHeader =
    totalPendentes > 0
      ? `${totalPendentes} ${totalPendentes === 1 ? 'denúncia pendente' : 'denúncias pendentes'} aguardando análise`
      : 'Nenhuma denúncia pendente no momento';

  const alvoEhConteudo =
    modalDecisao?.denuncia.tipoAlvo === 'Post' ||
    modalDecisao?.denuncia.tipoAlvo === 'Comentario';

  return (
    <>
      <PainelExpansivel
        titulo="Denúncias da comunidade"
        icone={<IconeAlerta tamanho={20} />}
        descricao={descricaoHeader}
        abertoInicial={false}
      >
        <div className="space-y-4">
          {/* Filtros de status e tipo */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Filtrar denúncias por status"
              className="flex flex-wrap gap-1 rounded-xl border border-night-800 bg-night-950/70 p-1"
            >
              {OPCOES_STATUS.map((opcao) => {
                const ativo = statusFiltro === opcao.valor;
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    role="tab"
                    aria-selected={ativo}
                    onClick={() => setStatusFiltro(opcao.valor)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                      ativo
                        ? 'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow-sm'
                        : 'text-night-300 hover:bg-night-800 hover:text-white'
                    )}
                  >
                    {opcao.rotulo}
                    {opcao.valor === 'Pendente' && totalPendentes > 0
                      ? ` (${totalPendentes})`
                      : ''}
                  </button>
                );
              })}
            </div>

            <div
              role="tablist"
              aria-label="Filtrar denúncias por tipo de alvo"
              className="flex flex-wrap gap-1 rounded-xl border border-night-800 bg-night-950/70 p-1"
            >
              {OPCOES_TIPO.map((opcao) => {
                const ativo = tipoFiltro === opcao.valor;
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    role="tab"
                    aria-selected={ativo}
                    onClick={() => setTipoFiltro(opcao.valor)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                      ativo
                        ? 'bg-night-800 text-ember-300 border border-fire-500/40'
                        : 'text-night-400 hover:text-white'
                    )}
                  >
                    {opcao.rotulo}
                  </button>
                );
              })}
            </div>
          </div>

          {mensagemSucesso && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 animar-entrada-painel"
            >
              <IconeCheckCirculo tamanho={16} className="mt-0.5 shrink-0 text-emerald-400" />
              <p>{mensagemSucesso}</p>
            </div>
          )}

          {carregando ? (
            <p className="text-xs text-night-400 py-3">Carregando denúncias...</p>
          ) : erroLista ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-950/35 p-4 space-y-2.5"
            >
              <p className="text-xs text-red-200">{erroLista}</p>
              <Botao
                type="button"
                variante="contorno"
                tamanho="pequeno"
                onClick={() => void carregarDenuncias()}
              >
                Tentar novamente
              </Botao>
            </div>
          ) : itens.length === 0 ? (
            <div className="rounded-xl border border-night-800 bg-night-950/60 px-5 py-8 text-center space-y-1.5">
              <p className="text-sm font-bold text-white">
                Nenhuma denúncia encontrada neste filtro
              </p>
              <p className="text-xs text-night-400">
                Quando jogadores denunciarem reviews, comentários ou perfis, eles aparecerão
                aqui para análise.
              </p>
            </div>
          ) : (
            <ul aria-label="Lista de denúncias" className="space-y-3">
              {itens.map((denuncia) => {
                const metaStatus = METADADOS_STATUS_DENUNCIA[denuncia.status];
                return (
                  <li
                    key={denuncia.idDenuncia}
                    className="rounded-2xl border border-night-700/80 bg-night-950/75 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-red-500/35 bg-red-950/50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                          {ROTULOS_CATEGORIA_DENUNCIA[denuncia.categoria]}
                        </span>
                        <span className="rounded-full border border-night-700 bg-night-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-night-200">
                          {ROTULOS_TIPO_ALVO_DENUNCIA[denuncia.tipoAlvo]}
                        </span>
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                            metaStatus.classeBadge
                          )}
                        >
                          {metaStatus.rotulo}
                        </span>
                        <span className="text-[11px] text-night-500">
                          #{denuncia.idDenuncia}
                        </span>
                      </div>

                      <time
                        dateTime={denuncia.dataCriacao}
                        className="text-[11px] text-night-400"
                      >
                        {denuncia.tempoAtras} · {formatarDataHoraModeracao(denuncia.dataCriacao)}
                      </time>
                    </div>

                    <div className="text-xs text-night-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        Denunciado por{' '}
                        {denuncia.codigoPublicoDenunciante ? (
                          <Link
                            to={rotaPerfilUsuario(denuncia.codigoPublicoDenunciante)}
                            className="font-semibold text-white hover:text-ember-300"
                          >
                            {denuncia.nomeDenunciante}
                          </Link>
                        ) : (
                          <strong className="text-white">{denuncia.nomeDenunciante}</strong>
                        )}
                      </span>
                      {denuncia.nomeUsuarioAlvo && (
                        <span>
                          · Alvo:{' '}
                          {denuncia.codigoPublicoUsuarioAlvo ? (
                            <Link
                              to={rotaPerfilUsuario(denuncia.codigoPublicoUsuarioAlvo)}
                              className="font-semibold text-ember-300 hover:underline"
                            >
                              {denuncia.nomeUsuarioAlvo}
                            </Link>
                          ) : (
                            <strong className="text-ember-300">
                              {denuncia.nomeUsuarioAlvo}
                            </strong>
                          )}
                        </span>
                      )}
                    </div>

                    {denuncia.previaConteudoAlvo && denuncia.tipoAlvo !== 'Usuario' && (
                      <div className="rounded-xl border border-night-800 bg-night-900/60 px-3.5 py-2.5 text-xs text-night-300 italic">
                        &ldquo;{denuncia.previaConteudoAlvo}&rdquo;
                      </div>
                    )}

                    <div className="rounded-xl border border-night-800/90 bg-night-900/85 p-3 space-y-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-night-400">
                        Motivo relatado
                      </span>
                      <p className="text-xs leading-relaxed text-night-100 whitespace-pre-wrap">
                        {denuncia.descricao}
                      </p>
                    </div>

                    {denuncia.status !== 'Pendente' && (
                      <p className="text-[11px] text-night-400">
                        {denuncia.status === 'Resolvida' ? 'Resolvida' : 'Descartada'} por{' '}
                        <strong className="text-night-200">
                          {denuncia.nomeAvaliador || 'Moderação'}
                        </strong>
                        {denuncia.dataResolucao
                          ? ` em ${formatarDataHoraModeracao(denuncia.dataResolucao)}`
                          : ''}
                        {denuncia.observacaoResolucao
                          ? ` · Obs.: ${denuncia.observacaoResolucao}`
                          : ''}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-night-800 pt-3">
                      {denuncia.linkAlvo ? (
                        <Link
                          to={denuncia.linkAlvo}
                          className="text-xs font-semibold text-ember-400 hover:text-ember-300 transition-colors"
                        >
                          Abrir {ROTULOS_TIPO_ALVO_DENUNCIA[denuncia.tipoAlvo].toLowerCase()} →
                        </Link>
                      ) : (
                        <span className="text-[11px] text-night-500">
                          Conteúdo indisponível
                        </span>
                      )}

                      {denuncia.status === 'Pendente' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Botao
                            type="button"
                            variante="primario"
                            tamanho="pequeno"
                            onClick={() => abrirModal('resolver', denuncia)}
                          >
                            Resolver
                          </Botao>
                          <Botao
                            type="button"
                            variante="contorno"
                            tamanho="pequeno"
                            onClick={() => abrirModal('descartar', denuncia)}
                          >
                            Descartar
                          </Botao>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PainelExpansivel>

      {modalDecisao && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTituloModal}
          onClick={fecharModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <form
            onSubmit={confirmarDecisao}
            onClick={(e) => e.stopPropagation()}
            noValidate
            className="w-full max-w-md space-y-4 rounded-2xl border border-fire-500/35 bg-night-950 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id={idTituloModal} className="text-base font-extrabold text-white">
                {modalDecisao.modo === 'resolver'
                  ? `Resolver denúncia #${modalDecisao.denuncia.idDenuncia}`
                  : `Descartar denúncia #${modalDecisao.denuncia.idDenuncia}`}
              </h2>
              <button
                type="button"
                onClick={fecharModal}
                disabled={processando}
                aria-label="Fechar"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-night-400 hover:bg-night-800 hover:text-white cursor-pointer"
              >
                <IconeFechar tamanho={16} />
              </button>
            </div>

            {modalDecisao.modo === 'resolver' && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-night-300">
                  Ação ao resolver
                </span>
                <div className="space-y-2">
                  <button
                    type="button"
                    aria-pressed={acaoResolucao === 'ApenasResolver'}
                    onClick={() => setAcaoResolucao('ApenasResolver')}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                      acaoResolucao === 'ApenasResolver'
                        ? 'border-fire-500 bg-fire-500/15'
                        : 'border-night-800 bg-night-900/70 hover:border-night-600'
                    )}
                  >
                    <span className="block text-xs font-bold text-white">
                      Apenas marcar como resolvida
                    </span>
                    <span className="block text-[11px] text-night-400">
                      Use se você já tomou uma providência no perfil ou conteúdo.
                    </span>
                  </button>

                  {alvoEhConteudo && (
                    <>
                      <button
                        type="button"
                        aria-pressed={acaoResolucao === 'RemoverConteudo'}
                        onClick={() => setAcaoResolucao('RemoverConteudo')}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                          acaoResolucao === 'RemoverConteudo'
                            ? 'border-red-500 bg-red-950/40'
                            : 'border-night-800 bg-night-900/70 hover:border-night-600'
                        )}
                      >
                        <span className="block text-xs font-bold text-red-200">
                          Remover{' '}
                          {modalDecisao.denuncia.tipoAlvo === 'Post'
                            ? 'review'
                            : 'comentário'}{' '}
                          e resolver
                        </span>
                        <span className="block text-[11px] text-night-400">
                          Remove o conteúdo pela moderação e notifica o autor.
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={acaoResolucao === 'MarcarSpoiler'}
                        onClick={() => setAcaoResolucao('MarcarSpoiler')}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                          acaoResolucao === 'MarcarSpoiler'
                            ? 'border-ember-400 bg-ember-500/15'
                            : 'border-night-800 bg-night-900/70 hover:border-night-600'
                        )}
                      >
                        <span className="block text-xs font-bold text-ember-200">
                          Marcar spoiler e resolver
                        </span>
                        <span className="block text-[11px] text-night-400">
                          Aplica censura de spoiler no conteúdo e encerra a denúncia.
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor={idObservacao}
                className="block text-xs font-semibold uppercase tracking-wider text-night-300"
              >
                Observação (opcional)
              </label>
              <textarea
                id={idObservacao}
                rows={3}
                maxLength={MAX_CARACTERES_OBSERVACAO_DENUNCIA}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                disabled={processando}
                placeholder={
                  modalDecisao.modo === 'resolver'
                    ? 'Registre uma nota para o histórico de moderação...'
                    : 'Explique por que a denúncia foi considerada improcedente...'
                }
                className="w-full rounded-xl border border-night-700 bg-night-900 px-3.5 py-2.5 text-sm text-white placeholder:text-night-500 focus:border-fire-500 focus:outline-none"
              />
            </div>

            {erroModal && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {erroModal}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Botao
                type="button"
                variante="contorno"
                onClick={fecharModal}
                disabled={processando}
              >
                Cancelar
              </Botao>
              <Botao
                type="submit"
                variante="primario"
                carregando={processando}
              >
                {modalDecisao.modo === 'resolver'
                  ? 'Confirmar resolução'
                  : 'Confirmar descarte'}
              </Botao>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
