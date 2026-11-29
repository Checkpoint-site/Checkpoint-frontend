import {
  adaptarJogoResumoBackend,
  adaptarPostBackend,
  adaptarRegistroDiarioBackend,
  obterIdCanonicoJogo,
  type ReviewComunidade,
} from '@entities/index';
import {
  clienteApi,
  diarioApi,
  ENDPOINTS_API,
  postsApi,
  vitrineApi,
  type BibliotecaUsuarioBackendDto,
  type PostBackendDto,
} from '@shared/api';
import {
  EVENTO_PERFIL_ATUALIZADO,
  alternarSeguirLocal,
  decodificarPayloadToken,
  lerDadosCustomizadosPerfil,
  listarSeguidoresLocaisDe,
  listarSeguindoLocaisDe,
  normalizarHandleUsuario,
  obterDadosCustomizadosDeAutor,
  obterIdentificadorUsuarioLogado,
  salvarDadosCustomizadosPerfil,
  usePerfilCustomizado,
  verificarSeguindoLocal,
  type DadosCustomizadosPerfil,
} from '@shared/lib';
import type {
  EstantesUsuario,
  JogoResumoPerfil,
  PerfilUsuario,
  UsuarioResumoConexao,
} from '../model/tipos';

export {
  EVENTO_PERFIL_ATUALIZADO,
  lerDadosCustomizadosPerfil,
  salvarDadosCustomizadosPerfil,
  usePerfilCustomizado,
  type DadosCustomizadosPerfil,
};

export interface PerfilPublicoUsuario extends PerfilUsuario {
  chaveIdentificador: string;
  handle: string;
  reviewsPublicadas: ReviewComunidade[];
  seguindoAtualmente: boolean;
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

function mesclarConexoesComLocais(
  remotos: UsuarioResumoConexao[],
  locais: { id: string; nome: string; handle: string; fotoPerfil?: string | null }[]
): UsuarioResumoConexao[] {
  const mapa = new Map<string, UsuarioResumoConexao>();
  for (const r of remotos) {
    const chave = String(r.id || normalizarHandleUsuario(r.handle || r.nome));
    mapa.set(chave, r);
  }
  for (const l of locais) {
    const chave = l.id || normalizarHandleUsuario(l.handle || l.nome);
    if (!mapa.has(chave)) {
      const custom = obterDadosCustomizadosDeAutor(l.id, l.handle, l.nome);
      mapa.set(chave, {
        id: /^\d+$/.test(l.id) ? Number(l.id) : 0,
        nome: custom.nome || l.nome,
        handle: l.handle,
        fotoPerfil: custom.fotoPerfil ?? l.fotoPerfil ?? null,
      });
    }
  }
  return Array.from(mapa.values());
}

export async function obterPerfilCompletoAsync(): Promise<PerfilUsuario> {
  const payload = decodificarPayloadToken();
  const customizado = lerDadosCustomizadosPerfil();

  const email = payload?.email || '';
  const nomeBase =
    customizado.nome?.trim() ||
    payload?.unique_name?.trim() ||
    (email ? email.split('@')[0] : 'Viajante da Fogueira');
  const handleProprio = `@${normalizarHandleUsuario(nomeBase) || 'viajante'}`;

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

  const idReal =
    bibliotecaBackend?.idUsuario ||
    estantesBackend?.idUsuario ||
    Number(payload?.sub || payload?.nameid || 0);
  const chaveId = String(
    idReal || payload?.sub || payload?.nameid || email || ''
  );

  const seguidoresRemotos =
    resSeguidores.status === 'fulfilled'
      ? normalizarListaConexoes(resSeguidores.value)
      : [];
  const seguindoRemoto =
    resSeguindo.status === 'fulfilled'
      ? normalizarListaConexoes(resSeguindo.value)
      : [];

  const seguidores = mesclarConexoesComLocais(
    seguidoresRemotos,
    listarSeguidoresLocaisDe(chaveId, handleProprio).map((r) => ({
      id: r.seguidorId,
      nome: r.seguidorNome,
      handle: r.seguidorHandle,
      fotoPerfil: r.seguidorFoto,
    }))
  );

  const seguindo = mesclarConexoesComLocais(
    seguindoRemoto,
    listarSeguindoLocaisDe(chaveId, handleProprio).map((r) => ({
      id: r.alvoId,
      nome: r.alvoNome,
      handle: r.alvoHandle,
      fotoPerfil: r.alvoFoto,
    }))
  );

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
    id: idReal,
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

export async function obterPerfilPublicoUsuarioAsync(
  identificadorBruto: string
): Promise<PerfilPublicoUsuario | null> {
  const limpo = decodeURIComponent(identificadorBruto).trim().replace(/^@/, '');
  if (!limpo) return null;

  const ehNumerico = /^\d+$/.test(limpo);
  const idAlvoNumero = ehNumerico ? Number(limpo) : null;
  const handleAlvo = normalizarHandleUsuario(limpo);

  const [resPerfilEndpoint, resPostsRecentes, resVitrine] =
    await Promise.allSettled([
      clienteApi<Record<string, unknown>>(
        ENDPOINTS_API.USUARIOS.PERFIL_PUBLICO(limpo)
      ),
      postsApi.listarRecentes(100),
      vitrineApi.obterHome(),
    ]);

  const dtoPerfil =
    resPerfilEndpoint.status === 'fulfilled' && resPerfilEndpoint.value
      ? resPerfilEndpoint.value
      : null;

  const postsColetados = new Map<number, PostBackendDto>();
  if (resPostsRecentes.status === 'fulfilled' && Array.isArray(resPostsRecentes.value)) {
    for (const p of resPostsRecentes.value) {
      postsColetados.set(p.idPost, p);
    }
  }
  if (resVitrine.status === 'fulfilled' && resVitrine.value?.secoes) {
    for (const secao of resVitrine.value.secoes) {
      for (const p of secao.reviews ?? []) {
        if (!postsColetados.has(p.idPost)) {
          postsColetados.set(p.idPost, p);
        }
      }
    }
  }

  const postsDoUsuario = Array.from(postsColetados.values())
    .filter((p) => {
      if (idAlvoNumero !== null && p.idUsuario === idAlvoNumero) return true;
      if (
        handleAlvo &&
        (normalizarHandleUsuario(p.autorHandle) === handleAlvo ||
          normalizarHandleUsuario(p.autorNome) === handleAlvo)
      ) {
        return true;
      }
      return false;
    })
    .sort((a, b) => (b.dataCriacao || '').localeCompare(a.dataCriacao || ''));

  const idResolvido =
    Number(dtoPerfil?.id ?? dtoPerfil?.idUsuario ?? 0) ||
    postsDoUsuario[0]?.idUsuario ||
    (idAlvoNumero ?? 0);

  const customAutor = obterDadosCustomizadosDeAutor(
    idResolvido || limpo,
    postsDoUsuario[0]?.autorHandle ?? limpo,
    (dtoPerfil?.nome as string | undefined) ?? postsDoUsuario[0]?.autorNome
  );

  const nomeResolvido =
    customAutor.nome?.trim() ||
    String(dtoPerfil?.nome ?? dtoPerfil?.nomeUsuario ?? '').trim() ||
    postsDoUsuario[0]?.autorNome?.trim() ||
    '';

  if (!nomeResolvido) {
    return null;
  }

  const handleResolvido =
    postsDoUsuario[0]?.autorHandle?.trim() ||
    (dtoPerfil?.handle ? String(dtoPerfil.handle) : '') ||
    `@${normalizarHandleUsuario(nomeResolvido) || 'viajante'}`;

  const fotoResolvida =
    customAutor.fotoPerfil ??
    (dtoPerfil?.fotoPerfil ? String(dtoPerfil.fotoPerfil) : null) ??
    postsDoUsuario.find((p) => p.autorFotoPerfil)?.autorFotoPerfil ??
    null;

  const bioResolvida =
    customAutor.biografiaGamer ??
    (dtoPerfil?.biografiaGamer ? String(dtoPerfil.biografiaGamer) : '') ??
    '';

  const reviewsPublicadas = postsDoUsuario.map(adaptarPostBackend);

  const distribuicaoNotas: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let somaNotas = 0;
  let totalAvaliacoes = 0;
  let jogosFinalizadosAno = 0;
  const anoAtual = new Date().getFullYear();
  const mapaJogos = new Map<number, JogoResumoPerfil>();

  for (const post of postsDoUsuario) {
    adaptarJogoResumoBackend({
      idJogo: post.idJogo,
      steamAppId: post.steamAppId,
      nome: post.jogoTitulo,
      descricao: '',
      imagem: post.jogoCapaUrl,
      desenvolvedora: post.desenvolvedoraJogo || 'Steam',
      publicadora: post.desenvolvedoraJogo || 'Steam',
      anoLancamento: post.jogoAno,
      gratuito: false,
      emBreve: false,
      percentualDesconto: 0,
      pontuacaoCuradoria: 0,
      mediaFogueiras: 0,
      totalAvaliacoes: 0,
      generos: [],
    });

    if (!mapaJogos.has(post.steamAppId)) {
      if (typeof post.nota === 'number' && post.nota > 0) {
        totalAvaliacoes += 1;
        somaNotas += post.nota;
        const faixa = Math.min(5, Math.max(1, Math.round(post.nota)));
        distribuicaoNotas[faixa] = (distribuicaoNotas[faixa] || 0) + 1;
      }

      const anoPost = post.dataCriacao
        ? new Date(post.dataCriacao).getFullYear()
        : NaN;
      if (anoPost === anoAtual) {
        jogosFinalizadosAno += 1;
      }

      mapaJogos.set(post.steamAppId, {
        id: obterIdCanonicoJogo(post.steamAppId),
        idJogo: post.idJogo,
        steamAppId: post.steamAppId,
        nome: post.jogoTitulo,
        imagemCapaUrl: post.jogoCapaUrl,
        anoLancamento: post.jogoAno,
        avaliacaoUsuario: post.nota > 0 ? post.nota : undefined,
        jogado: true,
        statusUsuario: 'zerado',
        dataRegistro: formatarDataCurtaAtividade(post.dataCriacao) || post.tempoAtras,
        atualizadoEmIso: post.dataCriacao,
      });
    }
  }

  const jogosDoJogador = Array.from(mapaJogos.values());
  const favoritosBackend = Array.isArray(dtoPerfil?.favoritos)
    ? (dtoPerfil.favoritos as JogoResumoPerfil[])
    : [];

  const chaveAlvo = idResolvido ? String(idResolvido) : handleAlvo;
  const seguidores = mesclarConexoesComLocais(
    normalizarListaConexoes(dtoPerfil?.seguidores),
    listarSeguidoresLocaisDe(chaveAlvo, handleResolvido).map((r) => ({
      id: r.seguidorId,
      nome: r.seguidorNome,
      handle: r.seguidorHandle,
      fotoPerfil: r.seguidorFoto,
    }))
  );
  const seguindo = mesclarConexoesComLocais(
    normalizarListaConexoes(dtoPerfil?.seguindo),
    listarSeguindoLocaisDe(chaveAlvo, handleResolvido).map((r) => ({
      id: r.alvoId,
      nome: r.alvoNome,
      handle: r.alvoHandle,
      fotoPerfil: r.alvoFoto,
    }))
  );

  const usuarioLogado = obterIdentificadorUsuarioLogado();
  const seguindoAtualmente = usuarioLogado
    ? verificarSeguindoLocal(usuarioLogado.id, chaveAlvo) ||
      seguidores.some((s) => String(s.id) === usuarioLogado.id)
    : false;

  const mediaFogueirasUsuario =
    totalAvaliacoes > 0
      ? Number((somaNotas / totalAvaliacoes).toFixed(1))
      : Number(dtoPerfil?.mediaFogueirasUsuario ?? 0);

  return {
    id: idResolvido,
    chaveIdentificador: chaveAlvo,
    nome: nomeResolvido,
    handle: handleResolvido,
    email: '',
    fotoPerfil: fotoResolvida,
    biografiaGamer: bioResolvida,
    quantidadeSeguidores: seguidores.length,
    quantidadeSeguindo: seguindo.length,
    seguidores,
    seguindo,
    totalJogos: Number(dtoPerfil?.totalJogos ?? jogosDoJogador.length),
    jogosFinalizadosAno: Number(
      dtoPerfil?.jogosFinalizadosAno ?? jogosFinalizadosAno
    ),
    totalAvaliacoes: Number(dtoPerfil?.totalAvaliacoes ?? totalAvaliacoes),
    totalReviews: reviewsPublicadas.length,
    totalPretendeJogar: Number(dtoPerfil?.totalPretendeJogar ?? 0),
    mediaFogueirasUsuario,
    favoritos: favoritosBackend,
    pretendeJogar: [],
    atividadeRecente: jogosDoJogador,
    distribuicaoNotas,
    reviewsPublicadas,
    seguindoAtualmente,
  };
}

export async function alternarSeguirUsuarioAsync(alvo: {
  id: number;
  chaveIdentificador: string;
  nome: string;
  handle: string;
  fotoPerfil?: string | null;
}): Promise<boolean> {
  const agoraSegue = alternarSeguirLocal({
    id: alvo.chaveIdentificador,
    nome: alvo.nome,
    handle: alvo.handle,
    fotoPerfil: alvo.fotoPerfil,
  });

  if (alvo.id > 0) {
    void clienteApi(ENDPOINTS_API.USUARIOS.SEGUIR(alvo.id), {
      method: agoraSegue ? 'POST' : 'DELETE',
    }).catch(() => {
      // Mantém estado local caso o endpoint social ainda não esteja habilitado
    });
  }

  return agoraSegue;
}
