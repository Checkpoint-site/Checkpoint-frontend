import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BarraPesquisaExpansivel } from '@features/pesquisa';

const respostaUsuarios = (usuarios: unknown[]) =>
  new Response(
    JSON.stringify({
      termo: 'hollow',
      tipo: 'usuarios',
      totalJogos: 0,
      totalUsuarios: usuarios.length,
      jogos: [],
      usuarios,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );

const abrirModoJogadores = () => {
  render(
    <MemoryRouter>
      <BarraPesquisaExpansivel />
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('button', { name: /Abrir pesquisa/i }));
  // Seletor desktop (o mobile também é renderizado no jsdom, apenas oculto via CSS)
  fireEvent.click(screen.getAllByRole('tab', { name: /Jogadores/i })[0]);
  return screen.getAllByLabelText(/Buscar jogadores pelo nome/i)[0];
};

describe('Pesquisa de jogadores pelo nome', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('consulta GET /pesquisa?tipo=usuarios e linka o perfil pelo código público', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaUsuarios([
        {
          idUsuario: 7,
          codigo: 'k3J9xQ2mPa7v',
          nome: 'HollowFan',
          fotoPerfil: null,
          biografiaGamer: 'Caçador de bosses',
          quantidadeSeguidores: 1,
        },
      ])
    );

    fireEvent.change(abrirModoJogadores(), { target: { value: 'hollow' } });

    expect(await screen.findByText('HollowFan')).toBeInTheDocument();
    expect(screen.getByText('Caçador de bosses')).toBeInTheDocument();
    expect(screen.getByText(/1 seguidor$/)).toBeInTheDocument();

    const urlChamada = String(fetchMock.mock.calls[0][0]);
    expect(urlChamada).toContain('/pesquisa?');
    expect(urlChamada).toContain('termo=hollow');
    expect(urlChamada).toContain('tipo=usuarios');

    expect(screen.getByRole('link', { name: /HollowFan/i })).toHaveAttribute(
      'href',
      '/perfil/k3J9xQ2mPa7v'
    );
  });

  it('mostra estado vazio quando nenhum jogador é encontrado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => respostaUsuarios([]));

    fireEvent.change(abrirModoJogadores(), { target: { value: 'xyz' } });

    expect(await screen.findByText(/Nenhum jogador encontrado para/i)).toBeInTheDocument();
  });

  it('não quebra a tela quando o backend não envia o código público (exibe sem link)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaUsuarios([
        { idUsuario: 1, nome: 'bruno', fotoPerfil: null, biografiaGamer: null, quantidadeSeguidores: 1 },
      ])
    );

    fireEvent.change(abrirModoJogadores(), { target: { value: 'bruno' } });

    expect(await screen.findByText('bruno')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /bruno/i })).not.toBeInTheDocument();
  });
});
