import { removerToken, salvarToken } from '../lib/armazenamentoToken';
import { clienteApi } from './base';
import { ENDPOINTS_API } from './endpoints';

/**
 * Contratos espelhados de Application/Dtos/Conta no Checkpoint-backend.
 */
export interface AlterarSenhaRequestDto {
  senhaAtual: string;
  novaSenha: string;
}

export interface SolicitarTrocaEmailRequestDto {
  novoEmail: string;
  senhaAtual: string;
}

export interface SolicitarTrocaEmailResponseDto {
  mensagem: string;
}

export interface ConfirmarTrocaEmailRequestDto {
  novoEmail: string;
  codigo: string;
}

export interface TrocaEmailResponseDto {
  email: string;
  token: string;
}

export interface ExcluirContaRequestDto {
  senha: string;
}

/**
 * Configurações da conta (ContaEndpoint.cs):
 * - PUT    /api/v1/conta/senha
 * - POST   /api/v1/conta/email/solicitar-codigo
 * - PUT    /api/v1/conta/email
 * - DELETE /api/v1/conta
 */
export const contaApi = {
  alterarSenha(dados: AlterarSenhaRequestDto): Promise<void> {
    return clienteApi<void>(ENDPOINTS_API.CONTA.SENHA, {
      method: 'PUT',
      body: JSON.stringify(dados),
    });
  },

  solicitarTrocaEmail(
    dados: SolicitarTrocaEmailRequestDto
  ): Promise<SolicitarTrocaEmailResponseDto> {
    return clienteApi<SolicitarTrocaEmailResponseDto>(
      ENDPOINTS_API.CONTA.SOLICITAR_TROCA_EMAIL,
      {
        method: 'POST',
        body: JSON.stringify(dados),
      }
    );
  },

  /** Troca o e-mail e guarda o novo token (as claims carregam o e-mail). */
  async confirmarTrocaEmail(
    dados: ConfirmarTrocaEmailRequestDto
  ): Promise<TrocaEmailResponseDto> {
    const resposta = await clienteApi<TrocaEmailResponseDto>(
      ENDPOINTS_API.CONTA.EMAIL,
      {
        method: 'PUT',
        body: JSON.stringify(dados),
      }
    );

    if (resposta?.token) {
      salvarToken(resposta.token);
    }

    return resposta;
  },

  /** Exclui a conta e encerra a sessão local. */
  async excluirConta(dados: ExcluirContaRequestDto): Promise<void> {
    await clienteApi<void>(ENDPOINTS_API.CONTA.RAIZ, {
      method: 'DELETE',
      body: JSON.stringify(dados),
    });
    removerToken();
  },
};
