// POST /api/midias/concluir  { chave, uploadId, partes: [{ partNumber, etag }] }
// Junta as partes no R2 e registra a mídia no conteúdo (versão atual, última posição).
import { rota, ErroHttp } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { tipoDaChave, conteudoDaChave, urlDaChave, pastaDaChave, expiraEm } from '../../_lib/integracoes/armazenamento/midias.js';

const partesValidas = (partes) =>
  Array.isArray(partes) &&
  partes.length > 0 &&
  partes.length <= 10000 &&
  partes.every((p) => Number.isInteger(p?.partNumber) && typeof p?.etag === 'string');

export const onRequestPost = rota(
  {
    login: 'admin',
    precisa: ['MIDIAS'],
    invalido: 'Upload inválido.',
    corpo: { chave: (chave) => Boolean(conteudoDaChave(chave)), uploadId: Boolean, partes: partesValidas },
  },
  async ({ env, corpo: { chave, uploadId, partes } }) => {
    const conteudoId = conteudoDaChave(chave);

    let objeto;
    try {
      objeto = await env.MIDIAS.resumeMultipartUpload(chave, uploadId).complete(
        partes.map(({ partNumber, etag }) => ({ partNumber, etag })),
      );
    } catch (err) {
      console.error('complete', err);
      throw new ErroHttp(502, 'Não foi possível finalizar o envio do arquivo.');
    }

    const [conteudo] = (await rest(env, `conteudos?select=id,versao_atual&id=eq.${conteudoId}`)) ?? [];
    if (!conteudo) {
      await env.MIDIAS.delete(chave);
      throw new ErroHttp(404, 'O conteúdo foi excluído durante o envio.');
    }

    const ultimas = await rest(
      env,
      `midias?select=ordem&conteudo_id=eq.${conteudoId}&versao=eq.${conteudo.versao_atual}&order=ordem.desc&limit=1`,
    );
    const regra = tipoDaChave(chave);

    const [midia] = await rest(env, 'midias', {
      metodo: 'POST',
      corpo: {
        conteudo_id: conteudoId,
        versao: conteudo.versao_atual,
        tipo: regra?.tipo ?? 'imagem',
        arquivo_url: urlDaChave(chave),
        tamanho_mb: Math.round((objeto.size / 1024 / 1024) * 100) / 100,
        ordem: (ultimas?.[0]?.ordem ?? -1) + 1,
        expira_em: expiraEm(pastaDaChave(chave)),
      },
    });

    return { midia };
  },
);
