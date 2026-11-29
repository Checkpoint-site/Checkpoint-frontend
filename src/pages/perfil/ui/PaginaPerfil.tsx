import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  COMENTARIOS_INICIAIS_MOCK,
  CapaVerticalJogo,
  EVENTO_CATALOGO_ATUALIZADO,
  buscarJogoNoCatalogo,
  obterIdCanonicoJogo,
  obterPaletaJogo,
  registrarJogoNoCache,
  sincronizarBibliotecaComBackend,
  useBibliotecaFogueira,
  type JogoResumo as JogoCatalogo,
  type ReviewComunidade,
} from '@entities/index';
import {
  AtividadeRecente,
  CabecalhoPerfil,
  HistogramaNotas,
  JogosFavoritosGrid,
  ModalConexoesPerfil,
  ModalEditarPerfil,
  ModalSelecionarFavorito,
  atualizarMeuPerfilCompletoAsync,
  formatarDataCurtaAtividade,
  obterPerfilCompletoAsync,
  type AbaConexoesPerfil,
  type DadosEdicaoPerfilSubmetidos,
  type JogoResumoPerfil,
  type PerfilUsuario,
} from '@features/perfil';
import { ROTAS, rotaAvaliarJogo, rotaJogo } from '@shared/config';
import { IconeChamaNota } from '@shared/ui';
import { CardJogo, CardReviewComunidade } from '@widgets/index';

type AbaPerfil =
  | 'perfil'
  | 'atividade'
  | 'jogos'
  | 'diario'
  | 'avaliacoes'
  | 'pretendeJogar'
  | 'listas';

function garantirJogoNoCatalogo(item: JogoResumoPerfil): JogoCatalogo {
  const idCanonico = item.id || obterIdCanonicoJogo(item.steamAppId);
  const existente = buscarJogoNoCatalogo(idCanonico);
  if (existente) return existente;

  const paleta = obterPaletaJogo(item.steamAppId);
  const novo: JogoCatalogo = {
    id: idCanonico,
    steamAppId: item.steamAppId,
    titulo: item.nome,
    ano: item.anoLancamento ?? new Date().getFullYear(),
    notaMedia: 0,
    totalAvaliacoes: 0,
    generos: item.generoPrincipal ? [item.generoPrincipal] : ['Jogo'],
    generosSlugs: ['acao'],
    desenvolvedora: 'Steam',
    plataformaPrincipal: 'Steam',
    sinopseCurta: `Explore ${item.nome} na Fogueira.`,
    capaUrl: item.imagemCapaUrl || undefined,
    bannerUrl: item.imagemCapaUrl || undefined,
    corPrimaria: paleta.corPrimaria,
    corSecundaria: paleta.corSecundaria,
    corAcento: paleta.corAcento,
    emblema: paleta.emblema,
  };

  return registrarJogoNoCache(novo);
}

export const PaginaPerfil: React.FC = () => {
  const navegar = useNavigate();
  const [perfilBase, setPerfilBase] = useState<PerfilUsuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<AbaPerfil>('perfil');
  const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
  const [modalFavoritoAberto, setModalFavoritoAberto] = useState(false);
  const [avisoFavoritos, setAvisoFavoritos] = useState<string | null>(null);
  const [abaConexoesAberta, setAbaConexoesAberta] =
    useState<AbaConexoesPerfil | null>(null);
  const [versaoCatalogo, setVersaoCatalogo] = useState(0);

  const {
    registros,
    reviewsUsuario,
    reviewsCurtidas,
    comentariosUsuario,
    reviewsExcluidas,
    alternarJogado,
    alternarQueroJogar,
    definirFavorito,
    alternarCurtidaReview,
    excluirReview,
  } = useBibliotecaFogueira();

  useEffect(() => {
    let montado = true;
    void sincronizarBibliotecaComBackend();

    obterPerfilCompletoAsync()
      .then((dados) => {
        if (montado) {
          setPerfilBase(dados);
          setCarregando(false);
        }
      })
      .catch(() => {
        if (montado) setCarregando(false);
      });

    const aoAtualizarCatalogo = () => setVersaoCatalogo((v) => v + 1);
    window.addEventListener(EVENTO_CATALOGO_ATUALIZADO, aoAtualizarCatalogo);

    return () => {
      montado = false;
      window.removeEventListener(EVENTO_CATALOGO_ATUALIZADO, aoAtualizarCatalogo);
    };
  }, []);

  const dadosConsolidados = useMemo(() => {
    const mapaItens = new Map<string, JogoResumoPerfil>();

    const absorverListaInicial = (lista: JogoResumoPerfil[]) => {
      for (const item of lista) {
        const id = item.id || obterIdCanonicoJogo(item.steamAppId);
        const anterior = mapaItens.get(id);
        mapaItens.set(id, {
          ...anterior,
          ...item,
          id,
        });
      }
    };

    if (perfilBase) {
      absorverListaInicial(perfilBase.favoritos);
      absorverListaInicial(perfilBase.pretendeJogar);
      absorverListaInicial(perfilBase.atividadeRecente);
    }

    for (const [jogoId, reg] of Object.entries(registros)) {
      const doCatalogo = buscarJogoNoCatalogo(jogoId);
      const anterior = mapaItens.get(jogoId);
      const steamAppId =
        reg.steamAppId ?? doCatalogo?.steamAppId ?? anterior?.steamAppId ?? 0;
      const nome = doCatalogo?.titulo ?? anterior?.nome;
      if (!nome && !steamAppId) continue;

      mapaItens.set(jogoId, {
        ...anterior,
        id: jogoId,
        steamAppId,
        nome: nome || `Jogo #${steamAppId}`,
        imagemCapaUrl: doCatalogo?.capaUrl ?? anterior?.imagemCapaUrl ?? '',
        generoPrincipal: doCatalogo?.generos?.[0] ?? anterior?.generoPrincipal,
        anoLancamento: doCatalogo?.ano ?? anterior?.anoLancamento,
        avaliacaoUsuario:
          typeof reg.nota === 'number' && reg.nota > 0
            ? reg.nota
            : anterior?.avaliacaoUsuario,
        statusUsuario: reg.status ?? anterior?.statusUsuario,
        jogado:
          typeof reg.jogado === 'boolean' ? reg.jogado : anterior?.jogado,
        favorito:
          typeof reg.favorito === 'boolean' ? reg.favorito : anterior?.favorito,
        queroJogar:
          typeof reg.queroJogar === 'boolean'
            ? reg.queroJogar
            : anterior?.queroJogar,
        dataRegistro:
          formatarDataCurtaAtividade(reg.atualizadoEm) || anterior?.dataRegistro,
        atualizadoEmIso: reg.atualizadoEm || anterior?.atualizadoEmIso,
      });
    }

    const todosItens = Array.from(mapaItens.values());

    const favoritos = todosItens.filter((j) => j.favorito);
    const pretendeJogar = todosItens.filter((j) => j.queroJogar);
    const jogados = todosItens.filter(
      (j) =>
        j.jogado ||
        j.statusUsuario === 'zerado' ||
        j.statusUsuario === 'jogando' ||
        (typeof j.avaliacaoUsuario === 'number' && j.avaliacaoUsuario > 0)
    );

    const entradasDiario = [...todosItens]
      .filter(
        (j) =>
          j.jogado ||
          j.statusUsuario === 'zerado' ||
          j.statusUsuario === 'jogando' ||
          j.statusUsuario === 'abandonado' ||
          (typeof j.avaliacaoUsuario === 'number' && j.avaliacaoUsuario > 0)
      )
      .sort((a, b) =>
        (b.atualizadoEmIso || '').localeCompare(a.atualizadoEmIso || '')
      );

    const distribuicaoNotas: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    let somaNotas = 0;
    let totalAvaliacoes = 0;
    const anoAtual = new Date().getFullYear();
    let jogosFinalizadosAno = 0;

    for (const item of todosItens) {
      if (typeof item.avaliacaoUsuario === 'number' && item.avaliacaoUsuario > 0) {
        totalAvaliacoes += 1;
        somaNotas += item.avaliacaoUsuario;
        const faixa = Math.min(5, Math.max(1, Math.round(item.avaliacaoUsuario)));
        distribuicaoNotas[faixa] = (distribuicaoNotas[faixa] || 0) + 1;
      }

      const anoItem = item.atualizadoEmIso
        ? new Date(item.atualizadoEmIso).getFullYear()
        : NaN;
      if (
        (item.jogado || item.statusUsuario === 'zerado') &&
        anoItem === anoAtual
      ) {
        jogosFinalizadosAno += 1;
      }
    }

    const mediaFogueirasUsuario =
      totalAvaliacoes > 0
        ? Number((somaNotas / totalAvaliacoes).toFixed(1))
        : perfilBase?.mediaFogueirasUsuario ?? 0;

    const atividades = [...todosItens]
      .filter(
        (j) =>
          j.jogado ||
          j.favorito ||
          j.queroJogar ||
          Boolean(j.statusUsuario) ||
          (typeof j.avaliacaoUsuario === 'number' && j.avaliacaoUsuario > 0)
      )
      .sort((a, b) =>
        (b.atualizadoEmIso || '').localeCompare(a.atualizadoEmIso || '')
      );

    return {
      favoritos,
      pretendeJogar,
      jogados,
      entradasDiario,
      atividades,
      distribuicaoNotas,
      totalAvaliacoes,
      jogosFinalizadosAno,
      mediaFogueirasUsuario,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfilBase, registros, versaoCatalogo]);

  const reviewsAtivas = useMemo(
    () => reviewsUsuario.filter((r) => !reviewsExcluidas[r.id]),
    [reviewsUsuario, reviewsExcluidas]
  );

  const contarComentarios = (review: ReviewComunidade) => {
    const base =
      typeof review.totalComentarios === 'number'
        ? review.totalComentarios
        : COMENTARIOS_INICIAIS_MOCK.filter((c) => c.reviewId === review.id)
            .length;
    const locaisExtras = comentariosUsuario.filter(
      (c) => c.reviewId === review.id && !c.idComentarioBackend
    ).length;
    return base + locaisExtras;
  };

  const abrirPaginaAvaliacao = (jogo: JogoCatalogo) => {
    navegar(rotaAvaliarJogo(jogo.id));
  };

  const lidarComAtualizarPerfil = (novosDados: DadosEdicaoPerfilSubmetidos) => {
    if (!perfilBase) return;
    const nomeEfetivo = novosDados.nome ?? perfilBase.nome;
    const fotoOtimista =
      novosDados.fotoPerfil !== undefined
        ? novosDados.fotoPerfil
        : (perfilBase.fotoPerfil ?? null);
    const bioEfetiva =
      novosDados.biografiaGamer !== undefined
        ? novosDados.biografiaGamer
        : (perfilBase.biografiaGamer ?? '');

    setPerfilBase({
      ...perfilBase,
      nome: nomeEfetivo,
      fotoPerfil: fotoOtimista,
      biografiaGamer: bioEfetiva,
    });

    void atualizarMeuPerfilCompletoAsync({
      nome: nomeEfetivo,
      fotoPerfil: fotoOtimista,
      biografiaGamer: bioEfetiva,
      arquivoFoto: novosDados.arquivoFoto,
      removerFoto: novosDados.removerFoto,
    }).then((persistido) => {
      setPerfilBase((atual) =>
        atual
          ? {
              ...atual,
              nome: persistido.nome,
              fotoPerfil: persistido.fotoPerfil,
              biografiaGamer: persistido.biografiaGamer,
            }
          : atual
      );
    });
  };

  const lidarComAdicionarFavorito = async (jogo: JogoCatalogo) => {
    registrarJogoNoCache(jogo);
    const resultado = await definirFavorito(jogo.id, true);
    setAvisoFavoritos(resultado.sucesso ? null : resultado.motivo);
  };

  const lidarComRemoverFavorito = (jogo: JogoResumoPerfil) => {
    const id = jogo.id || obterIdCanonicoJogo(jogo.steamAppId);
    garantirJogoNoCatalogo(jogo);
    setAvisoFavoritos(null);
    // Remove mesmo quando o favorito veio apenas de /estantes/me, sem chave local
    void definirFavorito(id, false);
    setPerfilBase((atual) =>
      atual
        ? {
            ...atual,
            favoritos: atual.favoritos.filter(
              (f) => f.steamAppId !== jogo.steamAppId
            ),
          }
        : atual
    );
  };

  if (carregando) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="h-10 w-10 border-4 border-fire-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-semibold text-night-300">
          Carregando perfil do jogador...
        </span>
      </div>
    );
  }

  if (!perfilBase) {
    return (
      <div className="w-full text-center py-20">
        <p className="text-night-400">
          Não foi possível carregar os dados do perfil.
        </p>
      </div>
    );
  }

  const perfilExibido: PerfilUsuario = {
    ...perfilBase,
    totalJogos: dadosConsolidados.jogados.length,
    jogosFinalizadosAno: dadosConsolidados.jogosFinalizadosAno,
    totalAvaliacoes: dadosConsolidados.totalAvaliacoes,
    totalReviews: reviewsAtivas.length,
    totalPretendeJogar: dadosConsolidados.pretendeJogar.length,
    mediaFogueirasUsuario: dadosConsolidados.mediaFogueirasUsuario,
    favoritos: dadosConsolidados.favoritos,
    pretendeJogar: dadosConsolidados.pretendeJogar,
    atividadeRecente: dadosConsolidados.atividades,
    distribuicaoNotas: dadosConsolidados.distribuicaoNotas,
  };

  const idsFavoritosAtuais = new Set(
    perfilExibido.favoritos.map(
      (f) => f.id || obterIdCanonicoJogo(f.steamAppId)
    )
  );

  const abasNavegacao: { id: AbaPerfil; label: string; contador?: number }[] = [
    { id: 'perfil', label: 'Perfil' },
    {
      id: 'atividade',
      label: 'Atividade',
      contador: perfilExibido.atividadeRecente.length,
    },
    { id: 'jogos', label: 'Jogos', contador: perfilExibido.totalJogos },
    {
      id: 'diario',
      label: 'Diário',
      contador: dadosConsolidados.entradasDiario.length,
    },
    {
      id: 'avaliacoes',
      label: 'Avaliações',
      contador: reviewsAtivas.length,
    },
    {
      id: 'pretendeJogar',
      label: 'Pretende Jogar',
      contador: perfilExibido.totalPretendeJogar,
    },
    { id: 'listas', label: 'Estantes' },
  ];

  const renderizarGradeCards = (
    itens: JogoResumoPerfil[],
    mensagemVazia: string
  ) => {
    if (itens.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-night-700 bg-night-950/40 p-10 text-center space-y-2.5">
          <p className="text-sm font-semibold text-night-200">{mensagemVazia}</p>
          <Link
            to={ROTAS.INICIO}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ember-400 hover:text-ember-300"
          >
            <span>Descobrir jogos na Fogueira</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-4 sm:gap-5">
        {itens.map((item) => {
          const jogo = garantirJogoNoCatalogo(item);
          const reg = registros[jogo.id];
          return (
            <CardJogo
              key={jogo.id}
              jogo={jogo}
              jogado={Boolean(reg?.jogado ?? item.jogado)}
              queroJogar={Boolean(reg?.queroJogar ?? item.queroJogar)}
              favorito={Boolean(reg?.favorito ?? item.favorito)}
              notaUsuario={reg?.nota ?? item.avaliacaoUsuario}
              aoAlternarJogado={alternarJogado}
              aoAlternarQueroJogar={alternarQueroJogar}
              aoAbrirAvaliacao={abrirPaginaAvaliacao}
            />
          );
        })}
      </div>
    );
  };

  const anoAtual = new Date().getFullYear();
  const ultimaReview = reviewsAtivas[0] ?? null;

  return (
    <div className="w-full max-w-6xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-8">
      {/* 1. Cabeçalho Principal do Gamer */}
      <CabecalhoPerfil
        perfil={perfilExibido}
        aoAbrirEdicao={() => setModalEdicaoAberto(true)}
        aoAbrirConexoes={(aba) => setAbaConexoesAberta(aba)}
        aoSelecionarSecao={(secao) => setAbaAtiva(secao)}
      />

      {/* 2. Sub-navegação interna */}
      <nav
        aria-label="Seções do perfil"
        className="flex items-center gap-1 sm:gap-2 border-b border-night-800 pb-px overflow-x-auto text-xs sm:text-sm font-bold tracking-wide"
      >
        {abasNavegacao.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              onClick={() => setAbaAtiva(aba.id)}
              type="button"
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                ativa
                  ? 'border-fire-500 text-white font-extrabold'
                  : 'border-transparent text-night-400 hover:text-night-200 hover:border-night-700'
              }`}
            >
              <span>{aba.label}</span>
              {typeof aba.contador === 'number' && aba.contador > 0 && (
                <span className="rounded-full bg-night-800 px-1.5 py-0.5 text-[10px] font-bold text-night-300">
                  {aba.contador}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* 3. Conteúdo Dinâmico por Aba */}
      {abaAtiva === 'perfil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Coluna Principal da Esquerda (8 colunas) */}
          <div className="lg:col-span-8 space-y-9">
            <JogosFavoritosGrid
              jogos={perfilExibido.favoritos}
              aoAdicionarFavorito={() => setModalFavoritoAberto(true)}
              aoRemoverFavorito={lidarComRemoverFavorito}
            />
            {avisoFavoritos && (
              <p role="alert" className="-mt-6 text-xs font-medium text-ember-300">
                {avisoFavoritos}
              </p>
            )}

            <AtividadeRecente
              jogos={perfilExibido.atividadeRecente}
              limite={4}
              aoVerTudo={() => setAbaAtiva('atividade')}
            />

            {/* Última Análise Publicada (Real) */}
            <div className="w-full space-y-3">
              <div className="flex items-center justify-between border-b border-night-800 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-widest text-night-400">
                  Última Análise Publicada
                </h2>
                {reviewsAtivas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAbaAtiva('avaliacoes')}
                    className="text-[11px] font-semibold text-ember-400 hover:text-ember-300 cursor-pointer"
                  >
                    Ver todas ({reviewsAtivas.length})
                  </button>
                )}
              </div>

              {ultimaReview ? (
                <div className="[&>article]:w-full">
                  <CardReviewComunidade
                    review={ultimaReview}
                    curtida={
                      reviewsCurtidas[ultimaReview.id] ??
                      Boolean(ultimaReview.curtidaPeloUsuario)
                    }
                    aoAlternarCurtida={alternarCurtidaReview}
                    aoExcluir={excluirReview}
                    totalComentarios={contarComentarios(ultimaReview)}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-night-700/80 bg-night-950/40 p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-night-200">
                    Nenhuma análise publicada ainda
                  </p>
                  <p className="text-xs text-night-400">
                    Avalie um jogo com comentário na página dele para compartilhar sua análise na Fogueira.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Coluna Lateral da Direita (4 colunas) */}
          <div className="lg:col-span-4 space-y-6">
            <HistogramaNotas
              distribuicao={perfilExibido.distribuicaoNotas}
              totalAvaliacoes={perfilExibido.totalAvaliacoes}
              mediaFogueiras={perfilExibido.mediaFogueirasUsuario}
            />

            {/* Widget Pretende Jogar (Real) */}
            <div className="w-full bg-night-950/60 p-4 rounded-xl border border-night-800">
              <div className="flex items-center justify-between mb-3 border-b border-night-800 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-night-400">
                  Pretende Jogar
                </h3>
                {perfilExibido.pretendeJogar.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAbaAtiva('pretendeJogar')}
                    className="text-[11px] font-semibold text-ember-400 hover:text-ember-300 cursor-pointer"
                  >
                    Ver Fila ({perfilExibido.pretendeJogar.length})
                  </button>
                )}
              </div>

              {perfilExibido.pretendeJogar.length === 0 ? (
                <p className="py-4 text-center text-xs text-night-400">
                  Sua lista de Pretende Jogar está vazia.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {perfilExibido.pretendeJogar.slice(0, 4).map((jogo) => (
                    <Link
                      key={`fila-${jogo.steamAppId}`}
                      to={rotaJogo(jogo.id || String(jogo.steamAppId))}
                      className="flex items-center gap-3 p-2 rounded-lg bg-night-900/60 border border-night-800/80 hover:border-fire-500/40 transition-colors"
                    >
                      <div className="w-10 h-14 shrink-0 rounded-lg overflow-hidden bg-night-800 ring-1 ring-white/10">
                        <CapaVerticalJogo
                          titulo={jogo.nome}
                          ano={jogo.anoLancamento}
                          steamAppId={jogo.steamAppId}
                          capaUrl={jogo.imagemCapaUrl}
                          compacta
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {jogo.nome}
                        </p>
                        {jogo.percentualDesconto && jogo.percentualDesconto > 0 ? (
                          <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800/50">
                            -{jogo.percentualDesconto}% na Steam
                          </span>
                        ) : (
                          <span className="text-[10px] text-night-400 font-medium">
                            {jogo.anoLancamento ? `${jogo.anoLancamento}` : 'Na sua fila'}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Diário Gamer Recente (Real) */}
            <div className="w-full bg-night-950/60 p-4 rounded-xl border border-night-800">
              <div className="flex items-center justify-between mb-3 border-b border-night-800 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-night-400">
                  Diário Gamer
                </h3>
                <span className="text-[11px] font-semibold text-night-400">
                  {anoAtual}
                </span>
              </div>

              {dadosConsolidados.entradasDiario.length === 0 ? (
                <p className="py-4 text-center text-xs text-night-400">
                  Nenhum registro no diário ainda.
                </p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {dadosConsolidados.entradasDiario.slice(0, 5).map((item) => (
                    <Link
                      key={`diario-resumo-${item.steamAppId}`}
                      to={rotaJogo(item.id || String(item.steamAppId))}
                      className="flex items-center justify-between gap-2 text-night-200 hover:text-ember-300 transition-colors"
                    >
                      <span className="font-semibold text-white hover:text-ember-300 truncate">
                        {item.nome}
                      </span>
                      <span className="inline-flex items-center gap-1 text-night-400 text-[11px] shrink-0">
                        {item.dataRegistro && <span>{item.dataRegistro}</span>}
                        {typeof item.avaliacaoUsuario === 'number' &&
                          item.avaliacaoUsuario > 0 && (
                            <>
                              {item.dataRegistro && <span>•</span>}
                              <span className="inline-flex items-center gap-0.5 text-ember-400 font-bold">
                                <span>{item.avaliacaoUsuario.toFixed(1)}</span>
                                <IconeChamaNota tamanho={10} />
                              </span>
                            </>
                          )}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {abaAtiva === 'atividade' && (
        <AtividadeRecente
          jogos={perfilExibido.atividadeRecente}
          limite={24}
        />
      )}

      {abaAtiva === 'jogos' && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
            Jogos Registrados ({dadosConsolidados.jogados.length})
          </h2>
          {renderizarGradeCards(
            dadosConsolidados.jogados,
            'Você ainda não marcou nenhum jogo como jogado ou avaliado.'
          )}
        </section>
      )}

      {abaAtiva === 'diario' && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
            Diário de Jogatina ({dadosConsolidados.entradasDiario.length})
          </h2>
          {dadosConsolidados.entradasDiario.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-night-700 bg-night-950/40 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-night-200">
                Seu diário ainda está em branco
              </p>
              <p className="text-xs text-night-400">
                Registre ou avalie jogos para montar seu histórico cronológico.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-night-800 rounded-2xl border border-night-800 bg-night-950/50 overflow-hidden">
              {dadosConsolidados.entradasDiario.map((item) => (
                <Link
                  key={`diario-linha-${item.steamAppId}`}
                  to={rotaJogo(item.id || String(item.steamAppId))}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-night-900/80 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-14 w-10 shrink-0 rounded-lg overflow-hidden bg-night-800 ring-1 ring-white/10">
                      <CapaVerticalJogo
                        titulo={item.nome}
                        ano={item.anoLancamento}
                        steamAppId={item.steamAppId}
                        capaUrl={item.imagemCapaUrl}
                        compacta
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {item.nome}
                      </p>
                      <p className="text-xs text-night-400">
                        {item.anoLancamento || 'Steam'}
                        {item.dataRegistro ? ` · Registrado em ${item.dataRegistro}` : ''}
                      </p>
                    </div>
                  </div>

                  {typeof item.avaliacaoUsuario === 'number' &&
                  item.avaliacaoUsuario > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-fire-500/35 bg-fire-500/10 px-3 py-1 text-xs font-bold text-ember-300 shrink-0">
                      <IconeChamaNota tamanho={12} />
                      <span>{item.avaliacaoUsuario.toFixed(1)}</span>
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-night-400 shrink-0">
                      Registrado
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {abaAtiva === 'avaliacoes' && (
        <section className="space-y-6">
          <HistogramaNotas
            distribuicao={perfilExibido.distribuicaoNotas}
            totalAvaliacoes={perfilExibido.totalAvaliacoes}
            mediaFogueiras={perfilExibido.mediaFogueirasUsuario}
          />

          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
              Análises Publicadas ({reviewsAtivas.length})
            </h2>
            {reviewsAtivas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-night-700 bg-night-950/40 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-night-200">
                  Você ainda não publicou análises
                </p>
                <p className="text-xs text-night-400">
                  Ao avaliar um jogo e escrever um comentário, sua review aparecerá aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [&>article]:w-full">
                {reviewsAtivas.map((review) => (
                  <CardReviewComunidade
                    key={review.id}
                    review={review}
                    curtida={
                      reviewsCurtidas[review.id] ??
                      Boolean(review.curtidaPeloUsuario)
                    }
                    aoAlternarCurtida={alternarCurtidaReview}
                    aoExcluir={excluirReview}
                    totalComentarios={contarComentarios(review)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {abaAtiva === 'pretendeJogar' && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
            Pretende Jogar ({perfilExibido.pretendeJogar.length})
          </h2>
          {renderizarGradeCards(
            perfilExibido.pretendeJogar,
            'Você ainda não adicionou jogos na lista Pretende Jogar.'
          )}
        </section>
      )}

      {abaAtiva === 'listas' && (
        <section className="space-y-8">
          <JogosFavoritosGrid
            jogos={perfilExibido.favoritos}
            aoAdicionarFavorito={() => setModalFavoritoAberto(true)}
            aoRemoverFavorito={lidarComRemoverFavorito}
          />
          {avisoFavoritos && (
            <p role="alert" className="text-xs font-medium text-ember-300">
              {avisoFavoritos}
            </p>
          )}
          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-night-400 border-b border-night-800 pb-2">
              Estante Pretende Jogar ({perfilExibido.pretendeJogar.length})
            </h2>
            {renderizarGradeCards(
              perfilExibido.pretendeJogar,
              'Sua estante Pretende Jogar está vazia.'
            )}
          </div>
        </section>
      )}

      {/* Modal para Editar Perfil */}
      <ModalEditarPerfil
        aberto={modalEdicaoAberto}
        perfil={perfilExibido}
        aoFechar={() => setModalEdicaoAberto(false)}
        aoSalvar={lidarComAtualizarPerfil}
      />

      {/* Modal para Adicionar Jogo aos Favoritos */}
      <ModalSelecionarFavorito
        aberto={modalFavoritoAberto}
        idsFavoritosAtuais={idsFavoritosAtuais}
        aoFechar={() => setModalFavoritoAberto(false)}
        aoSelecionarJogo={lidarComAdicionarFavorito}
      />

      {/* Modal de Seguidores e Seguindo */}
      <ModalConexoesPerfil
        aberto={abaConexoesAberta !== null}
        abaInicial={abaConexoesAberta ?? 'seguidores'}
        seguidores={perfilExibido.seguidores}
        seguindo={perfilExibido.seguindo}
        aoFechar={() => setAbaConexoesAberta(null)}
      />
    </div>
  );
};
