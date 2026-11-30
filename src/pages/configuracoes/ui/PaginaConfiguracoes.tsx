import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FormularioAlterarEmail,
  FormularioAlterarSenha,
  obterIdUsuarioDoPayload,
  obterPerfilUsuarioDoPayload,
  PainelAdminModeracao,
  PainelAvaliacaoModeracao,
  PainelDenunciasModeracao,
  rotuloPerfilUsuario,
  SecaoExcluirConta,
  SecaoSolicitarModerador,
} from '@features/index';
import { clienteApi, ENDPOINTS_API, resolverUrlMidiaApi } from '@shared/api';
import { ROTAS } from '@shared/config';
import {
  cn,
  decodificarPayloadToken,
  EVENTO_MUDANCA_AUTENTICACAO,
  salvarDadosCustomizadosPerfil,
  usePerfilCustomizado,
} from '@shared/lib';
import {
  IconeCadeado,
  IconeConfiguracoes,
  IconeEscudo,
  IconeLixeira,
  URL_AVATAR_ANONIMO,
} from '@shared/ui';

type SecaoConfiguracao = 'moderacao' | 'seguranca' | 'conta';

interface ItemNavegacaoConfiguracao {
  id: SecaoConfiguracao;
  titulo: string;
  subtitulo: string;
  icone: React.ReactNode;
  disponivel: boolean;
}

const ITENS_NAVEGACAO: ReadonlyArray<ItemNavegacaoConfiguracao> = [
  {
    id: 'moderacao',
    titulo: 'Moderação',
    subtitulo: 'Solicitar cargo ou avaliar pedidos',
    icone: <IconeEscudo tamanho={18} />,
    disponivel: true,
  },
  {
    id: 'seguranca',
    titulo: 'Segurança e senha',
    subtitulo: 'Alterar senha e e-mail',
    icone: <IconeCadeado tamanho={18} />,
    disponivel: true,
  },
  {
    id: 'conta',
    titulo: 'Conta e exclusão',
    subtitulo: 'Exclusão definitiva da conta',
    icone: <IconeLixeira tamanho={18} />,
    disponivel: true,
  },
];

export const PaginaConfiguracoes: React.FC = () => {
  const [secaoAtiva, setSecaoAtiva] = useState<SecaoConfiguracao>('moderacao');
  const [, setVersaoToken] = useState(0);

  useEffect(() => {
    const aoMudarToken = () => setVersaoToken((v) => v + 1);
    window.addEventListener(EVENTO_MUDANCA_AUTENTICACAO, aoMudarToken);
    return () => window.removeEventListener(EVENTO_MUDANCA_AUTENTICACAO, aoMudarToken);
  }, []);

  const payload = decodificarPayloadToken();
  const perfilUsuario = obterPerfilUsuarioDoPayload(payload);
  const idUsuarioAtual = obterIdUsuarioDoPayload(payload);
  const emailUsuario = payload?.email;
  const perfilCustomizado = usePerfilCustomizado();
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const fotoPerfil = resolverUrlMidiaApi(perfilCustomizado.fotoPerfil);
  const nomeUsuario =
    perfilCustomizado.nome?.trim() ||
    payload?.unique_name ||
    (emailUsuario ? emailUsuario.split('@')[0] : 'Viajante da Fogueira');
  const ehModeradorOuAdmin =
    perfilUsuario === 'Moderador' || perfilUsuario === 'Admin';

  // O cache local só tem a foto se o perfil já foi aberto: busca a versão atual no backend.
  useEffect(() => {
    let ativo = true;
    clienteApi<{ nome?: string; fotoPerfil?: string | null } | undefined>(
      ENDPOINTS_API.USUARIOS.ME
    )
      .then((perfil) => {
        if (!ativo || !perfil?.nome) return;
        const fotoRemota = resolverUrlMidiaApi(perfil.fotoPerfil);
        // Mesmo critério de obterPerfilCompletoAsync: sem foto no backend, mantém a do cache.
        salvarDadosCustomizadosPerfil(
          fotoRemota ? { nome: perfil.nome, fotoPerfil: fotoRemota } : { nome: perfil.nome }
        );
      })
      .catch(() => {
        // Sem conexão: mantém o que já está em cache.
      });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    setFotoFalhou(false);
  }, [fotoPerfil]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    } catch {
      // Ambiente de teste sem suporte a scrollTo
    }
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] overflow-hidden bg-night-900 pb-16">
      {/* Brilhos ambientes no estilo Fogueira na Noite */}
      <div
        className="pointer-events-none absolute -top-24 right-[10%] h-96 w-96 rounded-full bg-fire-500/12 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-64 -left-24 h-80 w-80 rounded-full bg-ember-500/8 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 sm:px-10 pt-8 sm:pt-12 space-y-8">
        {/* Topo com breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Navegação das configurações" className="flex items-center gap-2 text-xs">
            <Link
              to={ROTAS.INICIO}
              className="text-night-400 hover:text-white transition-colors"
            >
              Início
            </Link>
            <span className="text-night-600">/</span>
            <span className="font-semibold text-ember-300">Configurações</span>
          </nav>

          <Link
            to={ROTAS.INICIO}
            className="text-xs font-semibold text-night-300 hover:text-white transition-colors"
          >
            ← Voltar para a vitrine
          </Link>
        </div>

        {/* Layout principal em 2 colunas seguindo o padrão da PaginaAvaliacao */}
        <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-8 items-start">
          {/* Coluna esquerda: Resumo do jogador + Menu de seções */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="rounded-3xl border border-night-700/80 bg-night-900/90 backdrop-blur-md p-5 shadow-xl shadow-black/40 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 rounded-full bg-linear-to-tr from-fire-600 via-ember-400 to-fire-400 p-0.5 shadow-[0_0_20px_rgba(255,107,43,0.28)]">
                  <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-night-950 bg-night-950">
                    <img
                      src={fotoPerfil && !fotoFalhou ? fotoPerfil : URL_AVATAR_ANONIMO}
                      onError={() => setFotoFalhou(true)}
                      alt="Avatar da conta"
                      className="h-full w-full rounded-full object-cover select-none"
                    />
                  </div>
                </div>

                <div className="min-w-0 space-y-0.5">
                  <h1 className="text-base font-extrabold text-white truncate">
                    {nomeUsuario}
                  </h1>
                  {emailUsuario && (
                    <p className="text-xs font-medium text-ember-400 truncate">
                      {emailUsuario}
                    </p>
                  )}
                  <span
                    className={cn(
                      'mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                      ehModeradorOuAdmin
                        ? 'border-fire-500/45 bg-fire-500/15 text-ember-300'
                        : 'border-night-700 bg-night-800/80 text-night-300'
                    )}
                  >
                    {ehModeradorOuAdmin && <IconeEscudo tamanho={11} />}
                    <span>{rotuloPerfilUsuario(perfilUsuario)}</span>
                  </span>
                </div>
              </div>

              <div className="border-t border-night-800 pt-3">
                <nav
                  aria-label="Seções de configurações"
                  className="flex flex-col gap-1.5"
                >
                  {ITENS_NAVEGACAO.map((item) => {
                    const ativo = secaoAtiva === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={ativo ? 'page' : undefined}
                        onClick={() => setSecaoAtiva(item.id)}
                        className={cn(
                          'group flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all duration-200 cursor-pointer',
                          ativo
                            ? 'border-fire-500/60 bg-fire-500/12 shadow-md shadow-fire-500/10'
                            : 'border-night-800/90 bg-night-950/55 hover:border-night-600 hover:bg-night-800/70'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors',
                              ativo
                                ? 'border-fire-500/45 bg-fire-500/15 text-ember-400'
                                : 'border-night-700/80 bg-night-900 text-night-300 group-hover:text-white'
                            )}
                          >
                            {item.icone}
                          </span>
                          <div className="min-w-0">
                            <span
                              className={cn(
                                'block text-xs font-bold truncate',
                                ativo ? 'text-white' : 'text-night-200'
                              )}
                            >
                              {item.titulo}
                            </span>
                            <span className="block text-[11px] text-night-400 truncate">
                              {item.subtitulo}
                            </span>
                          </div>
                        </div>

                        {!item.disponivel && (
                          <span className="shrink-0 rounded-full border border-night-700 bg-night-900 px-2 py-0.5 text-[10px] font-semibold text-night-400">
                            Em breve
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </aside>

          {/* Coluna direita: Conteúdo da seção selecionada */}
          <section
            aria-label="Painel de configurações"
            className="rounded-3xl border border-night-700/80 bg-night-900/90 backdrop-blur-md p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6"
          >
            {secaoAtiva === 'moderacao' && (
              <>
                <header className="space-y-1.5 border-b border-night-800 pb-5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-fire-400">
                    <IconeConfiguracoes tamanho={14} />
                    <span>Configurações · Comunidade</span>
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {ehModeradorOuAdmin
                      ? 'Moderação da comunidade'
                      : 'Solicitar para ser moderador'}
                  </h2>
                  <p className="text-xs sm:text-sm text-night-400">
                    {ehModeradorOuAdmin
                      ? 'Gerencie as solicitações de jogadores que desejam se juntar à equipe de moderação do Checkpoint.'
                      : 'Envie seu pedido para se tornar moderador e acompanhe o andamento das aprovações em tempo real.'}
                  </p>
                </header>

                {ehModeradorOuAdmin ? (
                  <>
                    <PainelDenunciasModeracao />
                    <PainelAvaliacaoModeracao
                      perfilUsuario={perfilUsuario}
                      idUsuarioAtual={idUsuarioAtual}
                    />
                    {perfilUsuario === 'Admin' && (
                      <div className="space-y-3 border-t border-night-800 pt-6">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-ember-400">
                          Administração
                        </h3>
                        <PainelAdminModeracao />
                      </div>
                    )}
                  </>
                ) : (
                  <SecaoSolicitarModerador />
                )}
              </>
            )}

            {secaoAtiva === 'seguranca' && (
              <>
                <header className="space-y-1.5 border-b border-night-800 pb-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fire-400">
                    Configurações · Segurança
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Segurança e senha
                  </h2>
                  <p className="text-xs sm:text-sm text-night-400">
                    Gerencie sua senha e o e-mail de acesso à sua conta na fogueira.
                  </p>
                </header>

                <FormularioAlterarSenha />
                <FormularioAlterarEmail emailAtual={emailUsuario} />
              </>
            )}

            {secaoAtiva === 'conta' && (
              <>
                <header className="space-y-1.5 border-b border-night-800 pb-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fire-400">
                    Configurações · Conta
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Conta e exclusão
                  </h2>
                  <p className="text-xs sm:text-sm text-night-400">
                    Encerramento definitivo da sua conta no Checkpoint.
                  </p>
                </header>

                <SecaoExcluirConta />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
