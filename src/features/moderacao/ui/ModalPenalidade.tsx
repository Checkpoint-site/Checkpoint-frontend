import React, { useEffect, useState } from 'react';
import { moderacaoApi, type SituacaoUsuarioModeracaoDto } from '@shared/api';
import { cn } from '@shared/lib';
import { DURACOES_PENALIDADE } from '../model/acoes';
import { ModalAcaoModeracao } from './ModalAcaoModeracao';

export interface ModalPenalidadeProps {
  aberto: boolean;
  idUsuario: number;
  nomeUsuario: string;
  aoFechar: () => void;
  aoPenalizar?: (situacao: SituacaoUsuarioModeracaoDto) => void;
}

export const ModalPenalidade: React.FC<ModalPenalidadeProps> = ({
  aberto,
  idUsuario,
  nomeUsuario,
  aoFechar,
  aoPenalizar,
}) => {
  const [horas, setHoras] = useState(DURACOES_PENALIDADE[1].horas);

  useEffect(() => {
    if (aberto) setHoras(DURACOES_PENALIDADE[1].horas);
  }, [aberto]);

  return (
    <ModalAcaoModeracao
      aberto={aberto}
      titulo={`Aplicar penalidade a ${nomeUsuario}`}
      descricao="Durante a penalidade o jogador fica sem acesso ao Checkpoint. Ele recebe o motivo e a data de fim."
      rotuloConfirmar="Aplicar penalidade"
      tom="perigo"
      aoFechar={aoFechar}
      aoConfirmar={async (motivo) => {
        const situacao = await moderacaoApi.suspenderUsuario(idUsuario, horas, motivo);
        aoPenalizar?.(situacao);
      }}
    >
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-night-300">
          Duração
        </legend>
        <div className="flex flex-wrap gap-2">
          {DURACOES_PENALIDADE.map((opcao) => {
            const ativa = opcao.horas === horas;
            return (
              <button
                key={opcao.horas}
                type="button"
                aria-pressed={ativa}
                onClick={() => setHoras(opcao.horas)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  ativa
                    ? 'border-red-500/60 bg-red-500/15 text-red-200'
                    : 'border-night-700 bg-night-900 text-night-300 hover:border-night-500 hover:text-white'
                )}
              >
                {opcao.rotulo}
              </button>
            );
          })}
        </div>
      </fieldset>
    </ModalAcaoModeracao>
  );
};
