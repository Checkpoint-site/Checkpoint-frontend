import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { alternarSeguirUsuarioAsync } from '@features/perfil';
import {
  definirSeguirLocal,
  removerToken,
  salvarToken,
  verificarSeguindoLocal,
} from '@shared/lib';

// Payload: { sub: "10", email: "lucas@checkpoint.gg", unique_name: "Lucas", role: "Regular" }
const TOKEN_TESTE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMCIsImVtYWlsIjoibHVjYXNAY2hlY2twb2ludC5nZyIsInVuaXF1ZV9uYW1lIjoiTHVjYXMiLCJyb2xlIjoiUmVndWxhciJ9.assinatura';

const ALVO = {
  id: 2,
  chaveIdentificador: '2',
  nome: 'Bruno',
  handle: '@bruno',
  fotoPerfil: null,
};

function espiarMetodosSeguir(seguindoNaResposta: boolean) {
  const metodos: string[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (String(input).includes('/usuarios/2/seguir')) {
      metodos.push(init?.method ?? 'GET');
      return new Response(
        JSON.stringify({ idAlvo: 2, seguindo: seguindoNaResposta, quantidadeSeguidores: 1 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  });
  return metodos;
}

describe('alternarSeguirUsuarioAsync — decide pelo estado do servidor', () => {
  beforeEach(() => {
    salvarToken(TOKEN_TESTE);
    // O armazenamento pode ser o fallback em memória: zera explicitamente a relação
    definirSeguirLocal({ id: '2', nome: 'Bruno', handle: '@bruno' }, false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    removerToken();
  });

  it('envia POST quando a tela mostra "não segue", mesmo com registro local antigo dizendo que segue', async () => {
    definirSeguirLocal({ id: '2', nome: 'Bruno', handle: '@bruno' }, true);
    const metodos = espiarMetodosSeguir(true);

    const seguindo = await alternarSeguirUsuarioAsync({ ...ALVO, seguindoAtualmente: false });

    expect(metodos).toEqual(['POST']);
    expect(seguindo).toBe(true);
    expect(verificarSeguindoLocal('10', '2')).toBe(true);
  });

  it('envia DELETE quando a tela mostra "seguindo", mesmo sem registro local', async () => {
    const metodos = espiarMetodosSeguir(false);

    const seguindo = await alternarSeguirUsuarioAsync({ ...ALVO, seguindoAtualmente: true });

    expect(metodos).toEqual(['DELETE']);
    expect(seguindo).toBe(false);
    expect(verificarSeguindoLocal('10', '2')).toBe(false);
  });
});
