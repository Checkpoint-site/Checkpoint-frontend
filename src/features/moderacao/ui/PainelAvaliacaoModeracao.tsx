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
  MAX_CARACTERES_MOTIVO_RECUSA,
  METADADOS_STATUS_MODERACAO,
  MIN_CARACTERES_MOTIVO_RECUSA,
  solicitacaoEstaAberta,
  type SolicitacaoModeradorResponseDto,
  type StatusSolicitacaoModerador,
  type TipoPerfilUsuario,
} from '../model/tipos';

export interface PainelAvaliacaoModeracaoProps {
  perfilUsuario: Extract<TipoPerfilUsuario, 'Moderador' | 'Admin'>;
  idUsuarioAtual: number | null;
}

type FiltroListaModeracao = 'abertas' | StatusSolicitacaoModerador;

const OPCOES_FILTRO: ReadonlyArray<{
  valor: FiltroListaModeracao;
  rotulo: string;
}> = [
  { valor: 'abertas', rotulo: 'Abertas' },
  { valor: 'Pendente', rotulo: 'Pendentes' },
  { valor: 'AguardandoSegundaAprovacao', rotulo: '2ª Aprovação' },
  { valor: 'Aprovada', rotulo: 'Aprovadas' },
  { valor: 'Recusada', rotulo: 'Recusadas' },
  { valor: 'Cancelada', rotulo: 'Canceladas' },
];

export const PainelAvaliacaoModeracao: React.FC<PainelAvaliacaoModeracaoProps> = ({
  perfilUsuario,
  idUsuarioAtual,
}) => {
  const [filtro, setFiltro] = useState<FiltroListaModeracao>('abertas');
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoModeradorResponseDto[]>(
    []
  );
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);

  const [idProcessando, setIdProcessando] = useState<number | null>(null);
  const [idRecusando, setIdRecusando] = useState<number | null>(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [mensagemAcao, setMensagemAcao] = useState<string | null>(null);

  const ehAdmin = perfilUsuario === 'Admin';

  const carregarSolicitacoes = useCallback(
    async (filtroAtual: FiltroListaModeracao) => {
      setCarregando(true);
      setErroLista(null);

      try {
        const statusParam = filtroAtual === 'abertas' ? undefined : filtroAtual;
        const dados = await moderacaoApi.listarSolicitacoes(statusParam);
        setSolicitacoes(dados);
      } catch (erro) {
        const mensagem =
          erro instanceof ErroApi
            ? erro.message
            : 'Não foi possível carregar a fila de solicitações.';
        setErroLista(mensagem);
      } finally {
        setCarregando(false);
      }
    },
    []
  );

  useEffect(() => {
    void carregarSolicitacoes(filtro);
  }, [filtro, carregarSolicitacoes]);

  const atualizarItemNaLista = (atualizada: SolicitacaoModeradorResponseDto) => {
    setSolicitacoes((anteriores) => {
      const pertenceAoFiltro =
        filtro === 'abertas'
          ? solicitacaoEstaAberta(atualizada.status)
          : atualizada.status === filtro;

      if (!pertenceAoFiltro) {
        return anteriores.filter((item) => item.id !== atualizada.id);
      }

      return anteriores.map((item) =>
        item.id === atualizada.id ? atualizada : item
      );
    });
  };

  const lidarComAprovacao = async (solicitacao: SolicitacaoModeradorResponseDto) => {
    setIdProcessando(solicitacao.id);
    setErroAcao(null);
    setMensagemAcao(null);

    try {
      const atualizada = await moderacaoApi.aprovarSolicitacao(solicitacao.id);
      atualizarItemNaLista(atualizada);
      setIdRecusando(null);
      setMotivoRecusa('');
      setMensagemAcao(
        atualizada.status === 'Aprovada'
          ? `Solicitação de ${atualizada.nomeSolicitante} aprovada! O jogador agora é moderador.`
          : `1ª aprovação registrada para ${atualizada.nomeSolicitante}. Aguardando outro moderador.`
      );
    } catch (erro) {
      const mensagem =
        erro instanceof ErroApi
          ? erro.message
          : 'Não foi possível aprovar a solicitação.';
      setErroAcao(mensagem);
    } finally {
      setIdProcessando(null);
    }
  };

  const lidarComRecusa = async (
    evento: React.FormEvent,
    solicitacao: SolicitacaoModeradorResponseDto
  ) => {
    evento.preventDefault();
    setErroAcao(null);
    setMensagemAcao(null);

    const textoLimpo = motivoRecusa.trim();
    if (textoLimpo.length < MIN_CARACTERES_MOTIVO_RECUSA) {
      setErroAcao(
        `Informe um motivo de recusa com pelo menos ${MIN_CARACTERES_MOTIVO_RECUSA} caracteres.`
      );
      return;
    }

    if (textoLimpo.length > MAX_CARACTERES_MOTIVO_RECUSA) {
      setErroAcao(
        `O motivo da recusa deve ter no máximo ${MAX_CARACTERES_MOTIVO_RECUSA} caracteres.`
      );
      return;
    }

    setIdProcessando(solicitacao.id);
    try {
      const atualizada = await moderacaoApi.recusarSolicitacao(solicitacao.id, {
        motivo: textoLimpo,
      });
      atualizarItemNaLista(atualizada);
      setIdRecusando(null);
      setMotivoRecusa('');
      setMensagemAcao(`Solicitação de ${atualizada.nomeSolicitante} recusada.`);
    } catch (erro) {
      const mensagem =
        erro instanceof ErroApi
          ? erro.message
          : 'Não foi possível recusar a solicitação.';
      setErroAcao(mensagem);
    } finally {
      setIdProcessando(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner do cargo atual */}
      <div className="rounded-2xl border border-fire-500/35 bg-fire-500/10 p-5 flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ember-400/40 bg-night-950/70 text-ember-400">
          <IconeEscudo tamanho={20} />
        </span>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-white">
            Você já possui perfil de {ehAdmin ? 'Administrador' : 'Moderador'}
          </h3>
          <p className="text-xs leading-relaxed text-night-200">
            {ehAdmin
              ? 'Como administrador, sua aprovação promove o jogador diretamente para moderador em uma única etapa.'
              : 'Avalie os pedidos abertos da comunidade abaixo. Cada aprovação conta como uma etapa — são necessárias 2 aprovações de moderadores distintos.'}
          </p>
        </div>
      </div>

      {/* Filtros por status */}
      <div
        role="tablist"
        aria-label="Filtrar solicitações de moderação por status"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-night-800 bg-night-950/70 p-1.5"
      >
        {OPCOES_FILTRO.map((opcao) => {
          const ativo = filtro === opcao.valor;
          return (
            <button
              key={opcao.valor}
              type="button"
              role="tab"
              aria-selected={ativo}
              onClick={() => {
                setFiltro(opcao.valor);
                setIdRecusando(null);
                setMotivoRecusa('');
                setErroAcao(null);
              }}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                ativo
                  ? 'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow-md shadow-fire-500/20'
                  : 'text-night-300 hover:bg-night-800/80 hover:text-white'
              )}
            >
              {opcao.rotulo}
            </button>
          );
        })}
      </div>

      {mensagemAcao && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 animar-entrada-painel"
        >
          <IconeCheckCirculo tamanho={17} className="mt-0.5 shrink-0 text-emerald-400" />
          <p>{mensagemAcao}</p>
        </div>
      )}

      {erroAcao && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-xs text-red-200"
        >
          <IconeAlerta tamanho={17} className="mt-0.5 shrink-0 text-red-400" />
          <p>{erroAcao}</p>
        </div>
      )}

      {carregando && (
        <div
          aria-busy="true"
          aria-label="Carregando solicitações de moderação"
          className="space-y-3 animate-pulse"
        >
          {[1, 2].map((indice) => (
            <div
              key={indice}
              className="rounded-2xl border border-night-800 bg-night-950/60 p-5 space-y-2.5"
            >
              <div className="h-4 w-48 rounded bg-night-800" />
              <div className="h-3 w-full rounded bg-night-800/70" />
              <div className="h-3 w-2/3 rounded bg-night-800/60" />
            </div>
          ))}
        </div>
      )}

      {!carregando && erroLista && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-950/35 p-5 space-y-3"
        >
          <p className="text-xs text-red-200">{erroLista}</p>
          <Botao
            type="button"
            variante="contorno"
            tamanho="pequeno"
            onClick={() => void carregarSolicitacoes(filtro)}
          >
            Tentar novamente
          </Botao>
        </div>
      )}

      {!carregando && !erroLista && solicitacoes.length === 0 && (
        <div className="rounded-2xl border border-night-800 bg-night-950/60 px-6 py-10 text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-night-700 bg-night-900 text-ember-400/80">
            <IconeRelogio tamanho={20} />
          </div>
          <p className="text-sm font-bold text-white">
            Nenhuma solicitação encontrada neste filtro
          </p>
          <p className="text-xs text-night-400">
            Quando novos jogadores solicitarem acesso de moderador, eles aparecerão aqui.
          </p>
        </div>
      )}

      {!carregando && !erroLista && solicitacoes.length > 0 && (
        <ul aria-label="Lista de solicitações de moderação" className="space-y-4">
          {solicitacoes.map((item) => {
            const meta = METADADOS_STATUS_MODERACAO[item.status];
            const aberta = solicitacaoEstaAberta(item.status);
            const jaAprovouComoPrimeiro =
              !ehAdmin &&
              idUsuarioAtual !== null &&
              item.idPrimeiroAprovador === idUsuarioAtual;
            const ehPropriaSolicitacao =
              idUsuarioAtual !== null && item.idUsuarioSolicitante === idUsuarioAtual;
            const emRecusa = idRecusando === item.id;
            const processandoEste = idProcessando === item.id;

            return (
              <li
                key={item.id}
                className="rounded-2xl border border-night-700/80 bg-night-950/75 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-white">
                        {item.nomeSolicitante}
                      </h4>
                      <span className="text-[11px] text-night-400">#{item.id}</span>
                    </div>
                    <p className="text-xs text-ember-400/90">{item.emailSolicitante}</p>
                    <p className="text-[11px] text-night-400">
                      Solicitado em {formatarDataHoraModeracao(item.dataCriacao)}
                    </p>
                  </div>

                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                      meta.classeBadge
                    )}
                  >
                    {meta.rotulo}
                  </span>
                </div>

                <div className="rounded-xl border border-night-800 bg-night-900/70 p-3.5 text-xs leading-relaxed text-night-100 whitespace-pre-wrap">
                  {item.motivo}
                </div>

                {item.nomePrimeiroAprovador && (
                  <p className="text-[11px] text-emerald-300/90">
                    1ª aprovação: <strong>{item.nomePrimeiroAprovador}</strong> em{' '}
                    {formatarDataHoraModeracao(item.dataPrimeiraAprovacao)}
                  </p>
                )}

                {item.motivoRecusa && (
                  <p className="text-[11px] text-red-300">
                    <strong>Motivo da recusa:</strong> {item.motivoRecusa}
                  </p>
                )}

                {aberta && !ehPropriaSolicitacao && (
                  <div className="border-t border-night-800 pt-3.5 space-y-3">
                    {jaAprovouComoPrimeiro ? (
                      <p className="text-xs text-ember-300">
                        Você já registrou a 1ª aprovação. Aguardando outro moderador ou
                        administrador concluir.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Botao
                          type="button"
                          variante="primario"
                          tamanho="pequeno"
                          carregando={processandoEste && !emRecusa}
                          disabled={idProcessando !== null}
                          onClick={() => void lidarComAprovacao(item)}
                        >
                          {ehAdmin
                            ? 'Aprovar (Admin)'
                            : item.status === 'AguardandoSegundaAprovacao'
                              ? 'Dar 2ª aprovação'
                              : 'Aprovar'}
                        </Botao>

                        <Botao
                          type="button"
                          variante="contorno"
                          tamanho="pequeno"
                          disabled={idProcessando !== null}
                          onClick={() => {
                            setErroAcao(null);
                            if (emRecusa) {
                              setIdRecusando(null);
                              setMotivoRecusa('');
                            } else {
                              setIdRecusando(item.id);
                              setMotivoRecusa('');
                            }
                          }}
                        >
                          {emRecusa ? 'Fechar recusa' : 'Recusar'}
                        </Botao>
                      </div>
                    )}

                    {emRecusa && (
                      <form
                        onSubmit={(evento) => void lidarComRecusa(evento, item)}
                        noValidate
                        className="rounded-xl border border-red-500/30 bg-red-950/20 p-3.5 space-y-3"
                      >
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`motivo-recusa-${item.id}`}
                            className="block text-xs font-bold text-red-200"
                          >
                            Motivo da recusa (mínimo {MIN_CARACTERES_MOTIVO_RECUSA}{' '}
                            caracteres)
                          </label>
                          <textarea
                            id={`motivo-recusa-${item.id}`}
                            rows={3}
                            maxLength={MAX_CARACTERES_MOTIVO_RECUSA}
                            value={motivoRecusa}
                            onChange={(evento) => {
                              setMotivoRecusa(evento.target.value);
                              if (erroAcao) setErroAcao(null);
                            }}
                            placeholder="Explique de forma objetiva o motivo da recusa..."
                            className="w-full resize-y rounded-xl border border-red-500/40 bg-night-950/85 px-3 py-2 text-xs text-white placeholder:text-night-400 focus:border-red-400 focus:outline-none"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <Botao
                            type="button"
                            variante="fantasma"
                            tamanho="pequeno"
                            disabled={processandoEste}
                            onClick={() => {
                              setIdRecusando(null);
                              setMotivoRecusa('');
                            }}
                          >
                            Cancelar
                          </Botao>
                          <button
                            type="submit"
                            disabled={processandoEste}
                            className="inline-flex items-center justify-center rounded-lg border border-red-500/50 bg-red-950/80 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {processandoEste ? 'Recusando...' : 'Confirmar recusa'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
