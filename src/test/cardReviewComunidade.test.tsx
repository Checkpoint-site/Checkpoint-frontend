import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { ReviewComunidade } from '@entities/index';
import { CardReviewComunidade } from '@widgets/index';

const REVIEW: ReviewComunidade = {
  id: '1003',
  autorNome: 'Bruno',
  autorHandle: '@bruno',
  autorIniciais: 'BR',
  jogoId: 'steam-57690',
  jogoTitulo: 'LEGO Marvel Super Heroes',
  jogoAno: 2013,
  jogoCorPrimaria: '#111',
  jogoCorSecundaria: '#222',
  jogoCorAcento: '#f60',
  nota: 2,
  comentario: 'é melhor joga lego batman',
  curtidas: 1,
  tempoAtras: 'há 22 h',
};

const DestinoReview = () => {
  const local = useLocation();
  return (
    <p data-testid="destino">
      {local.pathname}
      {local.hash}
    </p>
  );
};

function renderizarCard(aoAlternarCurtida = vi.fn()) {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="/"
          element={
            <CardReviewComunidade
              review={REVIEW}
              curtida={false}
              aoAlternarCurtida={aoAlternarCurtida}
            />
          }
        />
        <Route path="/review/:id" element={<DestinoReview />} />
      </Routes>
    </MemoryRouter>
  );
  return aoAlternarCurtida;
}

describe('CardReviewComunidade — atalhos para a página da review', () => {
  it('abre a review ao clicar em qualquer área livre do card', () => {
    renderizarCard();

    fireEvent.click(screen.getByText(/é melhor joga lego batman/i));

    expect(screen.getByTestId('destino')).toHaveTextContent('/review/1003');
  });

  it('não navega ao curtir, apenas alterna a curtida', () => {
    const aoAlternarCurtida = renderizarCard();

    fireEvent.click(screen.getByRole('button', { pressed: false }));

    expect(aoAlternarCurtida).toHaveBeenCalledWith('1003');
    expect(screen.queryByTestId('destino')).not.toBeInTheDocument();
  });

  it('o botão Comentar leva direto ao campo de comentário (#comentar)', () => {
    renderizarCard();

    fireEvent.click(screen.getByRole('link', { name: /Comentar/i }));

    expect(screen.getByTestId('destino')).toHaveTextContent('/review/1003#comentar');
  });
});
