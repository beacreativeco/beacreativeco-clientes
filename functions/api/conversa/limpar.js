// POST /api/conversa/limpar  { conteudo_id }   (só a admin)
// Antes de excluir um rascunho: tira do R2 todos os arquivos da conversa dele. As mensagens
// escritas só para a Bea (no rascunho) vão embora; as que o cliente já viu (o conteúdo foi
// retirado da aprovação) ficam na conversa dele, sem o conteúdo, com o arquivo como expirado.
import { rota } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { PASTAS } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPost = rota(
  { login: 'admin', precisa: ['MIDIAS'], corpo: { conteudo_id: ['uuid', 'Conteúdo inválido.'] } },
  async ({ env, corpo: { conteudo_id: conteudoId } }) => {
    let apagados = 0;
    for (const prefixo of [...PASTAS.map((p) => `${p}/`), '']) {
      let cursor;
      do {
        const pagina = await env.MIDIAS.list({ prefix: `${prefixo}${conteudoId}/conversa/`, cursor });
        const chaves = pagina.objects.map((o) => o.key);
        if (chaves.length) await env.MIDIAS.delete(chaves);
        apagados += chaves.length;
        cursor = pagina.truncated ? pagina.cursor : undefined;
      } while (cursor);
    }

    await rest(env, `mensagens?conteudo_id=eq.${conteudoId}&so_bea=is.true`, { metodo: 'DELETE', retornar: false });
    await rest(env, `mensagens?conteudo_id=eq.${conteudoId}&arquivo_url=not.is.null`, {
      metodo: 'PATCH',
      retornar: false,
      corpo: { arquivo_expira_em: new Date().toISOString() },
    });

    return { apagados };
  },
);
