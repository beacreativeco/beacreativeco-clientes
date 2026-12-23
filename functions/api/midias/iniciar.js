// POST /api/midias/iniciar  { conteudo_id, nome, tipo, tamanho }
// Abre um upload em partes no R2 e devolve { chave, uploadId, tamanhoParte }.
import { rota, ErroHttp } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { TIPOS, LIMITE_MB, TAMANHO_PARTE, pastaDoConteudo } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPost = rota(
  {
    login: 'admin',
    precisa: ['MIDIAS'],
    corpo: {
      conteudo_id: ['uuid', 'Conteúdo inválido.'],
      tipo: [(tipo) => Boolean(TIPOS[tipo]), 'Só entram arquivos já otimizados (JPG ou MP4).'],
      tamanho: [(tamanho) => Number.isFinite(tamanho) && tamanho > 0, 'Arquivo vazio.'],
    },
  },
  async ({ env, corpo }) => {
    const { conteudo_id: conteudoId, nome, tipo, tamanho } = corpo;
    const regra = TIPOS[tipo];
    if (tamanho > LIMITE_MB[regra.tipo] * 1024 * 1024) {
      throw new ErroHttp(
        413,
        `Mesmo comprimido, o arquivo passou de ${LIMITE_MB[regra.tipo]} MB.` +
          (regra.tipo === 'video' ? ' Encurte o vídeo ou deixe só no Drive.' : ''),
      );
    }

    const [conteudo] = (await rest(env, `conteudos?select=id,status,na_vitrine&id=eq.${conteudoId}`)) ?? [];
    if (!conteudo) throw new ErroHttp(404, 'Conteúdo não encontrado.');

    // Já nasce na pasta da situação do conteúdo (trabalho/, aprovados/ ou vitrine/).
    const chave = `${pastaDoConteudo(conteudo)}/${conteudoId}/${crypto.randomUUID()}.${regra.ext}`;
    const upload = await env.MIDIAS.createMultipartUpload(chave, {
      httpMetadata: { contentType: tipo },
      customMetadata: { nome: String(nome || `arquivo.${regra.ext}`).slice(0, 200) },
    });

    return { chave, uploadId: upload.uploadId, tamanhoParte: TAMANHO_PARTE };
  },
);
