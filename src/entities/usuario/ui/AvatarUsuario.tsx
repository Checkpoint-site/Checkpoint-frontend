import React, { useState } from 'react';
import { cn } from '@shared/lib';
import { URL_AVATAR_ANONIMO } from '@shared/ui';

export interface AvatarUsuarioProps {
  nome: string;
  fotoUrl?: string | null;
  tamanho?: number;
  className?: string;
}

export const AvatarUsuario: React.FC<AvatarUsuarioProps> = ({
  nome,
  fotoUrl,
  tamanho = 36,
  className,
}) => {
  const [falhou, setFalhou] = useState(false);
  const src = !fotoUrl || falhou ? URL_AVATAR_ANONIMO : fotoUrl;

  return (
    <img
      src={src}
      alt={nome}
      width={tamanho}
      height={tamanho}
      onError={() => setFalhou(true)}
      style={{ width: tamanho, height: tamanho }}
      className={cn(
        'shrink-0 rounded-full object-cover border border-night-700 bg-night-800',
        className
      )}
    />
  );
};
