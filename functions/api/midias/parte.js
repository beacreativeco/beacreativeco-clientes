// PUT /api/midias/parte?chave=...&uploadId=...&n=1   (corpo = bytes da parte)
// Devolve { partNumber, etag } para o navegador guardar até concluir.
import { rota, ErroHttp } from '../../_lib/http.js';
import { CHAVE, TAMANHO_PARTE } from '../../_lib/integracoes/armazenamento/midias.js';

const numeroDaParte = (n) => Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= 10000;

export const onRequestPut = rota(
  { login: 'admin', precisa: ['MIDIAS'], invalido: 'Parte inválida.', query: { chave: CHAVE, uploadId: Boolean, n: numeroDaParte } },
  async ({ request, env, query: { chave, uploadId, n } }) => {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > TAMANHO_PARTE) throw new ErroHttp(400, 'Tamanho de parte inválido.');

    try {
      const upload = env.MIDIAS.resumeMultipartUpload(chave, uploadId);
      const parte = await upload.uploadPart(Number(n), bytes);
      return { partNumber: parte.partNumber, etag: parte.etag };
    } catch (err) {
      console.error('uploadPart', err);
      throw new ErroHttp(502, 'Não foi possível guardar esta parte do arquivo.');
    }
  },
);
