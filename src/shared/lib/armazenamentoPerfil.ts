import { useEffect, useState } from 'react';
import {
  EVENTO_MUDANCA_AUTENTICACAO,
  decodificarPayloadToken,
  possuiToken,
} from './armazenamentoToken';

export interface DadosCustomizadosPerfil {
  idUsuario?: string;
  handle?: string;
  nome?: string;
  fotoPerfil?: string | null;
  biografiaGamer?: string;
}

export interface RegistroConexaoLocal {
  seguidorId: string;
  seguidorNome: string;
  seguidorHandle: string;
  seguidorFoto?: string | null;
  alvoId: string;
  alvoNome: string;
  alvoHandle: string;
  alvoFoto?: string | null;
}

export const EVENTO_PERFIL_ATUALIZADO = 'checkpoint:perfil-atualizado';
const PREFIXO_STORAGE_PERFIL = '@checkpoint:perfil_custom_v1:';
const PREFIXO_STORAGE_HANDLE = '@checkpoint:perfil_handle_v1:';
const CHAVE_GRAFO_SEGUIDORES = '@checkpoint:grafo_seguidores_v1';

const memoriaPerfilFallback = new Map<string, string>();

function possuiLocalStorageReal(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.localStorage) &&
    typeof window.localStorage.getItem === 'function'
  );
}

function lerChaveBruta(chave: string): string | null {
  try {
    return possuiLocalStorageReal()
      ? window.localStorage.getItem(chave)
      : (memoriaPerfilFallback.get(chave) ?? null);
  } catch {
    return null;
  }
}

function gravarChaveBruta(chave: string, valor: string): void {
  try {
    if (possuiLocalStorageReal()) {
      window.localStorage.setItem(chave, valor);
    } else {
      memoriaPerfilFallback.set(chave, valor);
    }
  } catch {
    // Ignora falhas de quota ou ambiente restrito
  }
}

export function normalizarHandleUsuario(valor?: string | null): string {
  if (!valor) return '';
  return valor
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function obterIdentificadorUsuarioLogado(): {
  id: string;
  nome: string;
  handle: string;
} | null {
  if (!possuiToken()) return null;
  const payload = decodificarPayloadToken();
  const id = String(
    payload?.sub || payload?.nameid || payload?.email || ''
  ).trim();
  if (!id) return null;

  const custom = lerDadosCustomizadosPorChave(`${PREFIXO_STORAGE_PERFIL}${id}`);
  const nome =
    custom.nome?.trim() ||
    payload?.unique_name?.trim() ||
    payload?.email?.split('@')[0]?.trim() ||
    'Viajante';
  const handle = `@${normalizarHandleUsuario(nome) || 'viajante'}`;

  return { id, nome, handle };
}

function obterChaveStoragePerfilLogado(): string {
  const payload = decodificarPayloadToken();
  const identificador =
    payload?.sub || payload?.nameid || payload?.email || 'anonimo';
  return `${PREFIXO_STORAGE_PERFIL}${identificador}`;
}

function lerDadosCustomizadosPorChave(chave: string): DadosCustomizadosPerfil {
  try {
    const bruto = lerChaveBruta(chave);
    if (!bruto) return {};
    return JSON.parse(bruto) as DadosCustomizadosPerfil;
  } catch {
    return {};
  }
}

export function lerDadosCustomizadosPerfil(): DadosCustomizadosPerfil {
  return lerDadosCustomizadosPorChave(obterChaveStoragePerfilLogado());
}

export function obterDadosCustomizadosDeAutor(
  autorId?: number | string | null,
  autorHandle?: string | null,
  autorNome?: string | null
): DadosCustomizadosPerfil {
  if (autorId !== undefined && autorId !== null && String(autorId).trim()) {
    const porId = lerDadosCustomizadosPorChave(
      `${PREFIXO_STORAGE_PERFIL}${String(autorId).trim()}`
    );
    if (porId.fotoPerfil || porId.nome || porId.biografiaGamer) {
      return porId;
    }
  }

  const candidatosHandle = [
    normalizarHandleUsuario(autorHandle),
    normalizarHandleUsuario(autorNome),
  ].filter(Boolean);

  for (const h of candidatosHandle) {
    const porHandle = lerDadosCustomizadosPorChave(
      `${PREFIXO_STORAGE_HANDLE}${h}`
    );
    if (porHandle.fotoPerfil || porHandle.nome || porHandle.biografiaGamer) {
      return porHandle;
    }
  }

  return {};
}

export function salvarDadosCustomizadosPerfil(
  dados: DadosCustomizadosPerfil
): DadosCustomizadosPerfil {
  const payload = decodificarPayloadToken();
  const idUsuario = String(
    payload?.sub || payload?.nameid || payload?.email || 'anonimo'
  );
  const atual = lerDadosCustomizadosPerfil();
  const nomeEfetivo =
    dados.nome?.trim() ||
    atual.nome?.trim() ||
    payload?.unique_name?.trim() ||
    payload?.email?.split('@')[0]?.trim() ||
    '';
  const handleLimpo = normalizarHandleUsuario(nomeEfetivo);

  const proximo: DadosCustomizadosPerfil = {
    ...atual,
    ...dados,
    idUsuario,
    handle: handleLimpo ? `@${handleLimpo}` : atual.handle,
  };

  const serializado = JSON.stringify(proximo);
  gravarChaveBruta(`${PREFIXO_STORAGE_PERFIL}${idUsuario}`, serializado);
  if (handleLimpo) {
    gravarChaveBruta(`${PREFIXO_STORAGE_HANDLE}${handleLimpo}`, serializado);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_PERFIL_ATUALIZADO));
  }

  return proximo;
}

function lerGrafoSeguidores(): RegistroConexaoLocal[] {
  try {
    const bruto = lerChaveBruta(CHAVE_GRAFO_SEGUIDORES);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? (parsed as RegistroConexaoLocal[]) : [];
  } catch {
    return [];
  }
}

export function verificarSeguindoLocal(
  seguidorId: string,
  alvoChave: string
): boolean {
  if (!seguidorId || !alvoChave) return false;
  const alvoNormalizado = normalizarHandleUsuario(alvoChave) || alvoChave;
  return lerGrafoSeguidores().some(
    (r) =>
      r.seguidorId === seguidorId &&
      (r.alvoId === alvoChave ||
        normalizarHandleUsuario(r.alvoHandle) === alvoNormalizado)
  );
}

export function listarSeguidoresLocaisDe(
  alvoId?: string | number | null,
  alvoHandle?: string | null
): RegistroConexaoLocal[] {
  const idStr = alvoId !== undefined && alvoId !== null ? String(alvoId) : '';
  const handleLimpo = normalizarHandleUsuario(alvoHandle);
  return lerGrafoSeguidores().filter(
    (r) =>
      (idStr && r.alvoId === idStr) ||
      (handleLimpo && normalizarHandleUsuario(r.alvoHandle) === handleLimpo)
  );
}

export function listarSeguindoLocaisDe(
  seguidorId?: string | number | null,
  seguidorHandle?: string | null
): RegistroConexaoLocal[] {
  const idStr =
    seguidorId !== undefined && seguidorId !== null ? String(seguidorId) : '';
  const handleLimpo = normalizarHandleUsuario(seguidorHandle);
  return lerGrafoSeguidores().filter(
    (r) =>
      (idStr && r.seguidorId === idStr) ||
      (handleLimpo && normalizarHandleUsuario(r.seguidorHandle) === handleLimpo)
  );
}

/**
 * Garante que o grafo local reflita o estado desejado (seguindo ou não),
 * sem inverter às cegas: evita divergência com o estado vindo do backend.
 */
export function definirSeguirLocal(
  alvo: { id: string; nome: string; handle: string; fotoPerfil?: string | null },
  seguir: boolean
): void {
  const eu = obterIdentificadorUsuarioLogado();
  if (!eu || eu.id === alvo.id) return;

  const jaSegue = verificarSeguindoLocal(eu.id, alvo.id || alvo.handle);
  if (jaSegue !== seguir) {
    alternarSeguirLocal(alvo);
  }
}

export function alternarSeguirLocal(alvo: {
  id: string;
  nome: string;
  handle: string;
  fotoPerfil?: string | null;
}): boolean {
  const eu = obterIdentificadorUsuarioLogado();
  if (!eu || eu.id === alvo.id) return false;

  const customEu = lerDadosCustomizadosPerfil();
  const grafoAtual = lerGrafoSeguidores();
  const jaSegue = verificarSeguindoLocal(eu.id, alvo.id || alvo.handle);

  const proximoGrafo = jaSegue
    ? grafoAtual.filter(
        (r) =>
          !(
            r.seguidorId === eu.id &&
            (r.alvoId === alvo.id ||
              normalizarHandleUsuario(r.alvoHandle) ===
                normalizarHandleUsuario(alvo.handle))
          )
      )
    : [
        ...grafoAtual,
        {
          seguidorId: eu.id,
          seguidorNome: eu.nome,
          seguidorHandle: eu.handle,
          seguidorFoto: customEu.fotoPerfil ?? null,
          alvoId: alvo.id,
          alvoNome: alvo.nome,
          alvoHandle: alvo.handle,
          alvoFoto: alvo.fotoPerfil ?? null,
        },
      ];

  gravarChaveBruta(CHAVE_GRAFO_SEGUIDORES, JSON.stringify(proximoGrafo));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_PERFIL_ATUALIZADO));
  }
  return !jaSegue;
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
