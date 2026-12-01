import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FileiraJogadoresCompativeis, SeloCompatibilidade } from '@features/recomendacoes';
import { adaptarJogoResumoBackend, buscarJogoNoCatalogo } from '@entities/index';
import { CardJogo } from '@widgets/index';
import { removerToken, salvarToken } from '@shared/lib';
import type { JogoResumoBackendDto } from '@shared/api';

const responderJson = (corpo: unknown) =>
  new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const jogoBackend = (sobrescrever: Partial<JogoResumoBackendDto> = {}): JogoResumoBackendDto => ({
  idJogo: 1,
  steamAppId: 991001,
  nome: 'Jogo Recomendado',
  descricao: 'Sinopse',
  imagem: 'https://img/991001.jpg',
  desenvolvedora: 'Estúdio',
  publicadora: 'Editora',
  gratuito: false,
  emBreve: false,
  percentualDesconto: 0,
  pontuacaoCuradoria: 90,
  mediaFogueiras: 4.2,
  totalAvaliacoes: 3,
  generos: ['Indie'],
  ...sobrescrever,
});

describe('Recomendações', () => {
  beforeEach(() => {
    salvarToken('header.eyJzdWIiOiI5In0.assinatura');
  });

  afterEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('mostra o motivo da recomendação no card sem gravar o motivo no cache global do jogo', () => {
    const jogo = adaptarJogoResumoBackend(
      jogoBackend({ motivoRecomendacao: 'Porque você curtiu Hollow Knight' })
    );

    render(
      <MemoryRouter>
        <CardJogo
          jogo={jogo}
          aoAlternarJogado={() => {}}
          aoAlternarQueroJogar={() => {}}
          aoAbrirAvaliacao={() => {}}
        />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Porque você curtiu Hollow Knight/).length).toBeGreaterThan(0);
    expect(buscarJogoNoCatalogo(jogo.id)?.motivoRecomendacao).toBeUndefined();
  });

  it('lista jogadores com gosto parecido com percentual, rótulo e link pelo código público', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      responderJson([
        {
          idUsuario: 7,
          codigo: 'k3J9xQ2mPa7v',
          nomeUsuario: 'Ana',
          fotoPerfil: null,
          compatibilidade: 87,
          rotulo: 'Almas gêmeas na Fogueira',
          totalJogosEmComum: 6,
          jogosEmComum: [{ steamAppId: 367520, nome: 'Hollow Knight', imagem: 'https://img/hk.jpg' }],
        },
      ])
    );

    render(
      <MemoryRouter>
        <FileiraJogadoresCompativeis />
      </MemoryRouter>
    );

    const secao = await screen.findByRole('region', { name: /Jogadores com Gosto Parecido/i });
    expect(within(secao).getByText('87%')).toBeInTheDocument();
    expect(within(secao).getByText('Almas gêmeas na Fogueira')).toBeInTheDocument();
    expect(within(secao).getByText('6 jogos em comum')).toBeInTheDocument();
    expect(within(secao).getByRole('link')).toHaveAttribute('href', '/perfil/k3J9xQ2mPa7v');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/recomendacoes/jogadores-compativeis');
  });

  it('não renderiza nada nem chama a API quando o visitante não está logado', () => {
    removerToken();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    const { container } = render(
      <MemoryRouter>
        <FileiraJogadoresCompativeis />
        <SeloCompatibilidade idUsuario={7} nomeUsuario="Ana" />
      </MemoryRouter>
    );

    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('exibe a compatibilidade no perfil de outro jogador com os jogos em comum', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      responderJson({
        idUsuario: 7,
        compatibilidade: 58,
        rotulo: 'Alguns gostos em comum',
        totalJogosEmComum: 3,
        jogosEmComum: [
          { steamAppId: 367520, nome: 'Hollow Knight', imagem: 'https://img/hk.jpg' },
          { steamAppId: 1145360, nome: 'Hades', imagem: 'https://img/hades.jpg' },
        ],
      })
    );

    render(
      <MemoryRouter>
        <SeloCompatibilidade idUsuario={7} nomeUsuario="Ana" />
      </MemoryRouter>
    );

    expect(await screen.findByText('58%')).toBeInTheDocument();
    expect(screen.getByText('Alguns gostos em comum')).toBeInTheDocument();
    expect(screen.getByText('3 jogos em comum com Ana')).toBeInTheDocument();
    expect(screen.getByAltText('Hades')).toBeInTheDocument();
  });
});

describe('Recomendações — respostas inesperadas da API', () => {
  beforeEach(() => {
    salvarToken('header.eyJzdWIiOiI5In0.assinatura');
  });

  afterEach(() => {
    removerToken();
    vi.restoreAllMocks();
  });

  it('não quebra a página quando a compatibilidade ou os jogadores vêm em formato inesperado', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => responderJson([]));

    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter>
        <h1>Perfil do Jogador Alvo</h1>
        <SeloCompatibilidade idUsuario={20} nomeUsuario="Jogador Alvo" />
        <FileiraJogadoresCompativeis />
      </MemoryRouter>
    );

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await new Promise((resolver) => setTimeout(resolver, 20));

    // Se o selo quebrasse, o React desmontaria a árvore inteira e o resto do perfil sumiria.
    expect(screen.getByRole('heading', { name: 'Perfil do Jogador Alvo' })).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
  });

  it('descarta itens malformados e mantém os válidos', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      responderJson([
        { idUsuario: 'x' },
        null,
        {
          idUsuario: 3,
          codigo: 'ABC',
          nomeUsuario: 'Bia',
          compatibilidade: 140,
          rotulo: 'Gostos muito parecidos',
          totalJogosEmComum: 4,
        },
      ])
    );

    render(
      <MemoryRouter>
        <FileiraJogadoresCompativeis />
      </MemoryRouter>
    );

    expect(await screen.findByText('Bia')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
