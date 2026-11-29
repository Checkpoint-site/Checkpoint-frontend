import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PaginaConfiguracoes } from '@pages/index';
import { Header } from '@widgets/index';
import { ROTAS } from '@shared/config';
import { removerToken, salvarToken } from '@shared/lib';
import type { SolicitacaoModeradorResponseDto } from '@shared/api';

function criarTokenJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const body = btoa(
    unescape(encodeURIComponent(JSON.stringify(payload)))
  )
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.assinatura`;
}

const TOKEN_REGULAR = criarTokenJwt({
  sub: '15',
  email: 'lucas@checkpoint.gg',
  unique_name: 'Lucas Pereira',
  role: 'Regular',
});

const TOKEN_MODERADOR = criarTokenJwt({
  sub: '2',
  email: 'bruno@checkpoint.gg',
  unique_name: 'Bruno Diniz',
  role: 'Moderador',
});

const TOKEN_ADMIN = criarTokenJwt({
  sub: '1',
  email: 'admin@checkpoint.gg',
  unique_name: 'Admin Checkpoint',
  role: 'Admin',
});

function criarSolicitacaoDto(
  parcial: Partial<SolicitacaoModeradorResponseDto> = {}
): SolicitacaoModeradorResponseDto {
  return {
    id: 101,
    idUsuarioSolicitante: 15,
    nomeSolicitante: 'Lucas Pereira',
    emailSolicitante: 'lucas@checkpoint.gg',
    motivo: 'Acompanho a comunidade diariamente e quero ajudar a moderar spoilers.',
    status: 'Pendente',
    idPrimeiroAprovador: null,
    nomePrimeiroAprovador: null,
    dataPrimeiraAprovacao: null,
    idSegundoAprovador: null,
    nomeSegundoAprovador: null,
    dataSegundaAprovacao: null,
    idAvaliadorRecusa: null,
    motivoRecusa: null,
    dataCriacao: '2026-11-29T12:00:00Z',
    dataAtualizacao: '2026-11-29T12:00:00Z',
    ...parcial,
  };
}

describe('Página de Configurações e Solicitação de Moderador', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('navega do Menu Hambúrguer para /configuracoes ao clicar em Configurações', async () => {
    salvarToken(TOKEN_REGULAR);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/moderacao/solicitacoes/minha')) {
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.INICIO]}>
        <Header />
        <Routes>
          <Route path={ROTAS.INICIO} element={<div>Tela Inicial</div>} />
          <Route path={ROTAS.CONFIGURACOES} element={<PaginaConfiguracoes />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Abrir menu/i }));
    const dialogoMenu = screen.getByRole('dialog', { name: /Menu da conta/i });
    const botaoConfig = within(dialogoMenu).getByRole('button', {
      name: /Configurações/i,
    });
    fireEvent.click(botaoConfig);

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: /Solicitar para ser moderador/i,
      })
    ).toBeInTheDocument();
  });

  it('valida motivo curto (< 10 caracteres) e envia POST /api/v1/moderacao/solicitacoes corretamente', async () => {
    salvarToken(TOKEN_REGULAR);

    const chamadasPost: Array<{ url: string; body: string }> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/moderacao/solicitacoes/minha') && metodo === 'GET') {
        return new Response(null, { status: 204 });
      }

      if (url.endsWith('/moderacao/solicitacoes') && metodo === 'POST') {
        const bodyTexto = String(init?.body ?? '');
        chamadasPost.push({ url, body: bodyTexto });
        const parsed = JSON.parse(bodyTexto) as { motivo: string };
        return new Response(
          JSON.stringify(criarSolicitacaoDto({ motivo: parsed.motivo })),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    const campoMotivo = await screen.findByLabelText(
      /Por que você gostaria de ser moderador/i
    );

    fireEvent.change(campoMotivo, { target: { value: 'curto' } });
    fireEvent.click(
      screen.getByRole('button', { name: /Enviar solicitação/i })
    );

    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(/pelo menos 10 caracteres/i);
    expect(chamadasPost).toHaveLength(0);

    const motivoValido =
      'Jogo todos os dias e quero ajudar a comunidade mantendo as reviews sem spoilers.';
    fireEvent.change(campoMotivo, { target: { value: motivoValido } });
    fireEvent.click(
      screen.getByRole('button', { name: /Enviar solicitação/i })
    );

    expect(
      await screen.findByText(/Seu pedido está em análise/i)
    ).toBeInTheDocument();
    expect(screen.getByText(motivoValido)).toBeInTheDocument();
    expect(chamadasPost).toHaveLength(1);
    expect(JSON.parse(chamadasPost[0].body)).toEqual({ motivo: motivoValido });
  });

  it('permite cancelar uma solicitação Pendente após confirmação e reexibe o formulário', async () => {
    salvarToken(TOKEN_REGULAR);

    const chamadasCancelar: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/moderacao/solicitacoes/minha') && metodo === 'GET') {
        return new Response(JSON.stringify(criarSolicitacaoDto()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/moderacao/solicitacoes/101/cancelar') && metodo === 'POST') {
        chamadasCancelar.push(url);
        return new Response(
          JSON.stringify(criarSolicitacaoDto({ status: 'Cancelada' })),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Seu pedido está em análise/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Cancelar solicitação/i })
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Confirmar cancelamento/i })
    );

    await waitFor(() => {
      expect(chamadasCancelar).toHaveLength(1);
    });

    expect(
      await screen.findByLabelText(/Por que você gostaria de ser moderador/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Sua solicitação foi cancelada/i)
    ).toBeInTheDocument();
  });

  it('exibe progresso da 1ª aprovação em AguardandoSegundaAprovacao e bloqueia cancelamento', async () => {
    salvarToken(TOKEN_REGULAR);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/moderacao/solicitacoes/minha')) {
        return new Response(
          JSON.stringify(
            criarSolicitacaoDto({
              status: 'AguardandoSegundaAprovacao',
              idPrimeiroAprovador: 2,
              nomePrimeiroAprovador: 'Bruno Diniz',
              dataPrimeiraAprovacao: '2026-11-29T13:15:00Z',
            })
          ),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Aguardando 2ª aprovação/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Aprovada por Bruno Diniz/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Cancelar solicitação/i })
    ).not.toBeInTheDocument();
  });

  it('exibe motivo da recusa anterior e permite enviar nova solicitação', async () => {
    salvarToken(TOKEN_REGULAR);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/moderacao/solicitacoes/minha')) {
        return new Response(
          JSON.stringify(
            criarSolicitacaoDto({
              status: 'Recusada',
              idAvaliadorRecusa: 2,
              motivoRecusa: 'Participe um pouco mais das reviews antes de tentar novamente.',
            })
          ),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Última solicitação recusada/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Participe um pouco mais das reviews antes de tentar novamente\./i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Por que você gostaria de ser moderador/i)
    ).toBeInTheDocument();
  });

  it('exibe fila de avaliação para Moderador, impede dupla aprovação do mesmo moderador e permite aprovar ou recusar', async () => {
    salvarToken(TOKEN_MODERADOR);

    const chamadasAprovar: string[] = [];
    const chamadasRecusar: Array<{ url: string; body: string }> = [];

    const solicitacaoPendente = criarSolicitacaoDto({
      id: 201,
      idUsuarioSolicitante: 15,
      nomeSolicitante: 'Lucas Pereira',
      status: 'Pendente',
    });

    const solicitacaoJaAprovadaPorMim = criarSolicitacaoDto({
      id: 202,
      idUsuarioSolicitante: 18,
      nomeSolicitante: 'Marina Silva',
      emailSolicitante: 'marina@checkpoint.gg',
      status: 'AguardandoSegundaAprovacao',
      idPrimeiroAprovador: 2,
      nomePrimeiroAprovador: 'Bruno Diniz',
      dataPrimeiraAprovacao: '2026-11-29T10:00:00Z',
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.endsWith('/moderacao/solicitacoes') && metodo === 'GET') {
        return new Response(
          JSON.stringify([solicitacaoPendente, solicitacaoJaAprovadaPorMim]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/moderacao/solicitacoes/201/aprovar') && metodo === 'POST') {
        chamadasAprovar.push(url);
        return new Response(
          JSON.stringify({
            ...solicitacaoPendente,
            status: 'AguardandoSegundaAprovacao',
            idPrimeiroAprovador: 2,
            nomePrimeiroAprovador: 'Bruno Diniz',
            dataPrimeiraAprovacao: '2026-11-29T14:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/moderacao/solicitacoes/201/recusar') && metodo === 'POST') {
        chamadasRecusar.push({ url, body: String(init?.body ?? '') });
        return new Response(
          JSON.stringify({
            ...solicitacaoPendente,
            status: 'Recusada',
            motivoRecusa: 'Perfil ainda muito recente na comunidade.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Você já possui perfil de Moderador/i)
    ).toBeInTheDocument();
    expect(await screen.findByText('Lucas Pereira')).toBeInTheDocument();
    expect(screen.getByText('Marina Silva')).toBeInTheDocument();

    // Marina já foi aprovada por Bruno (id 2), então deve exibir o aviso de 1ª aprovação
    expect(
      screen.getByText(/Você já registrou a 1ª aprovação/i)
    ).toBeInTheDocument();

    // Aprova a solicitação #201 de Lucas
    fireEvent.click(screen.getByRole('button', { name: /^Aprovar$/i }));

    await waitFor(() => {
      expect(chamadasAprovar).toHaveLength(1);
    });
    expect(
      await screen.findByText(/1ª aprovação registrada para Lucas Pereira/i)
    ).toBeInTheDocument();
    expect(chamadasRecusar).toHaveLength(0);
  });

  it('permite ao Admin recusar solicitação com validação de motivo (>= 5 caracteres)', async () => {
    salvarToken(TOKEN_ADMIN);

    const chamadasRecusar: Array<{ url: string; motivo: string }> = [];
    const pendente = criarSolicitacaoDto({ id: 301 });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.endsWith('/moderacao/solicitacoes') && metodo === 'GET') {
        return new Response(JSON.stringify([pendente]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/moderacao/solicitacoes/301/recusar') && metodo === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as { motivo: string };
        chamadasRecusar.push({ url, motivo: parsed.motivo });
        return new Response(
          JSON.stringify({
            ...pendente,
            status: 'Recusada',
            motivoRecusa: parsed.motivo,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('button', { name: /Aprovar \(Admin\)/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Recusar$/i }));
    const campoRecusa = screen.getByLabelText(/Motivo da recusa/i);

    fireEvent.change(campoRecusa, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar recusa/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/pelo menos 5 caracteres/i);
    expect(chamadasRecusar).toHaveLength(0);

    fireEvent.change(campoRecusa, {
      target: { value: 'Ainda sem histórico suficiente de participação.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar recusa/i }));

    await waitFor(() => {
      expect(chamadasRecusar).toHaveLength(1);
    });
    expect(chamadasRecusar[0].motivo).toBe(
      'Ainda sem histórico suficiente de participação.'
    );
  });

  it('alterna entre as seções de Configurações (Moderação, Segurança e Conta)', async () => {
    salvarToken(TOKEN_REGULAR);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/moderacao/solicitacoes/minha')) {
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: /Solicitar para ser moderador/i,
      })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Segurança e senha/i })
    );
    expect(
      screen.getByRole('heading', { level: 2, name: /Segurança e senha/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Conta e exclusão/i })
    );
    expect(
      screen.getByRole('heading', { level: 2, name: /Conta e exclusão/i })
    ).toBeInTheDocument();
  });
});
