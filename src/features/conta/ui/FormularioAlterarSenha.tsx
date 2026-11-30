import React, { useState } from 'react';
import { contaApi } from '@shared/api';
import { Button, CampoSenha, IconeCadeado, IconeCheckCirculo } from '@shared/ui';
import { mensagemDeErro, TAMANHO_MINIMO_SENHA } from '../model/regras';
import { PainelExpansivel } from './PainelExpansivel';

export const FormularioAlterarSenha: React.FC = () => {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const validar = (): string | null => {
    if (!senhaAtual) return 'Informe a senha atual.';
    if (novaSenha.length < TAMANHO_MINIMO_SENHA) {
      return `A nova senha deve ter no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`;
    }
    if (novaSenha === senhaAtual) {
      return 'A nova senha deve ser diferente da senha atual.';
    }
    if (novaSenha !== confirmacao) return 'A confirmação não confere com a nova senha.';
    return null;
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSucesso(false);

    const problema = validar();
    if (problema) {
      setErro(problema);
      return;
    }

    setErro(null);
    setEnviando(true);
    try {
      await contaApi.alterarSenha({ senhaAtual, novaSenha });
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
      setSucesso(true);
    } catch (falha) {
      setErro(
        mensagemDeErro(falha, 'Não foi possível alterar a senha. Tente novamente.'),
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PainelExpansivel
      titulo="Alterar senha"
      icone={<IconeCadeado tamanho={20} />}
      descricao={`Confirme a senha atual e escolha uma nova (mín. ${TAMANHO_MINIMO_SENHA} caracteres)`}
    >
      <form onSubmit={enviar} aria-label="Alterar senha" noValidate className="space-y-4">
        <CampoSenha
          rotulo="Senha atual"
          autoComplete="current-password"
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
          disabled={enviando}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CampoSenha
            rotulo="Nova senha"
            autoComplete="new-password"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            disabled={enviando}
          />
          <CampoSenha
            rotulo="Confirmar nova senha"
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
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
            Senha alterada com sucesso.
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" carregando={enviando}>
            Salvar nova senha
          </Button>
        </div>
      </form>
    </PainelExpansivel>
  );
};
