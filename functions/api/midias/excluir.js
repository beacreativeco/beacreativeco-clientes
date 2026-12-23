// POST /api/midias/excluir  { midia_id }
// Apaga o arquivo do R2 e a linha em `midias`.
import { rota, ErroHttp } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { CHAVE, chaveDaUrl } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPost = rota(
  { login: 'admin', precisa: ['MIDIAS'], corpo: { midia_id: ['uuid', 'Mídia inválida.'] } },
  async ({ env, corpo: { midia_id: midiaId } }) => {
    const [midia] = (await rest(env, `midias?select=id,arquivo_url,otimizado_url&id=eq.${midiaId}`)) ?? [];
    if (!midia) throw new ErroHttp(404, 'Mídia não encontrada.');

    const chaves = [midia.arquivo_url, midia.otimizado_url].map(chaveDaUrl).filter((c) => CHAVE.test(c));
    if (chaves.length) await env.MIDIAS.delete(chaves);
    await rest(env, `midias?id=eq.${midiaId}`, { metodo: 'DELETE', retornar: false });

    return { ok: true };
  },
);
