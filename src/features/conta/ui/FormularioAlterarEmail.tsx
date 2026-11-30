import React, { useState } from 'react';
import { contaApi } from '@shared/api';
import {
  Button,
  CampoSenha,
  CampoTexto,
  IconeCheckCirculo,
  IconePerfil,
} from '@shared/ui';
import { mensagemDeErro, REGEX_EMAIL } from '../model/regras';
import { PainelExpansivel } from './PainelExpansivel';

export interface FormularioAlterarEmailProps {
  emailAtual?: string;
  /** Chamado depois que o backend confirma a troca e o novo token foi salvo. */
  aoAlterarEmail?: (novoEmail: string) => void;
}

type EtapaTrocaEmail = 'solicitar' | 'confirmar';

/**
 * Troca de e-mail em duas etapas: o código vai para o NOVO endereço,
 * e o e-mail só muda depois que ele é confirmado.
 */
export const FormularioAlterarEmail: React.FC<FormularioAlterarEmailProps> = ({
  emailAtual,
  aoAlterarEmail,
}) => {
  const [etapa, setEtapa] = useState<EtapaTrocaEmail>('solicitar');
  const [novoEmail, setNovoEmail] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const emailNormalizado = novoEmail.trim();

  const solicitarCodigo = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSucesso(null);

    if (!REGEX_EMAIL.test(emailNormalizado)) {
      setErro('Informe um endereço de e-mail válido.');
      return;
    }
    if (emailAtual && emailNormalizado.toLowerCase() === emailAtual.toLowerCase()) {
      setErro('O novo e-mail deve ser diferente do e-mail atual.');
      return;
    }
    if (!senhaAtual) {
      setErro('Informe a senha atual para trocar o e-mail.');
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      const resposta = await contaApi.solicitarTrocaEmail({
        novoEmail: emailNormalizado,
        senhaAtual,
      });
      setAviso(
        resposta?.mensagem || 'Enviamos um código de confirmação para o novo e-mail.',
      );
      setCodigo('');
      setEtapa('confirmar');
    } catch (falha) {
      setErro(
        mensagemDeErro(falha, 'Não foi possível enviar o código. Tente novamente.'),
      );
    } finally {
      setEnviando(false);
    }
  };

  const confirmarTroca = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(codigo.trim())) {
      setErro('O código deve ter 6 dígitos.');
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      const resposta = await contaApi.confirmarTrocaEmail({
        novoEmail: emailNormalizado,
        codigo: codigo.trim(),
      });
      const emailFinal = resposta?.email || emailNormalizado;
      setSucesso(`E-mail alterado para ${emailFinal}.`);
      setEtapa('solicitar');
      setNovoEmail('');
      setSenhaAtual('');
      setCodigo('');
      setAviso(null);
      aoAlterarEmail?.(emailFinal);
    } catch (falha) {
      setErro(
        mensagemDeErro(falha, 'Não foi possível confirmar a troca. Tente novamente.'),
      );
    } finally {
      setEnviando(false);
    }
  };

  const voltarParaSolicitacao = () => {
    setEtapa('solicitar');
    setCodigo('');
    setErro(null);
    setAviso(null);
  };

  return (
    <PainelExpansivel
      titulo="Alterar e-mail"
      icone={<IconePerfil tamanho={20} />}
      descricao={
        emailAtual ? (
          <>
            Atual: <span className="text-ember-300">{emailAtual}</span>
          </>
        ) : (
          'Confirme o novo e-mail com um código'
        )
      }
    >
      <p className="mb-4 text-xs text-night-400">
        Enviaremos um código para o novo e-mail antes de trocar.
      </p>

      {etapa === 'solicitar' ? (
        <form
          onSubmit={solicitarCodigo}
          aria-label="Solicitar troca de e-mail"
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CampoTexto
              rotulo="Novo e-mail"
              type="email"
              autoComplete="email"
              value={novoEmail}
              onChange={(e) => setNovoEmail(e.target.value)}
              disabled={enviando}
            />
            <CampoSenha
              rotulo="Senha atual"
              autoComplete="current-password"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              disabled={enviando}
            />
          </div>

          {erro && (
            <p role="alert" className="text-xs font-medium text-red-400">
              {erro}
            </p>
          )}
          {sucesso && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400"
            >
              <IconeCheckCirculo tamanho={14} />
              {sucesso}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" carregando={enviando}>
              Enviar código de confirmação
            </Button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={confirmarTroca}
          aria-label="Confirmar troca de e-mail"
          noValidate
          className="space-y-4"
        >
          {aviso && (
            <p role="status" className="text-xs text-night-300">
              {aviso} Verifique a caixa de entrada de{' '}
              <span className="font-semibold text-ember-300">{emailNormalizado}</span>.
            </p>
          )}

          <CampoTexto
            rotulo="Código de verificação"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
            disabled={enviando}
          />

          {erro && (
            <p role="alert" className="text-xs font-medium text-red-400">
              {erro}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <Button
                type="button"
                variante="fantasma"
                tamanho="pequeno"
                onClick={voltarParaSolicitacao}
                disabled={enviando}
              >
                Trocar e-mail digitado
              </Button>
              <Button
                type="button"
                variante="fantasma"
                tamanho="pequeno"
                onClick={() => void solicitarCodigo()}
                disabled={enviando}
              >
                Reenviar código
              </Button>
            </div>
            <Button type="submit" carregando={enviando}>
              Confirmar novo e-mail
            </Button>
          </div>
        </form>
      )}
    </PainelExpansivel>
  );
};
