import { useEffect, useState } from 'react';
import {
  EVENTO_MUDANCA_AUTENTICACAO,
  decodificarPayloadToken,
  possuiToken,
} from './armazenamentoToken';

export interface DadosCustomizadosPerfil {
  nome?: string;
  fotoPerfil?: string | null;
  biografiaGamer?: string;
}

export const EVENTO_PERFIL_ATUALIZADO = 'checkpoint:perfil-atualizado';
const PREFIXO_STORAGE_PERFIL = '@checkpoint:perfil_custom_v1:';

const memoriaPerfilFallback = new Map<string, string>();

function possuiLocalStorageReal(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.localStorage) &&
    typeof window.localStorage.getItem === 'function'
  );
}

function obterChaveStoragePerfil(): string {
  const payload = decodificarPayloadToken();
  const identificador =
    payload?.sub || payload?.nameid || payload?.email || 'anonimo';
  return `${PREFIXO_STORAGE_PERFIL}${identificador}`;
}

export function lerDadosCustomizadosPerfil(): DadosCustomizadosPerfil {
  try {
    const chave = obterChaveStoragePerfil();
    const bruto = possuiLocalStorageReal()
      ? window.localStorage.getItem(chave)
      : (memoriaPerfilFallback.get(chave) ?? null);
    if (!bruto) return {};
    return JSON.parse(bruto) as DadosCustomizadosPerfil;
  } catch {
    return {};
  }
}

export function salvarDadosCustomizadosPerfil(
  dados: DadosCustomizadosPerfil
): DadosCustomizadosPerfil {
  const atual = lerDadosCustomizadosPerfil();
  const proximo: DadosCustomizadosPerfil = {
    ...atual,
    ...dados,
  };

  try {
    const chave = obterChaveStoragePerfil();
    const serializado = JSON.stringify(proximo);
    if (possuiLocalStorageReal()) {
      window.localStorage.setItem(chave, serializado);
    } else {
      memoriaPerfilFallback.set(chave, serializado);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(EVENTO_PERFIL_ATUALIZADO));
    }
  } catch {
    // Ignora falhas de armazenamento local
  }

  return proximo;
}

export function usePerfilCustomizado(): DadosCustomizadosPerfil {
  const [perfil, setPerfil] = useState<DadosCustomizadosPerfil>(() =>
    possuiToken() ? lerDadosCustomizadosPerfil() : {}
  );

  useEffect(() => {
    const sincronizar = () => {
      setPerfil(possuiToken() ? lerDadosCustomizadosPerfil() : {});
    };

    sincronizar();
    window.addEventListener(EVENTO_PERFIL_ATUALIZADO, sincronizar);
    window.addEventListener(EVENTO_MUDANCA_AUTENTICACAO, sincronizar);
    window.addEventListener('storage', sincronizar);
    return () => {
      window.removeEventListener(EVENTO_PERFIL_ATUALIZADO, sincronizar);
      window.removeEventListener(EVENTO_MUDANCA_AUTENTICACAO, sincronizar);
      window.removeEventListener('storage', sincronizar);
    };
  }, []);

  return perfil;
}
