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
  resolverUrlMidiaApi,
  vitrineApi,
  type BibliotecaUsuarioBackendDto,
  type PostBackendDto,
  type RegistroJogoUsuarioBackendDto,
} from '@shared/api';
import {
  EVENTO_PERFIL_ATUALIZADO,
  definirSeguirLocal,
  decodificarPayloadToken,
  lerDadosCustomizadosPerfil,
  listarSeguidoresLocaisDe,
  listarSeguindoLocaisDe,
  normalizarHandleUsuario,
  obterDadosCustomizadosDeAutor,
  obterIdentificadorUsuarioLogado,
  salvarDadosCustomizadosPerfil,
  salvarToken,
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

export interface MeuPerfilBackendDto {
  id: number;
  nome: string;
  handle: string;
  email: string;
  fotoPerfil?: string | null;
  biografiaGamer?: string;
  quantidadeSeguidores: number;
  quantidadeSeguindo: number;
  tokenAtualizado?: string | null;
}

export interface AtualizarMeuPerfilInput {
  nome: string;
  biografiaGamer: string;
  fotoPerfil: string | null;
  arquivoFoto?: File | null;
  removerFoto?: boolean;
}

export interface PerfilPublicoUsuario extends PerfilUsuario {
  chaveIdentificador: string;
  handle: string;
  reviewsPublicadas: ReviewComunidade[];
  seguindoAtualmente: boolean;
  /** Papel do jogador na plataforma; ausente quando o perfil veio do fallback por posts */
  tipoPerfil?: TipoPerfilPublico;
}

export type TipoPerfilPublico = 'Regular' | 'Moderador' | 'Admin';

function normalizarTipoPerfil(valor: unknown): TipoPerfilPublico | undefined {
  return valor === 'Regular' || valor === 'Moderador' || valor === 'Admin'
    ? valor
    : undefined;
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

function normalizarItemEstante(
  bruto: JogoResumoPerfil & { imagem?: string; generos?: string[] }
): JogoResumoPerfil {
  const imagemCapaUrl = bruto.imagemCapaUrl || bruto.imagem || '';
  const generoPrincipal = bruto.generoPrincipal || bruto.generos?.[0];
  return {
    ...bruto,
    imagemCapaUrl,
    generoPrincipal,
  };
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
    const fotoBruta = obj?.fotoPerfil ? String(obj.fotoPerfil) : null;
    resultado.push({
      id: Number(obj?.id ?? obj?.idUsuario ?? idx + 1),
      codigo: obj?.codigo ? String(obj.codigo) : undefined,
      nome,
      handle: obj?.handle ? String(obj.handle) : undefined,
      fotoPerfil: resolverUrlMidiaApi(fotoBruta),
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

export async function atualizarMeuPerfilCompletoAsync(
  dados: AtualizarMeuPerfilInput
): Promise<{
  nome: string;
  fotoPerfil: string | null;
  biografiaGamer: string;
}> {
  const nomeLimpo = dados.nome.trim();
  const bioLimpa = dados.biografiaGamer.trim();
  let fotoEfetiva: string | null = dados.fotoPerfil;

  // Persistência otimista local imediata para responsividade da UI
  salvarDadosCustomizadosPerfil({
    nome: nomeLimpo,
    fotoPerfil: fotoEfetiva,
    biografiaGamer: bioLimpa,
  });

  try {
    const perfilSalvo = await clienteApi<MeuPerfilBackendDto>(
      ENDPOINTS_API.USUARIOS.ME,
      {
        method: 'PUT',
        body: JSON.stringify({
          nome: nomeLimpo,
          biografiaGamer: bioLimpa,
        }),
      }
    );

    if (perfilSalvo?.tokenAtualizado) {
      salvarToken(perfilSalvo.tokenAtualizado);
    }

    if (perfilSalvo?.fotoPerfil && !dados.arquivoFoto && !dados.removerFoto) {
      fotoEfetiva = resolverUrlMidiaApi(perfilSalvo.fotoPerfil);
    }
  } catch {
    // Mantém dados otimistas locais caso o backend esteja indisponível
  }

  if (dados.arquivoFoto) {
    try {
      const formData = new FormData();
      formData.append('foto', dados.arquivoFoto);
      const resFoto = await clienteApi<{ fotoPerfil: string }>(
        ENDPOINTS_API.USUARIOS.MINHA_FOTO,
        {
          method: 'PUT',
          body: formData,
        }
      );
      if (resFoto?.fotoPerfil) {
        fotoEfetiva = resolverUrlMidiaApi(resFoto.fotoPerfil);
      }
    } catch {
      // Preserva preview local em ambiente sem backend
    }
  } else if (dados.removerFoto) {
    fotoEfetiva = null;
    try {
      await clienteApi<void>(ENDPOINTS_API.USUARIOS.MINHA_FOTO, {
        method: 'DELETE',
      });
    } catch {
      // Ignora caso offline
    }
  }

  salvarDadosCustomizadosPerfil({
    nome: nomeLimpo,
    fotoPerfil: fotoEfetiva,
    biografiaGamer: bioLimpa,
  });

  return {
    nome: nomeLimpo,
    fotoPerfil: fotoEfetiva,
    biografiaGamer: bioLimpa,
  };
}

export async function obterPerfilCompletoAsync(): Promise<PerfilUsuario> {
  const payload = decodificarPayloadToken();
  const customizadoInicial = lerDadosCustomizadosPerfil();

  const [
    resMeuPerfil,
    resEstantes,
    resBiblioteca,
    resSeguidores,
    resSeguindo,
  ] = await Promise.allSettled([
    clienteApi<MeuPerfilBackendDto>(ENDPOINTS_API.USUARIOS.ME),
    obterEstantesUsuarioAsync(),
    diarioApi.obterMinhaBiblioteca(),
    clienteApi<unknown>(ENDPOINTS_API.USUARIOS.MEUS_SEGUIDORES),
    clienteApi<unknown>(ENDPOINTS_API.USUARIOS.MEU_SEGUINDO),
  ]);

  const meuPerfilBackend: MeuPerfilBackendDto | null =
    resMeuPerfil.status === 'fulfilled' && resMeuPerfil.value?.nome
      ? resMeuPerfil.value
      : null;

  const estantesBackend: EstantesUsuario | null =
    resEstantes.status === 'fulfilled' ? resEstantes.value : null;
  const bibliotecaBackend: BibliotecaUsuarioBackendDto | null =
    resBiblioteca.status === 'fulfilled' ? resBiblioteca.value : null;

  const fotoRemota = resolverUrlMidiaApi(meuPerfilBackend?.fotoPerfil);
  if (meuPerfilBackend) {
    salvarDadosCustomizadosPerfil({
      nome: meuPerfilBackend.nome,
      fotoPerfil: fotoRemota ?? customizadoInicial.fotoPerfil ?? null,
      biografiaGamer:
        meuPerfilBackend.biografiaGamer ??
        customizadoInicial.biografiaGamer ??
        '',
    });
  }

  const customizado = lerDadosCustomizadosPerfil();
  const email = meuPerfilBackend?.email || payload?.email || '';
  const nomeBase =
    meuPerfilBackend?.nome?.trim() ||
    customizado.nome?.trim() ||
    payload?.unique_name?.trim() ||
    (email ? email.split('@')[0] : 'Viajante da Fogueira');
  const handleProprio =
    meuPerfilBackend?.handle ||
    `@${normalizarHandleUsuario(nomeBase) || 'viajante'}`;

  const idReal =
    meuPerfilBackend?.id ||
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

  const seguidores =
    resSeguidores.status === 'fulfilled'
      ? seguidoresRemotos
      : mesclarConexoesComLocais(
          seguidoresRemotos,
          listarSeguidoresLocaisDe(chaveId, handleProprio).map((r) => ({
            id: r.seguidorId,
            nome: r.seguidorNome,
            handle: r.seguidorHandle,
            fotoPerfil: r.seguidorFoto,
          }))
        );

  const seguindo =
    resSeguindo.status === 'fulfilled'
      ? seguindoRemoto
      : mesclarConexoesComLocais(
          seguindoRemoto,
          listarSeguindoLocaisDe(chaveId, handleProprio).map((r) => ({
            id: r.alvoId,
            nome: r.alvoNome,
            handle: r.alvoHandle,
            fotoPerfil: r.alvoFoto,
          }))
        );

  const favoritosEstante = (estantesBackend?.favoritos?.jogos ?? []).map(
    (bruto) => {
      const j = normalizarItemEstante(
        bruto as JogoResumoPerfil & { imagem?: string; generos?: string[] }
      );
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
  ).map((bruto) => {
    const j = normalizarItemEstante(
      bruto as JogoResumoPerfil & { imagem?: string; generos?: string[] }
    );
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
    fotoPerfil: fotoRemota ?? customizado.fotoPerfil ?? null,
    biografiaGamer:
      meuPerfilBackend?.biografiaGamer ?? customizado.biografiaGamer ?? '',
    quantidadeSeguidores:
      meuPerfilBackend && resSeguidores.status !== 'fulfilled'
        ? meuPerfilBackend.quantidadeSeguidores
        : seguidores.length,
    quantidadeSeguindo:
      meuPerfilBackend && resSeguindo.status !== 'fulfilled'
        ? meuPerfilBackend.quantidadeSeguindo
        : seguindo.length,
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

  const handleAlvo = normalizarHandleUsuario(limpo);

  const resPerfilEndpoint = await Promise.allSettled([
    clienteApi<Record<string, unknown>>(
      ENDPOINTS_API.USUARIOS.PERFIL_PUBLICO(limpo)
    ),
  ]);

  const dtoPerfil =
    resPerfilEndpoint[0].status === 'fulfilled' && resPerfilEndpoint[0].value
      ? resPerfilEndpoint[0].value
      : null;

  // Se o endpoint oficial /usuarios/{identificador} respondeu com o perfil completo, usa ele diretamente
  if (dtoPerfil && (dtoPerfil.nome || dtoPerfil.nomeUsuario)) {
    const idResolvido = Number(dtoPerfil.id ?? dtoPerfil.idUsuario ?? 0);
    const nomeResolvido = String(dtoPerfil.nome ?? dtoPerfil.nomeUsuario).trim();
    const handleResolvido = dtoPerfil.handle
      ? String(dtoPerfil.handle)
      : `@${normalizarHandleUsuario(nomeResolvido) || 'viajante'}`;

    const reviewsDto = Array.isArray(dtoPerfil.reviewsPublicadas)
      ? (dtoPerfil.reviewsPublicadas as PostBackendDto[])
      : [];
    const reviewsPublicadas = reviewsDto.map(adaptarPostBackend);

    const registrosAtividadeDto = Array.isArray(dtoPerfil.atividadeRecente)
      ? (dtoPerfil.atividadeRecente as RegistroJogoUsuarioBackendDto[])
      : [];
    const atividadeRecente: JogoResumoPerfil[] = registrosAtividadeDto.map(
      (regDto) => {
        const { jogo, registro } = adaptarRegistroDiarioBackend(regDto);
        return {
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
        };
      }
    );

    const favoritosBackend: JogoResumoPerfil[] = Array.isArray(dtoPerfil.favoritos)
      ? (
          dtoPerfil.favoritos as Array<
            JogoResumoPerfil & { imagem?: string; generos?: string[] }
          >
        ).map((f) => {
          const item = normalizarItemEstante(f);
          registrarJogoDaEstanteNoCatalogo(item);
          return {
            ...item,
            id: obterIdCanonicoJogo(item.steamAppId),
            favorito: true,
          };
        })
      : [];

    const distBruta = (dtoPerfil.distribuicaoNotas ?? {}) as Record<
      string,
      number
    >;
    const distribuicaoNotas: Record<number, number> = {
      1: Number(distBruta[1] ?? distBruta['1'] ?? 0),
      2: Number(distBruta[2] ?? distBruta['2'] ?? 0),
      3: Number(distBruta[3] ?? distBruta['3'] ?? 0),
      4: Number(distBruta[4] ?? distBruta['4'] ?? 0),
      5: Number(distBruta[5] ?? distBruta['5'] ?? 0),
    };

    const seguidores = normalizarListaConexoes(dtoPerfil.seguidores);
    const seguindo = normalizarListaConexoes(dtoPerfil.seguindo);
    const chaveAlvo = idResolvido ? String(idResolvido) : handleAlvo;

    return {
      id: idResolvido,
      chaveIdentificador: chaveAlvo,
      nome: nomeResolvido,
      handle: handleResolvido,
      email: '',
      fotoPerfil: resolverUrlMidiaApi(
        dtoPerfil.fotoPerfil ? String(dtoPerfil.fotoPerfil) : null
      ),
      biografiaGamer: dtoPerfil.biografiaGamer
        ? String(dtoPerfil.biografiaGamer)
        : '',
      quantidadeSeguidores: Number(
        dtoPerfil.quantidadeSeguidores ?? seguidores.length
      ),
      quantidadeSeguindo: Number(dtoPerfil.quantidadeSeguindo ?? seguindo.length),
      seguidores,
      seguindo,
      totalJogos: Number(dtoPerfil.totalJogos ?? atividadeRecente.length),
      jogosFinalizadosAno: Number(dtoPerfil.jogosFinalizadosAno ?? 0),
      totalAvaliacoes: Number(dtoPerfil.totalAvaliacoes ?? 0),
      totalReviews: Number(dtoPerfil.totalReviews ?? reviewsPublicadas.length),
      totalPretendeJogar: Number(dtoPerfil.totalPretendeJogar ?? 0),
      mediaFogueirasUsuario: Number(dtoPerfil.mediaFogueirasUsuario ?? 0),
      favoritos: favoritosBackend,
      pretendeJogar: [],
      atividadeRecente,
      distribuicaoNotas,
      reviewsPublicadas,
      seguindoAtualmente: Boolean(dtoPerfil.seguindoAtualmente),
      tipoPerfil: normalizarTipoPerfil(dtoPerfil.tipoPerfil),
    };
  }

  // Fallback para descoberta a partir de posts caso o endpoint ainda retorne 404
  const [resPostsRecentes, resVitrine] = await Promise.allSettled([
    postsApi.listarRecentes(100),
    vitrineApi.obterHome(),
  ]);

  const postsColetados = new Map<number, PostBackendDto>();
  if (
    resPostsRecentes.status === 'fulfilled' &&
    Array.isArray(resPostsRecentes.value)
  ) {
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
      if (p.autorCodigo && p.autorCodigo === limpo) return true;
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

  const idResolvido = postsDoUsuario[0]?.idUsuario || 0;
  const customAutor = obterDadosCustomizadosDeAutor(
    idResolvido || limpo,
    postsDoUsuario[0]?.autorHandle ?? limpo,
    postsDoUsuario[0]?.autorNome
  );

  const nomeResolvido =
    customAutor.nome?.trim() || postsDoUsuario[0]?.autorNome?.trim() || '';

  if (!nomeResolvido) {
    return null;
  }

  const handleResolvido =
    postsDoUsuario[0]?.autorHandle?.trim() ||
    `@${normalizarHandleUsuario(nomeResolvido) || 'viajante'}`;

  const fotoResolvida =
    customAutor.fotoPerfil ??
    resolverUrlMidiaApi(
      postsDoUsuario.find((p) => p.autorFotoPerfil)?.autorFotoPerfil ?? null
    );

  const bioResolvida = customAutor.biografiaGamer ?? '';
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
        dataRegistro:
          formatarDataCurtaAtividade(post.dataCriacao) || post.tempoAtras,
        atualizadoEmIso: post.dataCriacao,
      });
    }
  }

  const jogosDoJogador = Array.from(mapaJogos.values());
  const chaveAlvo = idResolvido ? String(idResolvido) : handleAlvo;
  const seguidores = mesclarConexoesComLocais(
    [],
    listarSeguidoresLocaisDe(chaveAlvo, handleResolvido).map((r) => ({
      id: r.seguidorId,
      nome: r.seguidorNome,
      handle: r.seguidorHandle,
      fotoPerfil: r.seguidorFoto,
    }))
  );
  const seguindo = mesclarConexoesComLocais(
    [],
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
    totalAvaliacoes > 0 ? Number((somaNotas / totalAvaliacoes).toFixed(1)) : 0;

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
    totalJogos: jogosDoJogador.length,
    jogosFinalizadosAno,
    totalAvaliacoes,
    totalReviews: reviewsPublicadas.length,
    totalPretendeJogar: 0,
    mediaFogueirasUsuario,
    favoritos: [],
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
  /** Estado exibido na tela (vindo do backend); decide entre seguir e deixar de seguir. */
  seguindoAtualmente: boolean;
}): Promise<boolean> {
  const desejaSeguir = !alvo.seguindoAtualmente;
  const alvoLocal = {
    id: alvo.chaveIdentificador,
    nome: alvo.nome,
    handle: alvo.handle,
    fotoPerfil: alvo.fotoPerfil,
  };

  definirSeguirLocal(alvoLocal, desejaSeguir);

  if (alvo.id > 0) {
    try {
      const resposta = await clienteApi<{
        idAlvo: number;
        seguindo: boolean;
        quantidadeSeguidores: number;
      }>(ENDPOINTS_API.USUARIOS.SEGUIR(alvo.id), {
        method: desejaSeguir ? 'POST' : 'DELETE',
      });
      if (typeof resposta?.seguindo === 'boolean') {
        definirSeguirLocal(alvoLocal, resposta.seguindo);
        return resposta.seguindo;
      }
    } catch {
      // Mantém estado local caso o endpoint esteja offline
    }
  }

  return desejaSeguir;
}
