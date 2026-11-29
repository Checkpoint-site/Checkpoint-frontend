import React, { useEffect, useRef, useState } from 'react';
import { Botao, CampoTexto, IconeFechar, URL_AVATAR_ANONIMO } from '@shared/ui';
import type { PerfilUsuario } from '../model/tipos';

export interface DadosEdicaoPerfilSubmetidos extends Partial<PerfilUsuario> {
  arquivoFoto?: File | null;
  removerFoto?: boolean;
}

interface ModalEditarPerfilProps {
  aberto: boolean;
  perfil: PerfilUsuario;
  aoFechar: () => void;
  aoSalvar: (novosDados: DadosEdicaoPerfilSubmetidos) => void;
}

const TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024; // 10 MB
const DIMENSAO_AVATAR_PX = 320;

function converterDataUrlParaArquivo(
  dataUrl: string,
  arquivoOriginal: File
): File {
  try {
    const partes = dataUrl.split(',');
    if (partes.length < 2) return arquivoOriginal;
    const cabecalho = partes[0];
    const matchMime = /data:(image\/[a-zA-Z0-9.+-]+);base64/i.exec(cabecalho);
    if (!matchMime) return arquivoOriginal;

    const mime = matchMime[1].toLowerCase();
    const binarioStr = atob(partes[1]);
    const bytes = new Uint8Array(binarioStr.length);
    for (let i = 0; i < binarioStr.length; i += 1) {
      bytes[i] = binarioStr.charCodeAt(i);
    }

    const extensao = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'webp';
    const baseNome = arquivoOriginal.name.replace(/\.[^.]+$/, '') || 'avatar';
    return new File([bytes], `${baseNome}.${extensao}`, { type: mime });
  } catch {
    return arquivoOriginal;
  }
}

function lerArquivoComoDataUrl(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => {
      if (typeof leitor.result === 'string') {
        resolve(leitor.result);
      } else {
        reject(new Error('Falha ao ler os bytes da imagem.'));
      }
    };
    leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    leitor.readAsDataURL(arquivo);
  });
}

async function processarImagemAvatar(arquivo: File): Promise<string> {
  const dataUrlOriginal = await lerArquivoComoDataUrl(arquivo);

  // Mantém GIF animado intacto ou ambientes sem suporte completo a Canvas (ex.: testes jsdom)
  if (
    arquivo.type === 'image/gif' ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return dataUrlOriginal;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        if (!img.naturalWidth || !img.naturalHeight) {
          resolve(dataUrlOriginal);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = DIMENSAO_AVATAR_PX;
        canvas.height = DIMENSAO_AVATAR_PX;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrlOriginal);
          return;
        }

        // Recorte central quadrado (cover) para não achatar a foto
        const menorLado = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - menorLado) / 2;
        const sy = (img.naturalHeight - menorLado) / 2;

        ctx.drawImage(
          img,
          sx,
          sy,
          menorLado,
          menorLado,
          0,
          0,
          DIMENSAO_AVATAR_PX,
          DIMENSAO_AVATAR_PX
        );

        const otimizada = canvas.toDataURL('image/webp', 0.88);
        resolve(
          otimizada && otimizada.startsWith('data:image/')
            ? otimizada
            : dataUrlOriginal
        );
      } catch {
        resolve(dataUrlOriginal);
      }
    };
    img.onerror = () => resolve(dataUrlOriginal);
    img.src = dataUrlOriginal;
  });
}

export const ModalEditarPerfil: React.FC<ModalEditarPerfilProps> = ({
  aberto,
  perfil,
  aoFechar,
  aoSalvar,
}) => {
  const inputArquivoRef = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(perfil.nome);
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(
    perfil.fotoPerfil ?? null
  );
  const [arquivoFotoSelecionado, setArquivoFotoSelecionado] =
    useState<File | null>(null);
  const [fotoRemovida, setFotoRemovida] = useState(false);
  const [nomeArquivoSelecionado, setNomeArquivoSelecionado] = useState<string | null>(
    null
  );
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const [processandoFoto, setProcessandoFoto] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [biografiaGamer, setBiografiaGamer] = useState(
    perfil.biografiaGamer || ''
  );

  useEffect(() => {
    if (!aberto) return;
    setNome(perfil.nome);
    setFotoPerfil(perfil.fotoPerfil ?? null);
    setArquivoFotoSelecionado(null);
    setFotoRemovida(false);
    setNomeArquivoSelecionado(null);
    setErroFoto(null);
    setProcessandoFoto(false);
    setArrastando(false);
    setBiografiaGamer(perfil.biografiaGamer || '');
  }, [aberto, perfil.nome, perfil.fotoPerfil, perfil.biografiaGamer]);

  if (!aberto) return null;

  const carregarArquivoImagem = async (arquivo?: File | null) => {
    if (!arquivo) return;
    setErroFoto(null);

    if (!arquivo.type.startsWith('image/')) {
      setErroFoto('Selecione um arquivo de imagem válido (PNG, JPG, WEBP ou GIF).');
      return;
    }

    if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
      setErroFoto('A imagem deve ter no máximo 10 MB.');
      return;
    }

    setProcessandoFoto(true);
    try {
      const base64Otimizado = await processarImagemAvatar(arquivo);
      const arquivoOtimizado =
        arquivo.type === 'image/gif'
          ? arquivo
          : converterDataUrlParaArquivo(base64Otimizado, arquivo);
      setFotoPerfil(base64Otimizado);
      setArquivoFotoSelecionado(arquivoOtimizado);
      setFotoRemovida(false);
      setNomeArquivoSelecionado(arquivo.name);
    } catch {
      setErroFoto('Não foi possível processar a imagem selecionada.');
    } finally {
      setProcessandoFoto(false);
      if (inputArquivoRef.current) {
        inputArquivoRef.current.value = '';
      }
    }
  };

  const lidarComMudancaArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    void carregarArquivoImagem(arquivo);
  };

  const lidarComDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastando(false);
    const arquivo = e.dataTransfer.files?.[0];
    void carregarArquivoImagem(arquivo);
  };

  const removerFotoAtual = () => {
    setFotoPerfil(null);
    setArquivoFotoSelecionado(null);
    setFotoRemovida(true);
    setNomeArquivoSelecionado(null);
    setErroFoto(null);
    if (inputArquivoRef.current) {
      inputArquivoRef.current.value = '';
    }
  };

  const lidarComSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo || processandoFoto) return;

    aoSalvar({
      nome: nomeLimpo,
      fotoPerfil,
      biografiaGamer: biografiaGamer.trim(),
      arquivoFoto: arquivoFotoSelecionado,
      removerFoto: fotoRemovida && !arquivoFotoSelecionado,
    });
    aoFechar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar Perfil Gamer"
      onClick={aoFechar}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-night-950 border border-night-700/80 rounded-2xl p-6 shadow-2xl relative"
      >
        <div className="flex items-center justify-between pb-4 border-b border-night-800">
          <h2 className="text-lg font-bold text-white">Editar Perfil Gamer</h2>
          <button
            onClick={aoFechar}
            aria-label="Fechar edição de perfil"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-night-400 hover:text-white hover:bg-night-800 transition-colors cursor-pointer"
            type="button"
          >
            <IconeFechar tamanho={16} />
          </button>
        </div>

        <form onSubmit={lidarComSalvar} className="mt-5 space-y-5">
          {/* Upload binário direto da foto de perfil */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-night-300 mb-2">
              Foto de Perfil
            </span>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={lidarComDrop}
              className={`flex flex-col sm:flex-row items-center gap-4 rounded-2xl border p-4 transition-colors ${
                arrastando
                  ? 'border-fire-500 bg-fire-500/10'
                  : 'border-night-800 bg-night-900/65'
              }`}
            >
              <button
                type="button"
                onClick={() => inputArquivoRef.current?.click()}
                title="Clique para trocar a foto"
                className="group relative shrink-0 rounded-full bg-linear-to-tr from-fire-600 via-ember-400 to-fire-400 p-0.5 shadow-lg cursor-pointer"
              >
                <div className="relative h-20 w-20 rounded-full overflow-hidden border-2 border-night-950 bg-night-950">
                  <img
                    src={fotoPerfil || URL_AVATAR_ANONIMO}
                    alt="Prévia da foto de perfil"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = URL_AVATAR_ANONIMO;
                    }}
                  />
                  <div className="absolute inset-0 bg-night-950/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold uppercase tracking-wider text-white">
                    Trocar
                  </div>
                </div>
              </button>

              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <Botao
                    type="button"
                    variante="contorno"
                    tamanho="pequeno"
                    carregando={processandoFoto}
                    onClick={() => inputArquivoRef.current?.click()}
                  >
                    Escolher foto do dispositivo
                  </Botao>

                  {fotoPerfil && (
                    <button
                      type="button"
                      onClick={removerFotoAtual}
                      className="px-2.5 py-1.5 text-xs font-semibold text-night-400 hover:text-red-300 transition-colors cursor-pointer"
                    >
                      Remover foto
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-night-400 truncate">
                  {nomeArquivoSelecionado
                    ? `Arquivo carregado: ${nomeArquivoSelecionado}`
                    : 'PNG, JPG, WEBP ou GIF (até 10 MB) — ou arraste a imagem aqui.'}
                </p>
              </div>

              <input
                ref={inputArquivoRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Selecionar arquivo de foto de perfil"
                onChange={lidarComMudancaArquivo}
                className="hidden"
              />
            </div>

            {erroFoto && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-400">
                {erroFoto}
              </p>
            )}
          </div>

          <CampoTexto
            rotulo="Nome de Exibição"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Seu nome ou gamertag"
            required
          />

          <div>
            <label
              htmlFor="campo-biografia-gamer"
              className="block text-xs font-semibold uppercase tracking-wider text-night-300 mb-1.5"
            >
              Biografia Gamer
            </label>
            <textarea
              id="campo-biografia-gamer"
              value={biografiaGamer}
              onChange={(e) => setBiografiaGamer(e.target.value)}
              rows={3}
              placeholder="Fale sobre seus gêneros favoritos e sua jornada nos jogos..."
              className="w-full bg-night-900 border border-night-700 rounded-xl p-3 text-sm text-white placeholder-night-500 focus:outline-none focus:border-fire-500 transition-colors"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-night-800">
            <Botao
              type="button"
              variante="fantasma"
              tamanho="pequeno"
              onClick={aoFechar}
            >
              Cancelar
            </Botao>
            <Botao
              type="submit"
              variante="primario"
              tamanho="pequeno"
              disabled={processandoFoto}
            >
              Salvar Alterações
            </Botao>
          </div>
        </form>
      </div>
    </div>
  );
};
