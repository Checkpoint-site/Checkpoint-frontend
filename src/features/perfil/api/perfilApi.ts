import {
  adaptarJogoResumoBackend,
  adaptarRegistroDiarioBackend,
  obterIdCanonicoJogo,
} from '@entities/index';
import {
  clienteApi,
  diarioApi,
  ENDPOINTS_API,
  type BibliotecaUsuarioBackendDto,
} from '@shared/api';
import { decodificarPayloadToken } from '@shared/lib';
import type {
  DadosCustomizadosPerfil,
  EstantesUsuario,
  JogoResumoPerfil,
  PerfilUsuario,
  UsuarioResumoConexao,
} from '../model/tipos';

export const EVENTO_PERFIL_ATUALIZADO = 'checkpoint:perfil-atualizado';
const PREFIXO_STORAGE_PERFIL = '@checkpoint:perfil_custom_v1:';

function obterChaveStoragePerfil(): string {
  const payload = decodificarPayloadToken();
  const identificador =
    payload?.sub || payload?.nameid || payload?.email || 'anonimo';
  return `${PREFIXO_STORAGE_PERFIL}${identificador}`;
}

const memoriaPerfilFallback = new Map<string, string>();

function possuiLocalStorageReal(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.localStorage) &&
    typeof window.localStorage.getItem === 'function'
  );
}

export function lerDadosCustomizadosPerfil(): DadosCustomizadosPerfil {
  try {
    const chave = obterChaveStoragePerfil();
    const bruto = possuiLocalStorageReal()
      ? window.localStorage.getItem(chave)
      : (memoriaPerfilFallback.get(chave) ?? null);
    if (!bruto) return {};
    return JSON.parse(bruto) as DadosCustomizadosPerfil;
  } catch {
    return {};
  }
}

export function salvarDadosCustomizadosPerfil(
  dados: DadosCustomizadosPerfil
): DadosCustomizadosPerfil {
  const atual = lerDadosCustomizadosPerfil();
  const proximo: DadosCustomizadosPerfil = {
    ...atual,
    ...dados,
  };

  try {
    const chave = obterChaveStoragePerfil();
    const serializado = JSON.stringify(proximo);
    if (possuiLocalStorageReal()) {
      window.localStorage.setItem(chave, serializado);
    } else {
      memoriaPerfilFallback.set(chave, serializado);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(EVENTO_PERFIL_ATUALIZADO));
    }
  } catch {
    // Ignora falhas de armazenamento local
  }

  return proximo;
}

export function formatarDataCurtaAtividade(isoOuTexto?: string): string {
  if (!isoOuTexto) return '';
  const data = new Date(isoOuTexto);
  if (Number.isNaN(data.getTime())) return isoOuTexto;

  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

function registrarJogoDaEstanteNoCatalogo(jogo: JogoResumoPerfil): void {
  if (!jogo.steamAppId) return;
  adaptarJogoResumoBackend({
    idJogo: jogo.idJogo ?? 0,
    steamAppId: jogo.steamAppId,
    nome: jogo.nome,
    descricao: '',
    imagem: jogo.imagemCapaUrl || '',
    desenvolvedora: 'Steam',
    publicadora: 'Steam',
    anoLancamento: jogo.anoLancamento ?? null,
    notaMetacritic: jogo.notaMetacritic ?? null,
    gratuito: false,
    emBreve: false,
    percentualDesconto: jogo.percentualDesconto ?? 0,
    pontuacaoCuradoria: 0,
    mediaFogueiras: 0,
    totalAvaliacoes: 0,
    generos: jogo.generoPrincipal ? [jogo.generoPrincipal] : [],
  });
}

export async function obterEstantesUsuarioAsync(): Promise<EstantesUsuario> {
  return await clienteApi<EstantesUsuario>(ENDPOINTS_API.ESTANTES.ME);
}

function normalizarListaConexoes(bruto: unknown): UsuarioResumoConexao[] {
  const lista = Array.isArray(bruto)
    ? bruto
    : Array.isArray((bruto as { itens?: unknown[] })?.itens)
      ? (bruto as { itens: unknown[] }).itens
      : [];

  const resultado: UsuarioResumoConexao[] = [];
  for (let idx = 0; idx < lista.length; idx += 1) {
    const obj = lista[idx] as Record<string, unknown>;
    const nome = String(obj?.nome ?? obj?.nomeUsuario ?? '').trim();
    if (!nome) continue;
    resultado.push({
      id: Number(obj?.id ?? obj?.idUsuario ?? idx + 1),
      nome,
      handle: obj?.handle ? String(obj.handle) : undefined,
      fotoPerfil: obj?.fotoPerfil ? String(obj.fotoPerfil) : null,
    });
  }
  return resultado;
}

export async function obterPerfilCompletoAsync(): Promise<PerfilUsuario> {
  const payload = decodificarPayloadToken();
  const customizado = lerDadosCustomizadosPerfil();

  const email = payload?.email || '';
  const nomeBase =
    customizado.nome?.trim() ||
    payload?.unique_name?.trim() ||
    (email ? email.split('@')[0] : 'Viajante da Fogueira');

  const [resEstantes, resBiblioteca, resSeguidores, resSeguindo] =
    await Promise.allSettled([
      obterEstantesUsuarioAsync(),
      diarioApi.obterMinhaBiblioteca(),
      clienteApi<unknown>(ENDPOINTS_API.USUARIOS.MEUS_SEGUIDORES),
      clienteApi<unknown>(ENDPOINTS_API.USUARIOS.MEU_SEGUINDO),
    ]);

  const estantesBackend: EstantesUsuario | null =
    resEstantes.status === 'fulfilled' ? resEstantes.value : null;
  const bibliotecaBackend: BibliotecaUsuarioBackendDto | null =
    resBiblioteca.status === 'fulfilled' ? resBiblioteca.value : null;
  const seguidores =
    resSeguidores.status === 'fulfilled'
      ? normalizarListaConexoes(resSeguidores.value)
      : [];
  const seguindo =
    resSeguindo.status === 'fulfilled'
      ? normalizarListaConexoes(resSeguindo.value)
      : [];

  const favoritosEstante = (estantesBackend?.favoritos?.jogos ?? []).map(
    (j) => {
      registrarJogoDaEstanteNoCatalogo(j);
      return {
        ...j,
        id: obterIdCanonicoJogo(j.steamAppId),
        favorito: true,
      };
    }
  );

  const pretendeJogarEstante = (
    estantesBackend?.pretendeJogar?.jogos ?? []
  ).map((j) => {
    registrarJogoDaEstanteNoCatalogo(j);
    return {
      ...j,
      id: obterIdCanonicoJogo(j.steamAppId),
      queroJogar: true,
    };
  });

  const distribuicaoNotas: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  const anoAtual = new Date().getFullYear();
  let jogosFinalizadosAno = 0;
  let totalAvaliacoes = 0;
  const atividadesDiario: JogoResumoPerfil[] = [];

  for (const regDto of bibliotecaBackend?.registros ?? []) {
    const { jogo, registro } = adaptarRegistroDiarioBackend(regDto);

    if (typeof registro.nota === 'number' && registro.nota > 0) {
      totalAvaliacoes += 1;
      const faixa = Math.min(5, Math.max(1, Math.round(registro.nota)));
      distribuicaoNotas[faixa] = (distribuicaoNotas[faixa] || 0) + 1;
    }

    const anoRegistro = regDto.atualizadoEm
      ? new Date(regDto.atualizadoEm).getFullYear()
      : NaN;
    if (
      (registro.jogado || registro.status === 'zerado') &&
      anoRegistro === anoAtual
    ) {
      jogosFinalizadosAno += 1;
    }

    atividadesDiario.push({
      id: jogo.id,
      idJogo: regDto.idJogo,
      steamAppId: regDto.steamAppId,
      nome: regDto.jogoTitulo,
      imagemCapaUrl: regDto.jogoCapaUrl,
      generoPrincipal: regDto.generos?.[0],
      anoLancamento: regDto.jogoAno,
      avaliacaoUsuario:
        typeof registro.nota === 'number' && registro.nota > 0
          ? registro.nota
          : undefined,
      statusUsuario: registro.status,
      jogado: registro.jogado,
      favorito: registro.favorito,
      queroJogar: registro.queroJogar,
      dataRegistro: formatarDataCurtaAtividade(regDto.atualizadoEm),
      atualizadoEmIso: regDto.atualizadoEm,
    });
  }

  atividadesDiario.sort((a, b) =>
    (b.atualizadoEmIso || '').localeCompare(a.atualizadoEmIso || '')
  );

  const mapaFavoritos = new Map<number, JogoResumoPerfil>();
  for (const fav of favoritosEstante) {
    mapaFavoritos.set(fav.steamAppId, fav);
  }
  for (const item of atividadesDiario) {
    if (item.favorito && !mapaFavoritos.has(item.steamAppId)) {
      mapaFavoritos.set(item.steamAppId, item);
    } else if (item.favorito && mapaFavoritos.has(item.steamAppId)) {
      const existente = mapaFavoritos.get(item.steamAppId)!;
      mapaFavoritos.set(item.steamAppId, {
        ...existente,
        avaliacaoUsuario: item.avaliacaoUsuario ?? existente.avaliacaoUsuario,
      });
    }
  }

  const mapaPretendeJogar = new Map<number, JogoResumoPerfil>();
  for (const item of pretendeJogarEstante) {
    mapaPretendeJogar.set(item.steamAppId, item);
  }
  for (const item of atividadesDiario) {
    if (item.queroJogar && !mapaPretendeJogar.has(item.steamAppId)) {
      mapaPretendeJogar.set(item.steamAppId, item);
    }
  }

  const totalJogos =
    bibliotecaBackend?.resumo?.jogados ??
    atividadesDiario.filter((j) => j.jogado || j.statusUsuario === 'zerado')
      .length;

  return {
    id:
      bibliotecaBackend?.idUsuario ||
      estantesBackend?.idUsuario ||
      Number(payload?.sub || payload?.nameid || 0),
    nome: nomeBase,
    email,
    fotoPerfil: customizado.fotoPerfil ?? null,
    biografiaGamer: customizado.biografiaGamer ?? '',
    quantidadeSeguidores: seguidores.length,
    quantidadeSeguindo: seguindo.length,
    seguidores,
    seguindo,
    totalJogos,
    jogosFinalizadosAno,
    totalAvaliacoes,
    totalReviews: bibliotecaBackend?.reviewsUsuario?.length ?? 0,
    totalPretendeJogar: mapaPretendeJogar.size,
    mediaFogueirasUsuario:
      bibliotecaBackend?.resumo?.mediaFogueirasUsuario ?? 0,
    favoritos: Array.from(mapaFavoritos.values()),
    pretendeJogar: Array.from(mapaPretendeJogar.values()),
    atividadeRecente: atividadesDiario,
    distribuicaoNotas,
  };
}
