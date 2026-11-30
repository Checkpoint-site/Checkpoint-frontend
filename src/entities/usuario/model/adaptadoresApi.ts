import { resolverUrlMidiaApi, type UsuarioPesquisaBackendDto } from '@shared/api';
import type { UsuarioResumo } from './tipos';

export const gerarHandleUsuario = (nome: string): string => {
  const slug = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);
  return `@${slug || 'jogador'}`;
};

export const adaptarUsuarioPesquisaBackend = (
  dto: UsuarioPesquisaBackendDto
): UsuarioResumo => ({
  id: dto.idUsuario,
  codigo: dto.codigo?.trim() || '',
  nome: dto.nome,
  handle: gerarHandleUsuario(dto.nome),
  fotoPerfilUrl: resolverUrlMidiaApi(dto.fotoPerfil),
  biografia: dto.biografiaGamer?.trim() || null,
  quantidadeSeguidores: dto.quantidadeSeguidores ?? 0,
});
