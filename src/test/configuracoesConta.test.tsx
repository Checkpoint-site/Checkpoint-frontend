import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PaginaConfiguracoes } from '@pages/index';
import { ROTAS } from '@shared/config';
import { decodificarPayloadToken, obterToken, removerToken, salvarToken } from '@shared/lib';

function criarTokenJwt(payload: Record<string, unknown>): string {
  const codificar = (valor: string) =>
    btoa(valor).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${codificar(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${codificar(
    unescape(encodeURIComponent(JSON.stringify(payload)))
  )}.assinatura`;
}

const TOKEN_ATUAL = criarTokenJwt({
  sub: '15',
  email: 'lucas@checkpoint.gg',
  unique_name: 'Lucas Pereira',
  role: 'Regular',
});

const TOKEN_EMAIL_NOVO = criarTokenJwt({
  sub: '15',
  email: 'lucas.novo@checkpoint.gg',
  unique_name: 'Lucas Pereira',
  role: 'Regular',
});

interface ChamadaFetch {
  url: string;
  metodo: string;
  corpo: unknown;
}

function mockarBackend(
  responder: (chamada: ChamadaFetch) => Response | undefined
): ChamadaFetch[] {
  const chamadas: ChamadaFetch[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const chamada: ChamadaFetch = {
      url: String(input),
      metodo: (init?.method || 'GET').toUpperCase(),
      corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    chamadas.push(chamada);

    if (chamada.url.includes('/moderacao/solicitacoes/minha')) {
      return new Response(null, { status: 204 });
    }
    return responder(chamada) ?? new Response(JSON.stringify({}), { status: 404 });
  });
  return chamadas;
}

function erroBackend(mensagem: string, status = 400): Response {
  return new Response(JSON.stringify({ error: mensagem, statusCode: status }), { status });
}

function renderizarConfiguracoes() {
  render(
    <MemoryRouter initialEntries={[ROTAS.CONFIGURACOES]}>
      <Routes>
        <Route path={ROTAS.CONFIGURACOES} element={<PaginaConfiguracoes />} />
        <Route path={ROTAS.INICIO} element={<p>Vitrine inicial</p>} />
      </Routes>
    </MemoryRouter>
  );
}

function abrirPainel(titulo: RegExp) {
  const botao = screen.getByRole('button', { name: titulo });
  expect(botao).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(botao);
  expect(botao).toHaveAttribute('aria-expanded', 'true');
}

function preencher(rotulo: RegExp, valor: string, escopo: HTMLElement = document.body) {
  fireEvent.change(within(escopo).getByLabelText(rotulo), { target: { value: valor } });
}

describe('Configurações da conta: senha, e-mail e exclusão', () => {
  beforeEach(() => {
    removerToken();
    vi.restoreAllMocks();
    salvarToken(TOKEN_ATUAL);
  });

  it('libera as seções de Segurança e Conta sem o selo "Em breve"', () => {
    mockarBackend(() => undefined);
    renderizarConfiguracoes();

    expect(screen.queryByText('Em breve')).not.toBeInTheDocument();
  });

  it('mostra a foto de perfil da conta vinda de /usuarios/me', async () => {
    mockarBackend((c) =>
      c.url.endsWith('/usuarios/me')
        ? new Response(
            JSON.stringify({ nome: 'Lucas Pereira', fotoPerfil: '/api/v1/usuarios/15/foto?v=1' }),
            { status: 200 }
          )
        : undefined
    );
    renderizarConfiguracoes();

    await waitFor(() =>
      expect(screen.getByAltText('Avatar da conta')).toHaveAttribute(
        'src',
        expect.stringContaining('/usuarios/15/foto?v=1')
      )
    );
  });

  it('mantém os painéis fechados até clicar na seta', () => {
    mockarBackend(() => undefined);
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));

    expect(screen.queryByRole('form', { name: 'Alterar senha' })).not.toBeInTheDocument();
    abrirPainel(/^Alterar senha/i);
    expect(screen.getByRole('form', { name: 'Alterar senha' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Solicitar troca de e-mail' })).not.toBeInTheDocument();
  });

  it('mostra e esconde a senha ao clicar no olho', () => {
    mockarBackend(() => undefined);
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));
    abrirPainel(/^Alterar senha/i);

    const form = screen.getByRole('form', { name: 'Alterar senha' });
    const campo = within(form).getByLabelText(/^Senha atual$/i);
    expect(campo).toHaveAttribute('type', 'password');

    fireEvent.click(within(form).getAllByRole('button', { name: 'Mostrar senha' })[0]);
    expect(campo).toHaveAttribute('type', 'text');

    fireEvent.click(within(form).getByRole('button', { name: 'Ocultar senha' }));
    expect(campo).toHaveAttribute('type', 'password');
  });

  it('altera a senha enviando a senha atual e a nova para PUT /conta/senha', async () => {
    const chamadas = mockarBackend((c) =>
      c.url.endsWith('/conta/senha') && c.metodo === 'PUT'
        ? new Response(null, { status: 204 })
        : undefined
    );
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));
    abrirPainel(/^Alterar senha/i);

    const form = screen.getByRole('form', { name: 'Alterar senha' });
    preencher(/^Senha atual$/i, 'senha-antiga', form);
    preencher(/^Nova senha$/i, 'senha-nova', form);
    preencher(/Confirmar nova senha/i, 'senha-nova', form);
    fireEvent.click(within(form).getByRole('button', { name: /Salvar nova senha/i }));

    expect(await within(form).findByText(/Senha alterada com sucesso/i)).toBeInTheDocument();
    const chamada = chamadas.find((c) => c.url.endsWith('/conta/senha'));
    expect(chamada?.corpo).toEqual({ senhaAtual: 'senha-antiga', novaSenha: 'senha-nova' });
  });

  it('não envia a troca de senha quando a confirmação não confere', () => {
    const chamadas = mockarBackend(() => undefined);
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));
    abrirPainel(/^Alterar senha/i);

    const form = screen.getByRole('form', { name: 'Alterar senha' });
    preencher(/^Senha atual$/i, 'senha-antiga', form);
    preencher(/^Nova senha$/i, 'senha-nova', form);
    preencher(/Confirmar nova senha/i, 'outra-coisa', form);
    fireEvent.click(within(form).getByRole('button', { name: /Salvar nova senha/i }));

    expect(within(form).getByRole('alert')).toHaveTextContent(/confirmação não confere/i);
    expect(chamadas.some((c) => c.url.endsWith('/conta/senha'))).toBe(false);
  });

  it('mostra o erro do backend quando a senha atual está incorreta, sem deslogar', async () => {
    mockarBackend((c) =>
      c.url.endsWith('/conta/senha') ? erroBackend('A senha atual está incorreta.') : undefined
    );
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));
    abrirPainel(/^Alterar senha/i);

    const form = screen.getByRole('form', { name: 'Alterar senha' });
    preencher(/^Senha atual$/i, 'errada', form);
    preencher(/^Nova senha$/i, 'senha-nova', form);
    preencher(/Confirmar nova senha/i, 'senha-nova', form);
    fireEvent.click(within(form).getByRole('button', { name: /Salvar nova senha/i }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('A senha atual está incorreta.');
    expect(obterToken()).toBe(TOKEN_ATUAL);
  });

  it('troca o e-mail em duas etapas: código no novo e-mail e confirmação', async () => {
    const chamadas = mockarBackend((c) => {
      if (c.url.endsWith('/conta/email/solicitar-codigo')) {
        return new Response(
          JSON.stringify({ mensagem: 'Enviamos um código de confirmação para o novo e-mail.' }),
          { status: 200 }
        );
      }
      if (c.url.endsWith('/conta/email') && c.metodo === 'PUT') {
        return new Response(
          JSON.stringify({ email: 'lucas.novo@checkpoint.gg', token: TOKEN_EMAIL_NOVO }),
          { status: 200 }
        );
      }
      return undefined;
    });
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e senha/i }));
    abrirPainel(/^Alterar e-mail/i);

    const formSolicitar = screen.getByRole('form', { name: 'Solicitar troca de e-mail' });
    preencher(/Novo e-mail/i, 'lucas.novo@checkpoint.gg', formSolicitar);
    preencher(/Senha atual/i, 'senha-atual', formSolicitar);
    fireEvent.click(within(formSolicitar).getByRole('button', { name: /Enviar código/i }));

    const formConfirmar = await screen.findByRole('form', { name: 'Confirmar troca de e-mail' });
    expect(chamadas.find((c) => c.url.endsWith('/solicitar-codigo'))?.corpo).toEqual({
      novoEmail: 'lucas.novo@checkpoint.gg',
      senhaAtual: 'senha-atual',
    });

    preencher(/Código de verificação/i, '123456', formConfirmar);
    fireEvent.click(within(formConfirmar).getByRole('button', { name: /Confirmar novo e-mail/i }));

    expect(
      await screen.findByText(/E-mail alterado para lucas.novo@checkpoint.gg/i)
    ).toBeInTheDocument();
    expect(chamadas.find((c) => c.url.endsWith('/conta/email'))?.corpo).toEqual({
      novoEmail: 'lucas.novo@checkpoint.gg',
      codigo: '123456',
    });
    expect(decodificarPayloadToken()?.email).toBe('lucas.novo@checkpoint.gg');
    await waitFor(() =>
      expect(screen.getAllByText('lucas.novo@checkpoint.gg').length).toBeGreaterThan(0)
    );
  });

  it('abre a confirmação de exclusão e cancela sem chamar o backend', () => {
    const chamadas = mockarBackend(() => undefined);
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Conta e exclusão/i }));
    abrirPainel(/^Excluir conta/i);

    fireEvent.click(screen.getByRole('button', { name: /Excluir minha conta/i }));
    const dialogo = screen.getByRole('alertdialog');
    expect(
      within(dialogo).getByRole('heading', { name: /Tem certeza que quer excluir sua conta\?/i })
    ).toBeInTheDocument();
    expect(dialogo).toHaveTextContent(/perder todos os seus dados/i);

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(chamadas.some((c) => c.url.endsWith('/conta'))).toBe(false);
    expect(obterToken()).toBe(TOKEN_ATUAL);
  });

  it('exclui a conta com a senha, encerra a sessão e volta para o início', async () => {
    const chamadas = mockarBackend((c) =>
      c.url.endsWith('/conta') && c.metodo === 'DELETE'
        ? new Response(null, { status: 204 })
        : undefined
    );
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Conta e exclusão/i }));
    abrirPainel(/^Excluir conta/i);
    fireEvent.click(screen.getByRole('button', { name: /Excluir minha conta/i }));

    const dialogo = screen.getByRole('alertdialog');
    preencher(/Digite sua senha/i, 'minha-senha', dialogo);
    fireEvent.click(within(dialogo).getByRole('button', { name: /Sim, excluir minha conta/i }));

    expect(await screen.findByText('Vitrine inicial')).toBeInTheDocument();
    expect(chamadas.find((c) => c.metodo === 'DELETE')?.corpo).toEqual({ senha: 'minha-senha' });
    expect(obterToken()).toBeNull();
  });

  it('mantém a sessão e mostra o erro quando a senha da exclusão está errada', async () => {
    mockarBackend((c) =>
      c.metodo === 'DELETE' ? erroBackend('A senha atual está incorreta.') : undefined
    );
    renderizarConfiguracoes();
    fireEvent.click(screen.getByRole('button', { name: /Conta e exclusão/i }));
    abrirPainel(/^Excluir conta/i);
    fireEvent.click(screen.getByRole('button', { name: /Excluir minha conta/i }));

    const dialogo = screen.getByRole('alertdialog');
    preencher(/Digite sua senha/i, 'errada', dialogo);
    fireEvent.click(within(dialogo).getByRole('button', { name: /Sim, excluir minha conta/i }));

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('A senha atual está incorreta.');
    expect(obterToken()).toBe(TOKEN_ATUAL);
  });
});
