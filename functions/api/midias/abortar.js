// POST /api/midias/abortar  { chave, uploadId }
// Cancela um upload em partes (o R2 descarta o que já tinha chegado).
import { rota } from '../../_lib/http.js';
import { CHAVE } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPost = rota(
  { login: 'admin', precisa: ['MIDIAS'], invalido: 'Upload inválido.', corpo: { chave: CHAVE, uploadId: Boolean } },
  async ({ env, corpo: { chave, uploadId } }) => {
    try {
      await env.MIDIAS.resumeMultipartUpload(chave, uploadId).abort();
    } catch (err) {
      console.error('abort', err); // já concluído ou já cancelado: nada a fazer
    }
    return { ok: true };
  },
);
