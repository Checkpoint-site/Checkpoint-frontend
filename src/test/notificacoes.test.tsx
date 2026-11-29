import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Header } from '@widgets/index';
import { ROTAS } from '@shared/config';
import { removerToken, salvarToken } from '@shared/lib';
import type { ResumoNotificacoesBackendDto } from '@shared/api';

const TOKEN_TESTE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMCIsImVtYWlsIjoibHVjYXNAY2hlY2twb2ludC5nZyIsInVuaXF1ZV9uYW1lIjoiTHVjYXMiLCJyb2xlIjoiUmVndWxhciJ9.assinatura';

function criarResumoMock(
  parcial: Partial<ResumoNotificacoesBackendDto> = {}
): ResumoNotificacoesBackendDto {
  return {
    totalNaoLidas: 2,
    notificacoesPromocaoAtivas: true,
    itens: [
      {
        idNotificacao: 1,
        tipo: 'CurtidaPost',
        titulo: 'Nova curtida na sua review',
        mensagem: 'Bruno curtiu sua review "Portal 2".',
        linkDestino: '/review/42',
        idReferencia: 42,
        lida: false,
        tempoAtras: 'há 3 min',
        dataCriacao: '2026-11-29T12:00:00Z',
        idUsuarioOrigem: 2,
        nomeUsuarioOrigem: 'Bruno',
      },
      {
        idNotificacao: 2,
        tipo: 'SolicitacaoModeradorPrimeiraAprovacao',
        titulo: '1ª aprovação na sua solicitação',
        mensagem: 'Bruno aprovou seu pedido de moderação.',
        linkDestino: '/configuracoes',
        idReferencia: 50,
        lida: false,
        tempoAtras: 'há 10 min',
        dataCriacao: '2026-11-29T11:50:00Z',
        idUsuarioOrigem: 2,
        nomeUsuarioOrigem: 'Bruno',
      },
    ],
    promocoes: [
      {
        idJogo: 1,
        steamAppId: 1145360,
        nome: 'Hades',
        imagem: 'https://steam/hades.jpg',
        precoOriginalCentavos: 7399,
        precoFinalCentavos: 2959,
        percentualDesconto: 60,
        consultadoEm: '2026-11-29T12:00:00Z',
      },
    ],
    ...parcial,
  };
}

describe('Central de Notificações Sociais (BotaoNotificacoes)', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('exibe badge de não lidas, carrega lista ao abrir o sino e navega marcando como lida', async () => {
    salvarToken(TOKEN_TESTE);

    const chamadasPatchLida: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/notificacoes/nao-lidas/contador') && metodo === 'GET') {
        return new Response(JSON.stringify({ totalNaoLidas: 2 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/notificacoes?') && metodo === 'GET') {
        return new Response(JSON.stringify(criarResumoMock()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/notificacoes/1/lida') && metodo === 'PATCH') {
        chamadasPatchLida.push(url);
        return new Response(
          JSON.stringify({ ...criarResumoMock().itens[0], lida: true }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.INICIO]}>
        <Header />
        <Routes>
          <Route path={ROTAS.INICIO} element={<div>Página Inicial</div>} />
          <Route path={ROTAS.REVIEW} element={<div>Review #42 Aberta</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByTestId('badge-notificacoes')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: /Notificações/i }));

    expect(
      await screen.findByText(/Nova curtida na sua review/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Bruno curtiu sua review "Portal 2"\./i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Nova curtida na sua review/i));

    await waitFor(() => {
      expect(chamadasPatchLida).toHaveLength(1);
    });
    expect(await screen.findByText('Review #42 Aberta')).toBeInTheDocument();
    expect(screen.getByTestId('badge-notificacoes')).toHaveTextContent('1');
  });

  it('marca todas as notificações como lidas ao clicar em Marcar todas', async () => {
    salvarToken(TOKEN_TESTE);

    const chamadasLerTodas: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/notificacoes/nao-lidas/contador')) {
        return new Response(JSON.stringify({ totalNaoLidas: 2 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/notificacoes?')) {
        return new Response(JSON.stringify(criarResumoMock()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/notificacoes/ler-todas') && metodo === 'PATCH') {
        chamadasLerTodas.push(url);
        return new Response(JSON.stringify({ quantidadeMarcadas: 2 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Notificações/i }));
    const botaoMarcarTodas = await screen.findByRole('button', {
      name: /Marcar todas/i,
    });
    fireEvent.click(botaoMarcarTodas);

    await waitFor(() => {
      expect(chamadasLerTodas).toHaveLength(1);
    });

    const painel = screen.getByRole('dialog', { name: /Painel de notificações/i });
    expect(within(painel).queryByText(/Em dia/i)).not.toBeInTheDocument();
    expect(
      within(painel).queryByRole('button', { name: /Marcar todas/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('badge-notificacoes')).not.toBeInTheDocument();
  });

  it('permite excluir uma notificação individual e atualiza o contador', async () => {
    salvarToken(TOKEN_TESTE);

    const chamadasDelete: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/notificacoes/nao-lidas/contador')) {
        return new Response(JSON.stringify({ totalNaoLidas: 2 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/notificacoes?')) {
        return new Response(JSON.stringify(criarResumoMock()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.endsWith('/notificacoes/1') && metodo === 'DELETE') {
        chamadasDelete.push(url);
        return new Response(null, { status: 204 });
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Notificações/i }));
    const botaoExcluir = await screen.findByRole('button', {
      name: /Excluir notificação Nova curtida na sua review/i,
    });
    fireEvent.click(botaoExcluir);

    await waitFor(() => {
      expect(chamadasDelete).toHaveLength(1);
    });

    expect(
      screen.queryByText(/Nova curtida na sua review/i)
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('badge-notificacoes')).toHaveTextContent('1');
  });

  it('exibe jogos em promoção na aba Promoções e navega para o jogo ao clicar', async () => {
    salvarToken(TOKEN_TESTE);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/notificacoes/nao-lidas/contador')) {
        return new Response(JSON.stringify({ totalNaoLidas: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/notificacoes?')) {
        return new Response(
          JSON.stringify(criarResumoMock({ totalNaoLidas: 0, itens: [] })),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.INICIO]}>
        <Header />
        <Routes>
          <Route path={ROTAS.INICIO} element={<div>Home</div>} />
          <Route path={ROTAS.JOGO} element={<div>Página do Jogo Hades</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Notificações/i }));
    const abaPromocoes = await screen.findByRole('tab', { name: /Promoções/i });
    fireEvent.click(abaPromocoes);

    expect(await screen.findByText('Hades')).toBeInTheDocument();
    expect(screen.getByText('-60%')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Hades'));
    expect(await screen.findByText('Página do Jogo Hades')).toBeInTheDocument();
  });
});
