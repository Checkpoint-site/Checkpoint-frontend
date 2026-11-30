import { ErroApi } from '@shared/api';

/** Espelha ContaService.TamanhoMinimoSenha no backend. */
export const TAMANHO_MINIMO_SENHA = 6;

export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function mensagemDeErro(erro: unknown, padrao: string): string {
  if (erro instanceof ErroApi && erro.message) return erro.message;
  return padrao;
}
