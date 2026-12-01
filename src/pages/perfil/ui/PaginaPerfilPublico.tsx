import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  COMENTARIOS_INICIAIS_MOCK,
  buscarJogoNoCatalogo,
  obterIdCanonicoJogo,
  obterPaletaJogo,
  registrarJogoNoCache,
  useBibliotecaFogueira,
  type JogoResumo as JogoCatalogo,
  type ReviewComunidade,
} from '@entities/index';
import {
  AtividadeRecente,
  CabecalhoPerfil,
  HistogramaNotas,
  ModalConexoesPerfil,
  alternarSeguirUsuarioAsync,
  obterPerfilPublicoUsuarioAsync,
  type AbaConexoesPerfil,
  type JogoResumoPerfil,
  type PerfilPublicoUsuario,
} from '@features/perfil';
import { BotaoDenunciar } from '@features/denuncias';
import { SeloCompatibilidade } from '@features/recomendacoes';
import { obterPapelModeracaoAtual, PainelModeracaoUsuario } from '@features/moderacao';
import { ROTAS, rotaAvaliarJogo } from '@shared/config';
import {
  EVENTO_PERFIL_ATUALIZADO,
  normalizarHandleUsuario,
  obterIdentificadorUsuarioLogado,
  possuiToken,
} from '@shared/lib';
import { Botao } from '@shared/ui';
import { CardJogo, CardReviewComunidade } from '@widgets/index';

type AbaPerfilPublico = 'visaoGeral' | 'avaliacoes' | 'jogos' | 'atividade';

function garantirJogoCatalogoPublico(item: JogoResumoPerfil): JogoCatalogo {
  const idCanonico = item.id || obterIdCanonicoJogo(item.steamAppId);
  const existente = buscarJogoNoCatalogo(idCanonico);
  if (existente) return existente;

  const paleta = obterPaletaJogo(item.steamAppId);
  return registrarJogoNoCache({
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
  });
}

export const PaginaPerfilPublico: React.FC = () => {
  const { identificador = '' } = useParams<{ identificador: string }>();
  const navegar = useNavigate();

  const usuarioLogado = obterIdentificadorUsuarioLogado();
  const identificadorLimpo = decodeURIComponent(identificador)
    .trim()
    .replace(/^@/, '');

  const ehProprioUsuario = Boolean(
    usuarioLogado &&
      identificadorLimpo &&
      (usuarioLogado.id === identificadorLimpo ||
        normalizarHandleUsuario(usuarioLogado.handle) ===
          normalizarHandleUsuario(identificadorLimpo) ||
        normalizarHandleUsuario(usuarioLogado.nome) ===
          normalizarHandleUsuario(identificadorLimpo))
  );

  const [perfil, setPerfil] = useState<PerfilPublicoUsuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<AbaPerfilPublico>('visaoGeral');
  const [abaConexoesAberta, setAbaConexoesAberta] =
    useState<AbaConexoesPerfil | null>(null);

  const {
    registros,
    reviewsCurtidas,
    comentariosUsuario,
    alternarJogado,
    alternarQueroJogar,
    alternarCurtidaReview,
  } = useBibliotecaFogueira();

  const carregarPerfil = useCallback(async () => {
    if (!identificadorLimpo || ehProprioUsuario) return;
    const dados = await obterPerfilPublicoUsuarioAsync(identificadorLimpo);
    setPerfil(dados);
    setCarregando(false);
  }, [identificadorLimpo, ehProprioUsuario]);

  useEffect(() => {
    if (ehProprioUsuario) return;
    setCarregando(true);
    setAbaAtiva('visaoGeral');
    setAbaConexoesAberta(null);
    void carregarPerfil();

    const aoAtualizar = () => {
      void carregarPerfil();
    };
    window.addEventListener(EVENTO_PERFIL_ATUALIZADO, aoAtualizar);
    return () =>
      window.removeEventListener(EVENTO_PERFIL_ATUALIZADO, aoAtualizar);
  }, [carregarPerfil, ehProprioUsuario]);

  if (ehProprioUsuario) {
    return <Navigate to={ROTAS.PERFIL} replace />;
  }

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

  if (!perfil) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fire-400">
          Checkpoint · Perfil Público
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Jogador não encontrado na Fogueira
        </h1>
        <p className="text-sm text-night-400">
          Não encontramos registros públicos para este perfil ainda.
        </p>
        <div className="pt-2">
          <Link to={ROTAS.INICIO}>
            <Botao variante="primario" tamanho="medio">
              Voltar para a Fogueira
            </Botao>
          </Link>
        </div>
      </section>
    );
  }

  const lidarComAlternarSeguir = async () => {
    if (!possuiToken()) {
      navegar(ROTAS.LOGIN);
      return;
    }
    await alternarSeguirUsuarioAsync({
      id: perfil.id,
      chaveIdentificador: perfil.chaveIdentificador,
      nome: perfil.nome,
      handle: perfil.handle,
      fotoPerfil: perfil.fotoPerfil,
      seguindoAtualmente: perfil.seguindoAtualmente,
    });
    await carregarPerfil();
  };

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

  const abas: { id: AbaPerfilPublico; label: string; contador?: number }[] = [
    { id: 'visaoGeral', label: 'Visão Geral' },
    {
      id: 'avaliacoes',
      label: 'Análises',
      contador: perfil.reviewsPublicadas.length,
    },
    {
      id: 'jogos',
      label: 'Jogos',
      contador: perfil.atividadeRecente.length,
    },
    {
      id: 'atividade',
      label: 'Atividade',
      contador: perfil.atividadeRecente.length,
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Navegação de retorno">
          <Link
            to={ROTAS.INICIO}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-night-950/60 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-night-300 hover:text-white hover:border-fire-500/50 transition-colors"
          >
            <span aria-hidden="true">←</span>
            <span>Voltar para a Fogueira</span>
          </Link>
        </nav>

        {/* O backend ainda não aceita denúncias contra moderadores e administradores */}
        {perfil.tipoPerfil !== 'Moderador' && perfil.tipoPerfil !== 'Admin' && (
          <BotaoDenunciar
            tipoAlvo="Usuario"
            idAlvo={perfil.id}
            descricaoAlvo={`Perfil de ${perfil.nome}`}
            rotulo="Denunciar jogador"
            variante="texto"
          />
        )}
      </div>

      {/* Cabeçalho Público do Jogador com botão Seguir / Seguindo */}
      <CabecalhoPerfil
        perfil={perfil}
        modoVisitante
        seguindoUsuario={perfil.seguindoAtualmente}
        aoAlternarSeguir={() => void lidarComAlternarSeguir()}
        aoAbrirConexoes={(aba) => setAbaConexoesAberta(aba)}
        aoSelecionarSecao={(secao) => {
          if (secao === 'jogos') setAbaAtiva('jogos');
          else if (secao === 'diario') setAbaAtiva('atividade');
          else setAbaAtiva('avaliacoes');
        }}
      />

      <SeloCompatibilidade idUsuario={perfil.id} nomeUsuario={perfil.nome} />

      {obterPapelModeracaoAtual().podeModerar && (
        <PainelModeracaoUsuario
          idUsuario={perfil.id}
          aoBanir={() => navegar(ROTAS.INICIO, { replace: true })}
        />
      )}

      {/* Abas Públicas */}
      <nav
        aria-label="Seções do perfil público"
        className="flex items-center gap-1 sm:gap-2 border-b border-night-800 pb-px overflow-x-auto text-xs sm:text-sm font-bold tracking-wide"
      >
        {abas.map((aba) => {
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

      {abaAtiva === 'visaoGeral' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-9">
            <AtividadeRecente
              jogos={perfil.atividadeRecente}
              limite={4}
              aoVerTudo={() => setAbaAtiva('atividade')}
            />

            <div className="w-full space-y-3">
              <div className="flex items-center justify-between border-b border-night-800 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-widest text-night-400">
                  Análises de {perfil.nome}
                </h2>
                {perfil.reviewsPublicadas.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setAbaAtiva('avaliacoes')}
                    className="text-[11px] font-semibold text-ember-400 hover:text-ember-300 cursor-pointer"
                  >
                    Ver todas ({perfil.reviewsPublicadas.length})
                  </button>
                )}
              </div>

              {perfil.reviewsPublicadas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-night-700/80 bg-night-950/40 p-6 text-center">
                  <p className="text-sm font-semibold text-night-200">
                    Nenhuma análise publicada ainda
                  </p>
                </div>
              ) : (
                <div className="space-y-4 [&>article]:w-full">
                  {perfil.reviewsPublicadas.slice(0, 3).map((review) => (
                    <CardReviewComunidade
                      key={review.id}
                      review={review}
                      curtida={
                        reviewsCurtidas[review.id] ??
                        Boolean(review.curtidaPeloUsuario)
                      }
                      aoAlternarCurtida={alternarCurtidaReview}
                      totalComentarios={contarComentarios(review)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <HistogramaNotas
              distribuicao={perfil.distribuicaoNotas}
              totalAvaliacoes={perfil.totalAvaliacoes}
              mediaFogueiras={perfil.mediaFogueirasUsuario}
            />
          </div>
        </div>
      )}

      {abaAtiva === 'avaliacoes' && (
        <section className="space-y-6">
          <HistogramaNotas
            distribuicao={perfil.distribuicaoNotas}
            totalAvaliacoes={perfil.totalAvaliacoes}
            mediaFogueiras={perfil.mediaFogueirasUsuario}
          />

          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
              Análises de {perfil.nome} ({perfil.reviewsPublicadas.length})
            </h2>
            {perfil.reviewsPublicadas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-night-700 bg-night-950/40 p-10 text-center">
                <p className="text-sm font-semibold text-night-200">
                  Este jogador ainda não publicou análises.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [&>article]:w-full">
                {perfil.reviewsPublicadas.map((review) => (
                  <CardReviewComunidade
                    key={review.id}
                    review={review}
                    curtida={
                      reviewsCurtidas[review.id] ??
                      Boolean(review.curtidaPeloUsuario)
                    }
                    aoAlternarCurtida={alternarCurtidaReview}
                    totalComentarios={contarComentarios(review)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {abaAtiva === 'jogos' && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-night-300">
            Jogos Registrados ({perfil.atividadeRecente.length})
          </h2>
          {perfil.atividadeRecente.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-night-700 bg-night-950/40 p-10 text-center">
              <p className="text-sm font-semibold text-night-200">
                Nenhum jogo público registrado ainda.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-4 sm:gap-5">
              {perfil.atividadeRecente.map((item) => {
                const jogo = garantirJogoCatalogoPublico(item);
                const regVisitante = registros[jogo.id];
                return (
                  <CardJogo
                    key={jogo.id}
                    jogo={jogo}
                    jogado={Boolean(regVisitante?.jogado)}
                    queroJogar={Boolean(regVisitante?.queroJogar)}
                    favorito={Boolean(regVisitante?.favorito)}
                    notaUsuario={regVisitante?.nota ?? item.avaliacaoUsuario}
                    aoAlternarJogado={alternarJogado}
                    aoAlternarQueroJogar={alternarQueroJogar}
                    aoAbrirAvaliacao={abrirPaginaAvaliacao}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {abaAtiva === 'atividade' && (
        <AtividadeRecente jogos={perfil.atividadeRecente} limite={24} />
      )}

      <ModalConexoesPerfil
        aberto={abaConexoesAberta !== null}
        abaInicial={abaConexoesAberta ?? 'seguidores'}
        seguidores={perfil.seguidores}
        seguindo={perfil.seguindo}
        aoFechar={() => setAbaConexoesAberta(null)}
      />
    </div>
  );
};
