import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { limparBibliotecaLocal } from '@entities/index';
import { PainelAdminModeracao, PainelModeracaoUsuario } from '@features/index';
import { PaginaConfiguracoes, PaginaReview } from '@pages/index';
import { ROTAS } from '@shared/config';
import { removerToken, salvarToken } from '@shared/lib';

function criarTokenJwt(payload: Record<string, unknown>): string {
  const codificar = (valor: string) =>
    btoa(valor).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${codificar(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${codificar(
    unescape(encodeURIComponent(JSON.stringify(payload)))
  )}.assinatura`;
}

const TOKEN_MODERADOR = criarTokenJwt({ sub: '3', unique_name: 'Cleitin', role: 'Moderador' });
const TOKEN_REGULAR = criarTokenJwt({ sub: '9', unique_name: 'Visitante', role: 'Regular' });

interface Chamada {
  url: string;
  metodo: string;
  corpo: unknown;
}

function mockarBackend(responder: (c: Chamada) => Response | undefined): Chamada[] {
  const chamadas: Chamada[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const chamada: Chamada = {
      url: String(input),
      metodo: (init?.method || 'GET').toUpperCase(),
      corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    chamadas.push(chamada);
    return responder(chamada) ?? new Response(JSON.stringify({}), { status: 404 });
  });
  return chamadas;
}

const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const REVIEW_COM_COMENTARIO = {
  review: {
    idPost: 55,
    idUsuario: 5,
    autorNome: 'Jogador Alvo',
    autorHandle: '@alvo',
    autorIniciais: 'JA',
    idJogo: 1,
    steamAppId: 1145360,
    jogoTitulo: 'Hades',
    jogoAno: 2020,
    jogoCapaUrl: 'https://steam/hades.jpg',
    desenvolvedoraJogo: 'Supergiant',
    titulo: 'Review de Hades',
    nota: 4,
    comentario: 'Texto da review de Hades.',
    status: 'zerado',
    tags: [],
    curtidas: 0,
    totalComentarios: 1,
    contemSpoiler: false,
    curtidaPeloUsuario: false,
    doUsuarioAtual: false,
    tempoAtras: 'agora mesmo',
    dataCriacao: new Date().toISOString(),
  },
  comentarios: [
    {
      idComentario: 900,
      idPost: 55,
      idUsuario: 6,
      autorNome: 'Comentarista',
      autorHandle: '@comentarista',
      autorIniciais: 'CO',
      texto: 'O chefe final morre no fim.',
      curtidas: 0,
      curtidaPeloUsuario: false,
      tempoAtras: 'agora mesmo',
      contemSpoiler: false,
      doUsuarioAtual: false,
    },
  ],
  outrasReviews: [],
};

function renderizarReview() {
  render(
    <MemoryRouter initialEntries={['/review/55']}>
      <Routes>
        <Route path={ROTAS.REVIEW} element={<PaginaReview />} />
        <Route path={ROTAS.JOGO} element={<h1>Página do Jogo</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Moderação de reviews e comentários', () => {
  beforeEach(() => {
    removerToken();
    limparBibliotecaLocal();
    vi.restoreAllMocks();
  });

  it('jogador comum não vê o escudo de moderação', async () => {
    salvarToken(TOKEN_REGULAR);
    mockarBackend((c) => (c.url.endsWith('/posts/55') ? json(REVIEW_COM_COMENTARIO) : undefined));
    renderizarReview();

    expect(await screen.findByText(/O chefe final morre no fim/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Moderar/i })).not.toBeInTheDocument();
  });

  it('moderador censura um comentário como spoiler', async () => {
    salvarToken(TOKEN_MODERADOR);
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/posts/55')) return json(REVIEW_COM_COMENTARIO);
      if (c.url.endsWith('/moderacao/comentarios/900/spoiler')) {
        return json({ idComentario: 900, idPost: 55, temSpoiler: true });
      }
      return undefined;
    });
    renderizarReview();

    fireEvent.click(await screen.findByRole('button', { name: 'Moderar comentário' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Censurar como spoiler/i }));

    expect(await screen.findByRole('button', { name: /Ver assim mesmo/i })).toBeInTheDocument();
    const chamada = chamadas.find((c) => c.url.endsWith('/comentarios/900/spoiler'));
    expect(chamada?.metodo).toBe('PATCH');
    expect(chamada?.corpo).toEqual({ temSpoiler: true });
  });

  it('remover comentário exige motivo e some da lista depois de confirmado', async () => {
    salvarToken(TOKEN_MODERADOR);
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/posts/55')) return json(REVIEW_COM_COMENTARIO);
      if (c.url.endsWith('/moderacao/comentarios/900') && c.metodo === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return undefined;
    });
    renderizarReview();

    fireEvent.click(await screen.findByRole('button', { name: 'Moderar comentário' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remover comentário/i }));

    const dialogo = screen.getByRole('dialog', { name: /Remover comentário de Comentarista/i });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover comentário' }));
    expect(within(dialogo).getByRole('alert')).toHaveTextContent(/pelo menos 5 caracteres/i);
    expect(chamadas.some((c) => c.metodo === 'DELETE')).toBe(false);

    fireEvent.change(within(dialogo).getByLabelText('Motivo'), {
      target: { value: 'Spoiler sem aviso' },
    });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover comentário' }));

    await waitFor(() =>
      expect(screen.queryByText(/O chefe final morre no fim/)).not.toBeInTheDocument()
    );
    expect(chamadas.find((c) => c.metodo === 'DELETE')?.corpo).toEqual({
      motivo: 'Spoiler sem aviso',
    });
  });

  it('penaliza o autor da review escolhendo a duração', async () => {
    salvarToken(TOKEN_MODERADOR);
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/posts/55')) return json(REVIEW_COM_COMENTARIO);
      if (c.url.endsWith('/moderacao/usuarios/5/suspender')) {
        return json({
          idUsuario: 5,
          nome: 'Jogador Alvo',
          tipoPerfil: 'Regular',
          suspenso: true,
          suspensoAte: new Date().toISOString(),
          podeSuspender: true,
          podeBanir: false,
          podeRebaixar: false,
        });
      }
      return undefined;
    });
    renderizarReview();

    fireEvent.click(await screen.findByRole('button', { name: 'Moderar review' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Penalizar Jogador Alvo/i }));

    const dialogo = screen.getByRole('dialog', { name: /Aplicar penalidade a Jogador Alvo/i });
    fireEvent.click(within(dialogo).getByRole('button', { name: '7 dias' }));
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), {
      target: { value: 'Ofensas repetidas' },
    });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Aplicar penalidade' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(chamadas.find((c) => c.url.endsWith('/suspender'))?.corpo).toEqual({
      duracaoHoras: 168,
      motivo: 'Ofensas repetidas',
    });
  });

  it('remover a review leva de volta à página do jogo', async () => {
    salvarToken(TOKEN_MODERADOR);
    mockarBackend((c) => {
      if (c.url.endsWith('/posts/55')) return json(REVIEW_COM_COMENTARIO);
      if (c.url.endsWith('/moderacao/posts/55') && c.metodo === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return undefined;
    });
    renderizarReview();

    fireEvent.click(await screen.findByRole('button', { name: 'Moderar review' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remover review/i }));
    const dialogo = screen.getByRole('dialog');
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), {
      target: { value: 'Conteúdo ofensivo' },
    });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover review' }));

    expect(await screen.findByRole('heading', { name: 'Página do Jogo' })).toBeInTheDocument();
  });

  it('mostra o erro do backend quando a hierarquia bloqueia a ação', async () => {
    salvarToken(TOKEN_MODERADOR);
    mockarBackend((c) => {
      if (c.url.endsWith('/posts/55')) return json(REVIEW_COM_COMENTARIO);
      if (c.url.endsWith('/moderacao/posts/55/spoiler')) {
        return json(
          { error: 'Moderadores não podem moderar outros moderadores. Peça a um administrador.' },
          403
        );
      }
      return undefined;
    });
    renderizarReview();

    fireEvent.click(await screen.findByRole('button', { name: 'Moderar review' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Censurar como spoiler/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Peça a um administrador/);
  });
});

describe('Moderação no perfil e painel do administrador', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  const SITUACAO_MODERADOR_VISTO_PELO_ADMIN = {
    idUsuario: 3,
    nome: 'Cleitin',
    tipoPerfil: 'Moderador',
    suspenso: false,
    suspensoAte: null,
    podeSuspender: true,
    podeBanir: true,
    podeRebaixar: true,
  };

  it('admin vê penalidade, tirar da moderação e banir; banir confirma e avisa a página', async () => {
    const aoBanir = vi.fn();
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/moderacao/usuarios/3') && c.metodo === 'GET') {
        return json(SITUACAO_MODERADOR_VISTO_PELO_ADMIN);
      }
      if (c.url.endsWith('/moderacao/usuarios/3/banir')) return new Response(null, { status: 204 });
      return undefined;
    });

    render(
      <MemoryRouter>
        <PainelModeracaoUsuario idUsuario={3} aoBanir={aoBanir} />
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', { name: 'Aplicar penalidade' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tirar da moderação' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Banir' }));
    const dialogo = screen.getByRole('dialog', { name: /Banir Cleitin/i });
    expect(dialogo).toHaveTextContent(/e-mail dela fica bloqueado/i);
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), {
      target: { value: 'Abuso das ferramentas' },
    });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Banir jogador' }));

    await waitFor(() => expect(aoBanir).toHaveBeenCalled());
    expect(chamadas.find((c) => c.url.endsWith('/banir'))?.corpo).toEqual({
      motivo: 'Abuso das ferramentas',
    });
  });

  it('moderador sem permissão sobre o alvo vê o aviso em vez dos botões', async () => {
    mockarBackend((c) =>
      c.url.endsWith('/moderacao/usuarios/1')
        ? json({
            idUsuario: 1,
            nome: 'Admin',
            tipoPerfil: 'Admin',
            suspenso: false,
            podeSuspender: false,
            podeBanir: false,
            podeRebaixar: false,
          })
        : undefined
    );

    render(
      <MemoryRouter>
        <PainelModeracaoUsuario idUsuario={1} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/não tem permissão para moderar/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Banir' })).not.toBeInTheDocument();
  });

  it('encerra uma penalidade ativa', async () => {
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/moderacao/usuarios/5') && c.metodo === 'GET') {
        return json({
          idUsuario: 5,
          nome: 'Jogador',
          tipoPerfil: 'Regular',
          suspenso: true,
          suspensoAte: '2030-01-01T12:00:00Z',
          podeSuspender: true,
          podeBanir: false,
          podeRebaixar: false,
        });
      }
      if (c.url.endsWith('/moderacao/usuarios/5/suspensao')) {
        return json({
          idUsuario: 5,
          nome: 'Jogador',
          tipoPerfil: 'Regular',
          suspenso: false,
          podeSuspender: true,
          podeBanir: false,
          podeRebaixar: false,
        });
      }
      return undefined;
    });

    render(
      <MemoryRouter>
        <PainelModeracaoUsuario idUsuario={5} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Penalizado até/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar penalidade' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Encerrar penalidade' })
    );

    expect(await screen.findByText(/sem penalidade ativa/)).toBeInTheDocument();
    expect(chamadas.find((c) => c.url.endsWith('/suspensao'))?.metodo).toBe('DELETE');
  });

  it('painel do admin lista moderadores e histórico e tira alguém da moderação', async () => {
    let moderadores = [
      { id: 3, nome: 'Cleitin', codigoPublico: 'abc123', fotoPerfil: null, totalAcoes: 2 },
    ];
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/moderacao/moderadores')) return json(moderadores);
      if (c.url.includes('/moderacao/historico')) {
        return json([
          {
            id: 1,
            tipo: 'PostRemovido',
            idModerador: 3,
            nomeModerador: 'Cleitin',
            perfilModerador: 'Moderador',
            idUsuarioAlvo: 5,
            nomeUsuarioAlvo: 'Jogador',
            codigoUsuarioAlvo: 'jog123',
            motivo: 'Conteúdo ofensivo',
            descricao: 'removeu a review "Hades" de Jogador',
            dataCriacao: '2026-11-29T12:00:00Z',
          },
        ]);
      }
      if (c.url.endsWith('/moderacao/usuarios/3/rebaixar')) {
        moderadores = [];
        return new Response(null, { status: 204 });
      }
      return undefined;
    });

    render(
      <MemoryRouter>
        <PainelAdminModeracao />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /^Histórico de moderação/ }));
    const historico = screen.getByRole('list', { name: 'Ações de moderação' });
    expect(historico).toHaveTextContent('Cleitin removeu a review "Hades" de Jogador');
    expect(historico).toHaveTextContent('Motivo: Conteúdo ofensivo');

    fireEvent.click(screen.getByRole('button', { name: /^Moderadores/ }));
    expect(await screen.findByText('2 ações registradas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tirar Cleitin da moderação' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Tirar da moderação' })
    );

    expect(await screen.findByText('Nenhum moderador no momento.')).toBeInTheDocument();
    expect(chamadas.find((c) => c.url.endsWith('/rebaixar'))?.metodo).toBe('POST');
  });
});

describe('Solicitação de quem foi tirado da moderação', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('mostra que o acesso foi removido (sem parabéns) e libera um novo pedido', async () => {
    salvarToken(TOKEN_REGULAR);
    mockarBackend((c) =>
      c.url.endsWith('/moderacao/solicitacoes/minha')
        ? json({
            id: 4,
            idUsuarioSolicitante: 9,
            nomeSolicitante: 'Visitante',
            emailSolicitante: 'visitante@checkpoint.gg',
            motivo: 'Pedido antigo',
            status: 'Revogada',
            nomePrimeiroAprovador: 'cleitin',
            nomeSegundoAprovador: 'bot2',
            dataCriacao: '2026-11-29T12:00:00Z',
            dataAtualizacao: '2026-11-30T01:58:00Z',
          })
        : undefined
    );

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(await screen.findByText('Seu acesso de moderador foi removido')).toBeInTheDocument();
    expect(screen.queryByText(/Parabéns/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: /Formulário de solicitação para moderador/i })
    ).toBeInTheDocument();
  });
});
