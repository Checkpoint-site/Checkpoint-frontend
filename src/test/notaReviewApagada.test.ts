import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import {
  limparBibliotecaLocal,
  obterIdCanonicoJogo,
  sincronizarBibliotecaComBackend,
  useBibliotecaFogueira,
} from '@entities/index';
import { removerToken, salvarToken } from '@shared/lib';

const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3IiwiZW1haWwiOiJhdXRvckBjaGVja3BvaW50LmdnIn0.assinatura';

const REGISTRO_COM_REVIEW = {
  idJogo: 43,
  steamAppId: 1085510,
  jogoTitulo: 'Garfield Kart',
  jogoCapaUrl: 'https://steam/garfield.jpg',
  jogoAno: 2019,
  desenvolvedora: 'Artefacts',
  generos: [],
  notaMediaJogo: 5,
  totalAvaliacoesJogo: 1,
  status: 'zerado',
  jogado: true,
  queroJogar: false,
  favorito: false,
  nota: 5,
  tags: [],
  idPostReview: 300,
  comentario: 'Melhor jogo de kart',
  contemSpoiler: false,
  atualizadoEm: '2026-11-29T12:00:00Z',
};

function mockarBiblioteca(registros: unknown[]) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    new Response(
      JSON.stringify({
        idUsuario: 7,
        resumo: { jogados: registros.length, queroJogar: 0, favoritos: 0, reviews: 0 },
        registros,
        reviewsUsuario: [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  );
}

describe('Nota de review apagada não fica no cache local', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    removerToken();
    limparBibliotecaLocal();
    salvarToken(TOKEN);
  });

  it('remove nota e texto quando a review some do backend', async () => {
    const jogoId = obterIdCanonicoJogo(REGISTRO_COM_REVIEW.steamAppId);

    mockarBiblioteca([REGISTRO_COM_REVIEW]);
    await act(() => sincronizarBibliotecaComBackend());
    const { result } = renderHook(() => useBibliotecaFogueira());
    expect(result.current.registros[jogoId]?.nota).toBe(5);

    vi.restoreAllMocks();
    mockarBiblioteca([]);
    await act(() => sincronizarBibliotecaComBackend());

    await waitFor(() => expect(result.current.registros[jogoId]?.nota).toBeUndefined());
    expect(result.current.registros[jogoId]?.comentario).toBeUndefined();
    expect(result.current.registros[jogoId]?.idPostReview).toBeUndefined();
  });

  it('usa a nota que o backend devolve sem a review (registro mantido como jogado)', async () => {
    const jogoId = obterIdCanonicoJogo(REGISTRO_COM_REVIEW.steamAppId);

    mockarBiblioteca([REGISTRO_COM_REVIEW]);
    await act(() => sincronizarBibliotecaComBackend());

    vi.restoreAllMocks();
    mockarBiblioteca([
      { ...REGISTRO_COM_REVIEW, nota: null, idPostReview: null, comentario: null },
    ]);
    await act(() => sincronizarBibliotecaComBackend());

    const { result } = renderHook(() => useBibliotecaFogueira());
    await waitFor(() => expect(result.current.registros[jogoId]?.nota).toBeFalsy());
    expect(result.current.registros[jogoId]?.jogado).toBe(true);
  });
});
