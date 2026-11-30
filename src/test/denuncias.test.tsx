import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BotaoDenunciar, PainelDenunciasModeracao } from '@features/denuncias';
import { PaginaConfiguracoes, PaginaPerfilPublico } from '@pages/index';
import { ROTAS } from '@shared/config';
import { removerToken, salvarToken } from '@shared/lib';
import type { DenunciaBackendDto } from '@shared/api';

function criarTokenJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const body = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.assinatura`;
}

const TOKEN_REGULAR = criarTokenJwt({
  sub: '10',
  email: 'lucas@checkpoint.gg',
  unique_name: 'Lucas',
  role: 'Regular',
});

const TOKEN_MODERADOR = criarTokenJwt({
  sub: '2',
  email: 'bruno@checkpoint.gg',
  unique_name: 'Bruno Mod',
  role: 'Moderador',
});

function criarDenunciaMock(
  parcial: Partial<DenunciaBackendDto> = {}
): DenunciaBackendDto {
  return {
    idDenuncia: 12,
    idUsuarioDenunciante: 10,
    nomeDenunciante: 'Lucas',
    codigoPublicoDenunciante: 'USR010',
    tipoAlvo: 'Post',
    idPost: 42,
    idComentario: null,
    idUsuarioAlvo: 20,
    nomeUsuarioAlvo: 'Jogador Alvo',
    codigoPublicoUsuarioAlvo: 'USR020',
    previaConteudoAlvo: 'Texto ofensivo sem marcação de spoiler',
    linkAlvo: '/review/42',
    categoria: 'OfensivoOuAssedio',
    descricao: 'Contém xingamentos direcionados a outros membros da comunidade.',
    status: 'Pendente',
    idAvaliador: null,
    nomeAvaliador: null,
    observacaoResolucao: null,
    tempoAtras: 'há 2 min',
    dataCriacao: '2026-11-30T15:00:00Z',
    dataResolucao: null,
    ...parcial,
  };
}

describe('Sistema de Denúncias (ModalDenuncia + PainelDenunciasModeracao)', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('valida descrição obrigatória (>= 10 caracteres) e envia POST /api/v1/denuncias', async () => {
    salvarToken(TOKEN_REGULAR);

    const payloadsEnviados: Array<Record<string, unknown>> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/denuncias') && init?.method === 'POST') {
        const corpo = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
        payloadsEnviados.push(corpo);
        return new Response(JSON.stringify(criarDenunciaMock()), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter>
        <BotaoDenunciar
          tipoAlvo="Post"
          idAlvo={42}
          descricaoAlvo="Review de Jogador Alvo sobre Portal 2"
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Denunciar review/i }));

    const campoDetalhes = screen.getByLabelText(/Detalhes da denúncia/i);
    fireEvent.change(campoDetalhes, { target: { value: 'curto' } });
    fireEvent.click(screen.getByRole('button', { name: /Enviar denúncia/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/pelo menos 10 caracteres/i);
    expect(payloadsEnviados).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Spoiler sem aviso/i }));
    fireEvent.change(campoDetalhes, {
      target: {
        value: 'Revelou o final secreto do jogo inteiro sem marcar spoiler.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar denúncia/i }));

    expect(
      await screen.findByText(/Denúncia enviada com sucesso/i)
    ).toBeInTheDocument();
    expect(payloadsEnviados).toHaveLength(1);
    expect(payloadsEnviados[0]).toEqual({
      tipoAlvo: 'Post',
      idAlvo: 42,
      categoria: 'SpoilerSemAviso',
      descricao: 'Revelou o final secreto do jogo inteiro sem marcar spoiler.',
    });
  });

  it('exibe erro amigável do backend quando o usuário tenta denunciar duplicado (409)', async () => {
    salvarToken(TOKEN_REGULAR);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input).endsWith('/denuncias') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            mensagem: 'Você já enviou uma denúncia para este conteúdo e ela está em análise.',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter>
        <BotaoDenunciar
          tipoAlvo="Usuario"
          idAlvo={20}
          rotulo="Denunciar jogador"
          variante="texto"
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Denunciar jogador/i }));
    expect(
      screen.queryByRole('button', { name: /Spoiler sem aviso/i })
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Detalhes da denúncia/i), {
      target: { value: 'Conta postando spam em várias páginas da comunidade.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar denúncia/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /já enviou uma denúncia para este conteúdo/i
    );
  });

  it('exibe fila de denúncias para Moderador e permite resolver removendo o conteúdo', async () => {
    salvarToken(TOKEN_MODERADOR);

    const chamadasResolver: Array<{ url: string; body: Record<string, unknown> }> = [];
    let pendentes = [criarDenunciaMock()];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/denuncias?status=Pendente') && metodo === 'GET') {
        return new Response(
          JSON.stringify({ totalPendentes: pendentes.length, itens: pendentes }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/denuncias/12/resolver') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        chamadasResolver.push({ url, body });
        pendentes = [];
        return new Response(
          JSON.stringify(criarDenunciaMock({ status: 'Resolvida', nomeAvaliador: 'Bruno Mod' })),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter>
        <PainelDenunciasModeracao />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/1 denúncia pendente aguardando análise/i)
    ).toBeInTheDocument();

    // Expande o painel de denúncias e clica em Resolver
    fireEvent.click(
      screen.getByRole('button', { name: /Denúncias da comunidade/i })
    );
    const botaoResolver = await screen.findByRole('button', { name: /^Resolver$/i });
    fireEvent.click(botaoResolver);

    fireEvent.click(
      screen.getByRole('button', { name: /Remover review e resolver/i })
    );
    fireEvent.change(screen.getByLabelText(/Observação/i), {
      target: { value: 'Review removida por violar regras de respeito.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar resolução/i }));

    await waitFor(() => {
      expect(chamadasResolver).toHaveLength(1);
    });
    expect(chamadasResolver[0].body).toEqual({
      acao: 'RemoverConteudo',
      observacao: 'Review removida por violar regras de respeito.',
    });
    expect(
      await screen.findByText(/Denúncia #12 marcada como resolvida/i)
    ).toBeInTheDocument();
  });

  it('permite descartar uma denúncia e integra o painel em PaginaConfiguracoes para Moderador', async () => {
    salvarToken(TOKEN_MODERADOR);

    const chamadasDescartar: Array<Record<string, unknown>> = [];
    let pendentes = [criarDenunciaMock({ idDenuncia: 33, tipoAlvo: 'Usuario', idPost: null, linkAlvo: '/perfil/USR020' })];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = init?.method ?? 'GET';

      if (url.includes('/denuncias?status=Pendente') && metodo === 'GET') {
        return new Response(
          JSON.stringify({ totalPendentes: pendentes.length, itens: pendentes }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/denuncias/33/descartar') && metodo === 'POST') {
        chamadasDescartar.push(
          JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        );
        pendentes = [];
        return new Response(
          JSON.stringify(criarDenunciaMock({ idDenuncia: 33, status: 'Descartada' })),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/moderacao/solicitacoes') && metodo === 'GET') {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
        <PaginaConfiguracoes />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Denúncias da comunidade/i)
    ).toBeInTheDocument();

    // Abre o painel expansível de denúncias se necessário
    const botaoDescartar =
      screen.queryByRole('button', { name: /^Descartar$/i }) ??
      (fireEvent.click(screen.getByRole('button', { name: /Denúncias da comunidade/i })),
      await screen.findByRole('button', { name: /^Descartar$/i }));

    fireEvent.click(botaoDescartar);
    fireEvent.change(screen.getByLabelText(/Observação/i), {
      target: { value: 'Não houve violação.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar descarte/i }));

    await waitFor(() => {
      expect(chamadasDescartar).toHaveLength(1);
    });
    expect(chamadasDescartar[0]).toEqual({ observacao: 'Não houve violação.' });
  });
});

describe('PaginaPerfilPublico — botão de denunciar jogador', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
    salvarToken(TOKEN_REGULAR);
  });

  function renderizarPerfil(tipoPerfil: 'Regular' | 'Moderador' | 'Admin') {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/usuarios/USR020')) {
        return new Response(
          JSON.stringify({
            id: 20,
            nome: 'Jogador Alvo',
            handle: '@jogadoralvo',
            codigo: 'USR020',
            tipoPerfil,
            seguidores: [],
            seguindo: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <MemoryRouter initialEntries={['/perfil/USR020']}>
        <Routes>
          <Route path={ROTAS.PERFIL_USUARIO} element={<PaginaPerfilPublico />} />
        </Routes>
      </MemoryRouter>
    );
  }

  it('mostra o botão para jogadores regulares', async () => {
    renderizarPerfil('Regular');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Jogador Alvo/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Denunciar jogador/i })).toBeInTheDocument();
  });

  it.each(['Moderador', 'Admin'] as const)(
    'esconde o botão no perfil de %s',
    async (tipoPerfil) => {
      renderizarPerfil(tipoPerfil);
      expect(
        await screen.findByRole('heading', { level: 1, name: /Jogador Alvo/i })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Denunciar jogador/i })
      ).not.toBeInTheDocument();
    }
  );
});
