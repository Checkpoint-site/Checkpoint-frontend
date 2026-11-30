import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ErroApi,
  moderacaoApi,
  resolverUrlMidiaApi,
  type AcaoModeracaoDto,
  type ModeradorDto,
} from '@shared/api';
import { rotaPerfilUsuario } from '@shared/config';
import { cn } from '@shared/lib';
import {
  IconeEscudo,
  IconeRelogio,
  IconeSeguidores,
  PainelExpansivel,
  URL_AVATAR_ANONIMO,
} from '@shared/ui';
import { ROTULOS_ACAO_MODERACAO } from '../model/acoes';
import { formatarDataHoraModeracao } from '../model/tipos';
import { ModalAcaoModeracao } from './ModalAcaoModeracao';

const CORES_ACAO: Record<AcaoModeracaoDto['tipo'], string> = {
  PostRemovido: 'border-red-500/40 bg-red-950/50 text-red-300',
  ComentarioRemovido: 'border-red-500/40 bg-red-950/50 text-red-300',
  SpoilerPostAlterado: 'border-ember-400/40 bg-fire-500/10 text-ember-300',
  SpoilerComentarioAlterado: 'border-ember-400/40 bg-fire-500/10 text-ember-300',
  UsuarioSuspenso: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  SuspensaoRemovida: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  UsuarioBanido: 'border-red-500/60 bg-red-600/20 text-red-200',
  ModeradorRebaixado: 'border-night-600 bg-night-800 text-night-200',
  DenunciaResolvida: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  DenunciaDescartada: 'border-night-600 bg-night-800/80 text-night-300',
};

function mensagemErro(falha: unknown, padrao: string): string {
  return falha instanceof ErroApi && falha.message ? falha.message : padrao;
}

/**
 * Ferramentas exclusivas do administrador: moderadores ativos e histórico de moderação.
 */
export const PainelAdminModeracao: React.FC = () => {
  const [moderadores, setModeradores] = useState<ModeradorDto[] | null>(null);
  const [historico, setHistorico] = useState<AcaoModeracaoDto[] | null>(null);
  const [erroModeradores, setErroModeradores] = useState<string | null>(null);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);
  const [moderadorParaRemover, setModeradorParaRemover] = useState<ModeradorDto | null>(null);

  const carregar = useCallback(() => {
    moderacaoApi
      .listarModeradores()
      .then((lista) => {
        setModeradores(lista);
        setErroModeradores(null);
      })
      .catch((falha) =>
        setErroModeradores(mensagemErro(falha, 'Não foi possível carregar os moderadores.'))
      );
    moderacaoApi
      .listarHistorico(50)
      .then((lista) => {
        setHistorico(lista);
        setErroHistorico(null);
      })
      .catch((falha) =>
        setErroHistorico(mensagemErro(falha, 'Não foi possível carregar o histórico.'))
      );
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return (
    <div className="space-y-4">
      <PainelExpansivel
        titulo="Moderadores"
        icone={<IconeSeguidores tamanho={20} />}
        descricao={
          moderadores
            ? `${moderadores.length} ${moderadores.length === 1 ? 'moderador ativo' : 'moderadores ativos'}`
            : 'Quem modera a comunidade hoje'
        }
      >
        {erroModeradores ? (
          <p role="alert" className="text-xs text-red-400">
            {erroModeradores}
          </p>
        ) : !moderadores ? (
          <p className="text-xs text-night-400">Carregando...</p>
        ) : moderadores.length === 0 ? (
          <p className="text-xs text-night-400">Nenhum moderador no momento.</p>
        ) : (
          <ul className="divide-y divide-night-800" aria-label="Lista de moderadores">
            {moderadores.map((moderador) => (
              <li key={moderador.id} className="flex items-center justify-between gap-3 py-3">
                <Link
                  to={rotaPerfilUsuario(moderador.codigoPublico)}
                  className="group flex min-w-0 items-center gap-3"
                >
                  <img
                    src={resolverUrlMidiaApi(moderador.fotoPerfil) || URL_AVATAR_ANONIMO}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-full border border-night-700 object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-white group-hover:text-ember-300">
                      {moderador.nome}
                    </span>
                    <span className="block text-[11px] text-night-400">
                      {moderador.totalAcoes}{' '}
                      {moderador.totalAcoes === 1 ? 'ação registrada' : 'ações registradas'}
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setModeradorParaRemover(moderador)}
                  aria-label={`Tirar ${moderador.nome} da moderação`}
                  className="shrink-0 rounded-xl border border-night-600 bg-night-900 px-3 py-1.5 text-xs font-semibold text-night-200 transition-colors hover:border-red-500/50 hover:text-red-200 cursor-pointer"
                >
                  Tirar da moderação
                </button>
              </li>
            ))}
          </ul>
        )}
      </PainelExpansivel>

      <PainelExpansivel
        titulo="Histórico de moderação"
        icone={<IconeRelogio tamanho={20} />}
        descricao="O que moderadores e administradores fizeram, mais recente primeiro"
      >
        {erroHistorico ? (
          <p role="alert" className="text-xs text-red-400">
            {erroHistorico}
          </p>
        ) : !historico ? (
          <p className="text-xs text-night-400">Carregando...</p>
        ) : historico.length === 0 ? (
          <p className="text-xs text-night-400">Nenhuma ação de moderação registrada ainda.</p>
        ) : (
          <ol className="space-y-2.5" aria-label="Ações de moderação">
            {historico.map((acao) => (
              <li
                key={acao.id}
                className="rounded-xl border border-night-800 bg-night-900/60 p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                      CORES_ACAO[acao.tipo]
                    )}
                  >
                    <IconeEscudo tamanho={10} />
                    {ROTULOS_ACAO_MODERACAO[acao.tipo] ?? acao.tipo}
                  </span>
                  <time dateTime={acao.dataCriacao} className="text-[11px] text-night-400">
                    {formatarDataHoraModeracao(acao.dataCriacao)}
                  </time>
                </div>
                <p className="text-sm text-night-100">
                  <span className="font-bold text-white">{acao.nomeModerador}</span>{' '}
                  {acao.descricao}
                </p>
                {acao.motivo && (
                  <p className="text-xs text-night-400">
                    Motivo: <span className="text-night-200">{acao.motivo}</span>
                  </p>
                )}
                {acao.codigoUsuarioAlvo && acao.nomeUsuarioAlvo && (
                  <Link
                    to={rotaPerfilUsuario(acao.codigoUsuarioAlvo)}
                    className="inline-block text-[11px] font-semibold text-fire-400 hover:text-ember-300"
                  >
                    Ver perfil de {acao.nomeUsuarioAlvo} →
                  </Link>
                )}
              </li>
            ))}
          </ol>
        )}
      </PainelExpansivel>

      <ModalAcaoModeracao
        aberto={moderadorParaRemover !== null}
        titulo={`Tirar ${moderadorParaRemover?.nome ?? ''} da moderação?`}
        descricao="Ele volta a ser jogador comum na hora e perde o acesso às ferramentas de moderação."
        rotuloConfirmar="Tirar da moderação"
        pedirMotivo={false}
        aoFechar={() => setModeradorParaRemover(null)}
        aoConfirmar={async () => {
          if (!moderadorParaRemover) return;
          await moderacaoApi.rebaixarModerador(moderadorParaRemover.id);
          carregar();
        }}
      />
    </div>
  );
};
