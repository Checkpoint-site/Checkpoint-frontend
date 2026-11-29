import React from 'react';
import { CapaVerticalJogo, type JogoResumo } from '@entities/index';

interface CapaJogoEstilizadaProps {
  jogo: Pick<
    JogoResumo,
    | 'titulo'
    | 'ano'
    | 'desenvolvedora'
    | 'capaUrl'
    | 'corPrimaria'
    | 'corSecundaria'
    | 'corAcento'
    | 'emblema'
  > & {
    steamAppId?: number;
  };
  compacta?: boolean;
  className?: string;
}

export const CapaJogoEstilizada: React.FC<CapaJogoEstilizadaProps> = ({
  jogo,
  compacta = false,
  className,
}) => {
  return (
    <CapaVerticalJogo
      titulo={jogo.titulo}
      ano={jogo.ano}
      steamAppId={jogo.steamAppId}
      capaUrl={jogo.capaUrl}
      compacta={compacta}
      className={className}
    />
  );
};
