import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ErroApi,
  notificacoesApi,
  type NotificacaoBackendDto,
  type PromocaoNotificacaoBackendDto,
  type TipoNotificacaoBackend,
} from '@shared/api';
import { rotaJogo } from '@shared/config';
import { cn } from '@shared/lib';
import {
  Botao,
  IconeAlerta,
  IconeChamaNota,
  IconeCheckCirculo,
  IconeEscudo,
  IconeLixeira,
  IconeSino,
} from '@shared/ui';

export interface BotaoNotificacoesProps {
  aoAbrir?: () => void;
}

type AbaNotificacoes = 'todas' | 'nao_lidas' | 'promocoes';

const INTERVALO_ATUALIZACAO_MS = 45_000;

function formatarPrecoCentavos(centavos?: number | null): string | null {
  if (centavos === null || centavos === undefined || centavos < 0) return null;
  if (centavos === 0) return 'Gratuito';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavos / 100);
}

function renderizarIconeNotificacao(tipo: TipoNotificacaoBackend): {
  icone: React.ReactNode;
  classeContainer: string;
} {
  switch (tipo) {
    case 'CurtidaPost':
    case 'CurtidaComentario':
      return {
        icone: <IconeChamaNota tamanho={16} />,
        classeContainer: 'border-fire-500/35 bg-fire-500/15 text-ember-400',
      };
    case 'SolicitacaoModeradorAprovada':
      return {
        icone: <IconeCheckCirculo tamanho={16} />,
        classeContainer: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400',
      };
    case 'SolicitacaoModeradorRecusada':
    case 'ModeradorRebaixado':
    case 'SpoilerAlteradoNoPost':
      return {
        icone: <IconeAlerta tamanho={16} />,
        classeContainer: 'border-red-500/35 bg-red-950/50 text-red-400',
      };
    case 'NovaSolicitacaoModerador':
    case 'SolicitacaoModeradorPrimeiraAprovacao':
      return {
        icone: <IconeEscudo tamanho={16} />,
        classeContainer: 'border-ember-400/35 bg-fire-500/15 text-ember-300',
      };
    default:
      return {
        icone: <IconeSino tamanho={15} />,
        classeContainer: 'border-night-700 bg-night-800/90 text-ember-400',
      };
  }
}

export const BotaoNotificacoes: React.FC<BotaoNotificacoesProps> = ({
  aoAbrir,
}) => {
  const navegar = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<AbaNotificacoes>('todas');

  const [totalNaoLidas, setTotalNaoLidas] = useState(0);
  const [itens, setItens] = useState<NotificacaoBackendDto[]>([]);
  const [promocoes, setPromocoes] = useState<PromocaoNotificacaoBackendDto[]>([]);
  const [carregadoUmaVez, setCarregadoUmaVez] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [marcandoTodas, setMarcandoTodas] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const atualizarContador = useCallback(async () => {
    try {
      const resposta = await notificacoesApi.contarNaoLidas();
      if (resposta && typeof resposta.totalNaoLidas === 'number') {
        setTotalNaoLidas(resposta.totalNaoLidas);
      }
    } catch {
      // Mantém estado silencioso caso a API esteja temporariamente indisponível
    }
  }, []);

  const carregarNotificacoes = useCallback(async () => {
    setCarregando(true);
    setErro(null);

    try {
      const resumo = await notificacoesApi.listar({
        limite: 30,
        incluirPromocoes: true,
      });

      setItens(Array.isArray(resumo?.itens) ? resumo.itens : []);
      setPromocoes(Array.isArray(resumo?.promocoes) ? resumo.promocoes : []);
      setTotalNaoLidas(
        typeof resumo?.totalNaoLidas === 'number' ? resumo.totalNaoLidas : 0
      );
      setCarregadoUmaVez(true);
    } catch (e) {
      if (e instanceof ErroApi) {
        setErro(e.message);
      } else {
        setErro('Não foi possível carregar as notificações no momento.');
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void atualizarContador();
    const intervalo = window.setInterval(() => {
      void atualizarContador();
    }, INTERVALO_ATUALIZACAO_MS);

    return () => window.clearInterval(intervalo);
  }, [atualizarContador]);

  useEffect(() => {
    if (!aberto) return;

    void carregarNotificacoes();

    const lidarCliqueFora = (evento: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(evento.target as Node)
      ) {
        setAberto(false);
      }
    };

    const lidarEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setAberto(false);
      }
    };

    document.addEventListener('mousedown', lidarCliqueFora);
    document.addEventListener('keydown', lidarEscape);
    return () => {
      document.removeEventListener('mousedown', lidarCliqueFora);
      document.removeEventListener('keydown', lidarEscape);
    };
  }, [aberto, carregarNotificacoes]);

  const alternarPainel = () => {
    setAberto((anterior) => {
      const novoEstado = !anterior;
      if (novoEstado) {
        aoAbrir?.();
      }
      return novoEstado;
    });
  };

  const lidarCliqueNotificacao = async (notificacao: NotificacaoBackendDto) => {
    if (!notificacao.lida) {
      setItens((anteriores) =>
        anteriores.map((item) =>
          item.idNotificacao === notificacao.idNotificacao
            ? { ...item, lida: true }
            : item
        )
      );
      setTotalNaoLidas((anterior) => Math.max(0, anterior - 1));

      try {
        await notificacoesApi.marcarComoLida(notificacao.idNotificacao);
      } catch {
        // Mantém navegação fluída mesmo se o PATCH falhar
      }
    }

    if (notificacao.linkDestino) {
      setAberto(false);
      navegar(notificacao.linkDestino);
    }
  };

  const lidarMarcarTodas = async () => {
    if (totalNaoLidas === 0 || marcandoTodas) return;

    setMarcandoTodas(true);
    try {
      await notificacoesApi.marcarTodasComoLidas();
      setItens((anteriores) => anteriores.map((item) => ({ ...item, lida: true })));
      setTotalNaoLidas(0);
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.message
          : 'Não foi possível marcar todas como lidas.'
      );
    } finally {
      setMarcandoTodas(false);
    }
  };

  const lidarExcluirNotificacao = async (
    evento: React.MouseEvent,
    notificacao: NotificacaoBackendDto
  ) => {
    evento.stopPropagation();

    try {
      await notificacoesApi.excluir(notificacao.idNotificacao);
      setItens((anteriores) =>
        anteriores.filter((item) => item.idNotificacao !== notificacao.idNotificacao)
      );
      if (!notificacao.lida) {
        setTotalNaoLidas((anterior) => Math.max(0, anterior - 1));
      }
    } catch (e) {
      setErro(
        e instanceof ErroApi
          ? e.message
          : 'Não foi possível remover a notificação.'
      );
    }
  };

  const itensFiltrados =
    abaAtiva === 'nao_lidas' ? itens.filter((item) => !item.lida) : itens;
  const textoBadge = totalNaoLidas > 9 ? '9+' : String(totalNaoLidas);

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={alternarPainel}
        aria-label={
          totalNaoLidas > 0
            ? `Notificações (${totalNaoLidas} não lidas)`
            : 'Notificações'
        }
        aria-expanded={aberto}
        aria-haspopup="dialog"
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer animar-sino-hover',
          aberto
            ? 'border-fire-500/60 bg-night-800 text-ember-400 shadow-[0_0_16px_rgba(255,107,43,0.28)] animar-sino-ativo'
            : 'border-night-700/80 bg-night-900/70 text-night-300 hover:border-fire-500/50 hover:bg-night-800/90 hover:text-ember-400 hover:shadow-[0_0_14px_rgba(255,107,43,0.22)]'
        )}
      >
        <IconeSino tamanho={19} />
        {totalNaoLidas > 0 && (
          <span
            data-testid="badge-notificacoes"
            className="absolute -top-1.5 -right-1.5 flex min-w-5 h-5 items-center justify-center rounded-full bg-linear-to-r from-fire-600 to-ember-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-night-950 shadow-[0_0_10px_rgba(255,107,43,0.65)]"
          >
            {textoBadge}
          </span>
        )}
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label="Painel de notificações"
          className="fixed sm:absolute right-3 sm:right-0 top-17 sm:top-12 z-50 w-[calc(100vw-1.5rem)] max-w-96 rounded-2xl border border-night-700/90 bg-night-900/98 p-4 shadow-2xl shadow-black/70 backdrop-blur-xl animar-entrada-painel space-y-3"
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-2 border-b border-night-800 pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Notificações</h3>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  totalNaoLidas > 0
                    ? 'border-fire-500/40 bg-fire-500/15 text-ember-300'
                    : 'border-ember-400/25 bg-fire-500/10 text-ember-400'
                )}
              >
                {totalNaoLidas > 0
                  ? `${totalNaoLidas} ${totalNaoLidas === 1 ? 'nova' : 'novas'}`
                  : 'Em dia'}
              </span>
            </div>

            {totalNaoLidas > 0 && (
              <button
                type="button"
                disabled={marcandoTodas}
                onClick={() => void lidarMarcarTodas()}
                className="text-[11px] font-semibold text-ember-400 hover:text-ember-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {marcandoTodas ? 'Marcando...' : 'Marcar todas'}
              </button>
            )}
          </div>

          {/* Abas de filtro */}
          <div
            role="tablist"
            aria-label="Filtrar notificações"
            className="grid grid-cols-3 gap-1 rounded-xl border border-night-800 bg-night-950/80 p-1"
          >
            {(
              [
                { id: 'todas', rotulo: 'Todas' },
                {
                  id: 'nao_lidas',
                  rotulo:
                    totalNaoLidas > 0 ? `Não lidas (${totalNaoLidas})` : 'Não lidas',
                },
                {
                  id: 'promocoes',
                  rotulo:
                    promocoes.length > 0
                      ? `Promoções (${promocoes.length})`
                      : 'Promoções',
                },
              ] as const
            ).map((aba) => {
              const ativa = abaAtiva === aba.id;
              return (
                <button
                  key={aba.id}
                  type="button"
                  role="tab"
                  aria-selected={ativa}
                  onClick={() => setAbaAtiva(aba.id)}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all cursor-pointer truncate',
                    ativa
                      ? 'bg-linear-to-r from-fire-600 to-ember-500 text-white shadow-sm shadow-fire-500/25'
                      : 'text-night-300 hover:bg-night-800/80 hover:text-white'
                  )}
                >
                  {aba.rotulo}
                </button>
              );
            })}
          </div>

          {/* Carregando inicial */}
          {carregando && !carregadoUmaVez && (
            <div aria-busy="true" className="space-y-2.5 py-2 animate-pulse">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-night-800 bg-night-950/60 p-3 space-y-2"
                >
                  <div className="h-3 w-2/3 rounded bg-night-800" />
                  <div className="h-2.5 w-full rounded bg-night-800/70" />
                </div>
              ))}
            </div>
          )}

          {/* Erro */}
          {!carregando && erro && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-950/35 p-3.5 text-center space-y-2.5"
            >
              <p className="text-xs text-red-200">{erro}</p>
              <Botao
                type="button"
                variante="contorno"
                tamanho="pequeno"
                onClick={() => void carregarNotificacoes()}
              >
                Tentar novamente
              </Botao>
            </div>
          )}

          {/* Lista de Notificações Sociais (Todas / Não lidas) */}
          {!erro && (!carregando || carregadoUmaVez) && abaAtiva !== 'promocoes' && (
            <>
              {itensFiltrados.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-7 text-center space-y-2.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-night-700/80 bg-night-800/80 text-ember-400/80">
                    <IconeSino tamanho={22} />
                  </div>
                  <p className="text-xs font-medium text-night-200">
                    Nenhuma notificação nova
                  </p>
                  <p className="text-xs leading-relaxed text-night-400 max-w-64">
                    Tudo tranquilo ao redor da fogueira. Novas atividades e alertas
                    aparecerão aqui.
                  </p>
                </div>
              ) : (
                <ul
                  aria-label="Lista de notificações"
                  className="max-h-80 overflow-y-auto space-y-2 pr-0.5"
                >
                  {itensFiltrados.map((item) => {
                    const visual = renderizarIconeNotificacao(item.tipo);
                    return (
                      <li key={item.idNotificacao}>
                        <div
                          className={cn(
                            'group relative flex items-start gap-2.5 rounded-xl border p-3 transition-all',
                            item.lida
                              ? 'border-night-800/90 bg-night-950/55 hover:border-night-700 hover:bg-night-800/60'
                              : 'border-fire-500/30 bg-fire-500/8 hover:border-fire-500/50 hover:bg-fire-500/12'
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => void lidarCliqueNotificacao(item)}
                            className="flex flex-1 items-start gap-2.5 text-left min-w-0 cursor-pointer"
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                                visual.classeContainer
                              )}
                            >
                              {visual.icone}
                            </span>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                {!item.lida && (
                                  <span
                                    aria-label="Não lida"
                                    className="h-2 w-2 shrink-0 rounded-full bg-fire-500 shadow-[0_0_8px_#ff6b2b]"
                                  />
                                )}
                                <p className="text-xs font-bold text-white truncate">
                                  {item.titulo}
                                </p>
                              </div>
                              <p className="text-[11px] leading-relaxed text-night-300 line-clamp-2">
                                {item.mensagem}
                              </p>
                              <p className="pt-0.5 text-[10px] font-medium text-night-400">
                                {item.tempoAtras}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            aria-label={`Excluir notificação ${item.titulo}`}
                            onClick={(evento) =>
                              void lidarExcluirNotificacao(evento, item)
                            }
                            className="shrink-0 rounded-lg p-1 text-night-400 hover:bg-red-950/60 hover:text-red-300 transition-colors cursor-pointer"
                          >
                            <IconeLixeira tamanho={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {/* Aba Promoções da estante Pretende Jogar */}
          {!erro && (!carregando || carregadoUmaVez) && abaAtiva === 'promocoes' && (
            <>
              {promocoes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-7 text-center space-y-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-night-700/80 bg-night-800/80 text-ember-400/80">
                    <IconeChamaNota tamanho={20} />
                  </div>
                  <p className="text-xs font-medium text-night-200">
                    Sem promoções ativas no momento
                  </p>
                  <p className="text-[11px] leading-relaxed text-night-400 max-w-64">
                    Adicione jogos à estante Pretende Jogar para receber alertas quando
                    entrarem em desconto na Steam.
                  </p>
                </div>
              ) : (
                <ul
                  aria-label="Jogos em promoção na estante Pretende Jogar"
                  className="max-h-80 overflow-y-auto space-y-2 pr-0.5"
                >
                  {promocoes.map((promo) => {
                    const precoOriginal = formatarPrecoCentavos(
                      promo.precoOriginalCentavos
                    );
                    const precoFinal = formatarPrecoCentavos(
                      promo.precoFinalCentavos
                    );
                    return (
                      <li key={promo.steamAppId}>
                        <button
                          type="button"
                          onClick={() => {
                            setAberto(false);
                            navegar(rotaJogo(String(promo.steamAppId)));
                          }}
                          className="flex w-full items-center gap-3 rounded-xl border border-emerald-500/25 bg-night-950/75 p-2.5 text-left hover:border-emerald-400/50 hover:bg-night-800/80 transition-all cursor-pointer"
                        >
                          {promo.imagem && (
                            <img
                              src={promo.imagem}
                              alt=""
                              className="h-11 w-18 shrink-0 rounded-lg object-cover border border-white/10"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-xs font-bold text-white truncate">
                              {promo.nome}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                                -{promo.percentualDesconto}%
                              </span>
                              {precoOriginal && (
                                <span className="text-[10px] text-night-400 line-through">
                                  {precoOriginal}
                                </span>
                              )}
                              {precoFinal && (
                                <span className="text-xs font-bold text-ember-300">
                                  {precoFinal}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
