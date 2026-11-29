import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { limparBibliotecaLocal } from '@entities/index';
import { HomePage, PaginaPerfil, PaginaPerfilPublico } from '@pages/index';
import { ROTAS } from '@shared/config';
import { removerToken, salvarDadosCustomizadosPerfil, salvarToken } from '@shared/lib';

const TOKEN_PERFIL =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3IiwiZW1haWwiOiJicmlub0BjaGVja3BvaW50LmdnIiwidW5pcXVlX25hbWUiOiJCcnVubyBEaW5peiJ9.assinatura';

describe('PaginaPerfil — Dados reais sem templates fictícios', () => {
  beforeEach(() => {
    removerToken();
    limparBibliotecaLocal();
    vi.restoreAllMocks();
  });

  it('exibe contadores zerados e estados vazios reais quando o usuário ainda não tem jogos ou avaliações', async () => {
    salvarToken(TOKEN_PERFIL);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/estantes/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            favoritos: {
              idCatalogo: 1,
              exibirNoTopoPerfil: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
            pretendeJogar: {
              idCatalogo: 2,
              nivelPrioridade: 1,
              notificarEmPromocao: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/diario/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            resumo: {
              jogados: 0,
              queroJogar: 0,
              favoritos: 0,
              reviews: 0,
              mediaFogueirasUsuario: 0,
            },
            registros: [],
            reviewsUsuario: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.PERFIL]}>
        <Routes>
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /Bruno Diniz/i })
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/brino@checkpoint\.gg/i)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/0 avaliações/i)).toBeInTheDocument();
    expect(screen.queryByText(/47 total/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Elden Ring/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cyberpunk 2077/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Baldur's Gate 3/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Nenhuma avaliação registrada ainda/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Nenhuma análise publicada ainda/i)
    ).toBeInTheDocument();

    const botaoSeguidores = screen.getByRole('button', { name: /0 seguidores/i });
    fireEvent.click(botaoSeguidores);
    expect(
      screen.getByRole('dialog', { name: /Conexões do perfil/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Nenhum seguidor ainda/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fechar conexões/i }));

    // Upload binário da foto de perfil no modal de edição
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/i }));
    expect(screen.queryByText(/URL da Foto de Perfil/i)).not.toBeInTheDocument();

    const inputArquivo = screen.getByLabelText(
      /Selecionar arquivo de foto de perfil/i
    );
    const arquivoFoto = new File(
      [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
      'avatar-fogueira.png',
      { type: 'image/png' }
    );
    fireEvent.change(inputArquivo, { target: { files: [arquivoFoto] } });

    expect(
      await screen.findByText(/Arquivo carregado: avatar-fogueira\.png/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));

    const avatarAtualizado = screen.getByAltText('Bruno Diniz');
    expect(avatarAtualizado.getAttribute('src')).toMatch(
      /^data:image\/png;base64,/
    );
  });

  it('hidrata histograma, favoritos, fila e análise publicada com os dados reais de /diario/me e /estantes/me', async () => {
    salvarToken(TOKEN_PERFIL);
    salvarDadosCustomizadosPerfil({
      fotoPerfil: 'data:image/png;base64,aGVsbG8=',
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/estantes/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            favoritos: {
              idCatalogo: 1,
              exibirNoTopoPerfil: true,
              totalJogos: 1,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [
                {
                  idJogo: 10,
                  steamAppId: 620,
                  nome: 'Portal 2',
                  imagemCapaUrl: 'https://steam/620.jpg',
                  anoLancamento: 2011,
                },
              ],
            },
            pretendeJogar: {
              idCatalogo: 2,
              nivelPrioridade: 1,
              notificarEmPromocao: true,
              totalJogos: 1,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [
                {
                  idJogo: 11,
                  steamAppId: 504230,
                  nome: 'Celeste',
                  imagemCapaUrl: 'https://steam/504230.jpg',
                  anoLancamento: 2018,
                  percentualDesconto: 75,
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/diario/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            resumo: {
              jogados: 1,
              queroJogar: 1,
              favoritos: 1,
              reviews: 1,
              mediaFogueirasUsuario: 4.5,
            },
            registros: [
              {
                idJogo: 10,
                steamAppId: 620,
                jogoTitulo: 'Portal 2',
                jogoCapaUrl: 'https://steam/620.jpg',
                jogoAno: 2011,
                desenvolvedora: 'Valve',
                generos: ['Aventura'],
                notaMediaJogo: 4.9,
                totalAvaliacoesJogo: 120,
                status: 'zerado',
                jogado: true,
                queroJogar: false,
                favorito: true,
                nota: 4.5,
                tags: ['Genial'],
                idPostReview: 88,
                comentario: 'Design de fases impecável.',
                contemSpoiler: false,
                atualizadoEm: '2026-11-28T15:00:00Z',
              },
            ],
            reviewsUsuario: [
              {
                idPost: 88,
                idUsuario: 7,
                autorNome: 'Bruno Diniz',
                autorHandle: '@brunodiniz',
                autorIniciais: 'BD',
                idJogo: 10,
                steamAppId: 620,
                jogoTitulo: 'Portal 2',
                jogoAno: 2011,
                jogoCapaUrl: 'https://steam/620.jpg',
                desenvolvedoraJogo: 'Valve',
                titulo: 'Portal 2',
                nota: 4.5,
                comentario: 'Design de fases impecável.',
                status: 'zerado',
                tags: ['Genial'],
                curtidas: 5,
                totalComentarios: 2,
                contemSpoiler: false,
                curtidaPeloUsuario: false,
                doUsuarioAtual: true,
                tempoAtras: 'há 1h',
                dataCriacao: '2026-11-28T15:00:00Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.PERFIL]}>
        <Routes>
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/1 avaliação/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Portal 2/i).length).toBeGreaterThan(0);
    expect(
      screen
        .getAllByAltText(/Capa de Portal 2/i)[0]
        .getAttribute('src')
    ).toContain('library_600x900_2x.jpg');
    expect(screen.getByText(/Design de fases impecável/i)).toBeInTheDocument();
    expect(
      screen.getByAltText(/Avatar de Bruno Diniz/i).getAttribute('src')
    ).toBe('data:image/png;base64,aGVsbG8=');
    expect(screen.getAllByText(/Celeste/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/-75% na Steam/i)).toBeInTheDocument();

    const navSecoes = screen.getByRole('navigation', { name: /Seções do perfil/i });
    fireEvent.click(
      Array.from(navSecoes.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Pretende Jogar')
      )!
    );
    expect(
      screen.getByRole('heading', { name: /Pretende Jogar \(1\)/i })
    ).toBeInTheDocument();
  });

  it('permite clicar no autor de uma review na Home com outra conta, abrir o perfil público e seguir o jogador', async () => {
    const TOKEN_OUTRA_CONTA =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5OSIsImVtYWlsIjoiY2FybGFAY2hlY2twb2ludC5nZyIsInVuaXF1ZV9uYW1lIjoiQ2FybGEifQ.assinatura';
    salvarToken(TOKEN_OUTRA_CONTA);

    const postDoBruno = {
      idPost: 101,
      idUsuario: 7,
      autorNome: 'bruno',
      autorHandle: '@bruno',
      autorIniciais: 'BR',
      idJogo: 12,
      steamAppId: 367520,
      jogoTitulo: 'Hollow Knight',
      jogoAno: 2017,
      jogoCapaUrl: 'https://steam/367520.jpg',
      desenvolvedoraJogo: 'Team Cherry',
      titulo: 'Hollow Knight',
      nota: 5.0,
      comentario: 'top',
      status: 'zerado',
      tags: ['História marcante'],
      curtidas: 2,
      totalComentarios: 0,
      contemSpoiler: false,
      curtidaPeloUsuario: false,
      doUsuarioAtual: false,
      tempoAtras: 'há 1 d',
      dataCriacao: '2026-11-27T18:00:00Z',
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/vitrine/home')) {
        return new Response(
          JSON.stringify({
            destaques: [
              {
                idJogo: 12,
                steamAppId: 367520,
                nome: 'Hollow Knight',
                descricao: 'Aventura subterrânea em Hallownest.',
                imagem: 'https://steam/367520.jpg',
                desenvolvedora: 'Team Cherry',
                publicadora: 'Team Cherry',
                anoLancamento: 2017,
                gratuito: false,
                emBreve: false,
                percentualDesconto: 0,
                pontuacaoCuradoria: 95,
                mediaFogueiras: 5.0,
                totalAvaliacoes: 1,
                generos: ['Indie'],
              },
            ],
            generosDisponiveis: [{ slug: 'todos', nome: 'Todos' }],
            secoes: [
              {
                id: 'reviews-comunidade',
                titulo: 'Na Fogueira Agora',
                subtitulo: 'O que a galera acabou de zerar e avaliar',
                tipo: 'REVIEWS',
                jogos: [],
                reviews: [postDoBruno],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/posts')) {
        return new Response(JSON.stringify([postDoBruno]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={[ROTAS.INICIO]}>
        <Routes>
          <Route path={ROTAS.INICIO} element={<HomePage />} />
          <Route path={ROTAS.PERFIL_USUARIO} element={<PaginaPerfilPublico />} />
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    const linkAutor = await screen.findByRole('link', {
      name: /Ver perfil de bruno/i,
    });
    fireEvent.click(linkAutor);

    expect(
      await screen.findByRole('heading', { level: 1, name: /bruno/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Editar Perfil/i })
    ).not.toBeInTheDocument();

    const botaoSeguir = screen.getByRole('button', { name: /Seguir/i });
    fireEvent.click(botaoSeguir);

    expect(
      await screen.findByRole('button', { name: /Seguindo/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /1 seguidor/i })
    ).toBeInTheDocument();
  });

  it('não vaza jogos, notas ou histograma da conta anterior ao sair e entrar em outra conta', async () => {
    const TOKEN_CLEITIN =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OCIsImVtYWlsIjoiY2xlaXRpbkBjaGVja3BvaW50LmdnIiwidW5pcXVlX25hbWUiOiJjbGVpdGluIn0.assinatura';

    let contaAtual: 'bruno' | 'cleitin' = 'bruno';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/estantes/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: contaAtual === 'bruno' ? 7 : 88,
            favoritos: {
              idCatalogo: 1,
              exibirNoTopoPerfil: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
            pretendeJogar: {
              idCatalogo: 2,
              nivelPrioridade: 1,
              notificarEmPromocao: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/diario/me')) {
        if (contaAtual === 'bruno') {
          return new Response(
            JSON.stringify({
              idUsuario: 7,
              resumo: {
                jogados: 1,
                queroJogar: 1,
                favoritos: 0,
                reviews: 0,
                mediaFogueirasUsuario: 5.0,
              },
              registros: [
                {
                  idJogo: 1,
                  steamAppId: 1245620,
                  jogoTitulo: 'Elden Ring',
                  jogoCapaUrl: 'https://steam/1245620.jpg',
                  jogoAno: 2022,
                  generos: ['RPG'],
                  jogado: true,
                  queroJogar: true,
                  favorito: false,
                  nota: 5,
                  status: 'zerado',
                  tags: [],
                  contemSpoiler: false,
                  atualizadoEm: '2026-11-28T15:00:00Z',
                },
              ],
              reviewsUsuario: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({
            idUsuario: 88,
            resumo: {
              jogados: 0,
              queroJogar: 0,
              favoritos: 0,
              reviews: 0,
              mediaFogueirasUsuario: 0,
            },
            registros: [],
            reviewsUsuario: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({}), { status: 404 });
    });

    // 1. Primeira conta loga e hidrata a biblioteca com Elden Ring (nota 5)
    salvarToken(TOKEN_PERFIL);
    const primeiraRender = render(
      <MemoryRouter initialEntries={[ROTAS.PERFIL]}>
        <Routes>
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /Bruno Diniz/i })
    ).toBeInTheDocument();
    expect(await screen.findByText(/1 avaliação/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Elden Ring/i).length).toBeGreaterThan(0);

    primeiraRender.unmount();

    // 2. Sai da primeira conta e entra na segunda conta (sem jogos/avaliações)
    removerToken();
    contaAtual = 'cleitin';
    salvarToken(TOKEN_CLEITIN);

    render(
      <MemoryRouter initialEntries={[ROTAS.PERFIL]}>
        <Routes>
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /cleitin/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/0 avaliações/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Nenhuma avaliação registrada ainda/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Elden Ring/i)).not.toBeInTheDocument();
  });

  it('envia foto binária via multipart FormData para PUT /usuarios/me/foto e atualiza URL servida pelo banco', async () => {
    salvarToken(TOKEN_PERFIL);
    let formDataRecebido: FormData | null = null;
    let bodyPerfilRecebido: string | null = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.includes('/usuarios/me/foto') && metodo === 'PUT') {
        formDataRecebido = init?.body as FormData;
        return new Response(
          JSON.stringify({ fotoPerfil: '/api/v1/usuarios/7/foto?v=123456' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/usuarios/me') && metodo === 'PUT') {
        bodyPerfilRecebido = String(init?.body ?? '');
        return new Response(
          JSON.stringify({
            id: 7,
            nome: 'Bruno Souls',
            handle: '@bruno_souls',
            email: 'brino@checkpoint.gg',
            fotoPerfil: null,
            biografiaGamer: 'Caçador de conquistas',
            quantidadeSeguidores: 0,
            quantidadeSeguindo: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/usuarios/me') && metodo === 'GET') {
        return new Response(
          JSON.stringify({
            id: 7,
            nome: 'Bruno Diniz',
            handle: '@bruno_diniz',
            email: 'brino@checkpoint.gg',
            fotoPerfil: null,
            biografiaGamer: '',
            quantidadeSeguidores: 0,
            quantidadeSeguindo: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/estantes/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            favoritos: {
              idCatalogo: 1,
              exibirNoTopoPerfil: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
            pretendeJogar: {
              idCatalogo: 2,
              nivelPrioridade: 1,
              notificarEmPromocao: true,
              totalJogos: 0,
              dataAtualizacao: '2026-11-28T10:00:00Z',
              jogos: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/diario/me')) {
        return new Response(
          JSON.stringify({
            idUsuario: 7,
            resumo: {
              jogados: 0,
              queroJogar: 0,
              favoritos: 0,
              reviews: 0,
              mediaFogueirasUsuario: 0,
            },
            registros: [],
            reviewsUsuario: [],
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
      <MemoryRouter initialEntries={[ROTAS.PERFIL]}>
        <Routes>
          <Route path={ROTAS.PERFIL} element={<PaginaPerfil />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /Bruno Diniz/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/i }));

    fireEvent.change(screen.getByPlaceholderText(/Seu nome ou gamertag/i), {
      target: { value: 'Bruno Souls' },
    });
    fireEvent.change(screen.getByLabelText(/Biografia Gamer/i), {
      target: { value: 'Caçador de conquistas' },
    });

    const inputArquivo = screen.getByLabelText(
      /Selecionar arquivo de foto de perfil/i
    );
    const arquivoFoto = new File(
      [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
      'avatar-banco.png',
      { type: 'image/png' }
    );
    fireEvent.change(inputArquivo, { target: { files: [arquivoFoto] } });

    await screen.findByText(/Arquivo carregado: avatar-banco\.png/i);
    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));

    await vi.waitFor(() => {
      const avatar = screen.getByAltText('Bruno Souls');
      expect(avatar.getAttribute('src')).toBe(
        '/api/v1/usuarios/7/foto?v=123456'
      );
    });

    expect(formDataRecebido).toBeInstanceOf(FormData);
    expect(formDataRecebido!.get('foto')).toBeInstanceOf(File);
    expect(bodyPerfilRecebido).toContain('Bruno Souls');
    expect(bodyPerfilRecebido).toContain('Caçador de conquistas');
  });
});
