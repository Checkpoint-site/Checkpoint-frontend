export interface UsuarioResumo {
  id: number;
  /** Código público opaco, usado na URL do perfil. Vazio se o backend não enviar. */
  codigo: string;
  nome: string;
  handle: string;
  fotoPerfilUrl: string | null;
  biografia: string | null;
  quantidadeSeguidores: number;
}
