// PUT /api/conversa/arquivo?conteudo_id=<uuid>   (corpo = o arquivo, já otimizado no navegador)
// PUT /api/conversa/arquivo?cliente_id=<uuid>    (mensagem sem conteúdo, na conversa do cliente)
// Guarda uma imagem de referência ou um áudio da conversa e devolve { arquivo_url }:
//   com conteúdo: <pasta do conteúdo>/<conteudo_id>/conversa/<uuid>.<ext> (segue o conteúdo)
//   sem conteúdo: conversa/<cliente_id>/<uuid>.<ext> (o R2 apaga 30 dias depois)
// A mensagem é criada depois pelo navegador, e o RLS confere que o arquivo é da pasta certa.
import { rota, ErroHttp, UUID } from '../../_lib/http.js';
import { exigirAcessoConversa, exigirAcessoConversaDoCliente } from '../../_lib/auth.js';
import { rest } from '../../_lib/banco.js';
import { TIPOS_CONVERSA, urlDaChave, pastaDoConteudo, expiraEm } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPut = rota(
  {
    precisa: ['MIDIAS'],
    invalido: 'Conversa inválida.',
    // Com conteudo_id vale ele; sem, o cliente_id é obrigatório.
    query: {
      conteudo_id: (id) => !id || UUID.test(id),
      cliente_id: (id, query) => Boolean(query.conteudo_id) || Boolean(id && UUID.test(id)),
    },
    // Acesso depende da conversa pedida: a admin, ou o cliente dono dela (regras do RLS).
    login: ({ request, env, query }) =>
      query.conteudo_id
        ? exigirAcessoConversa(request, env, query.conteudo_id)
        : exigirAcessoConversaDoCliente(request, env, query.cliente_id),
  },
  async ({ request, env, query: { conteudo_id: conteudoId, cliente_id: clienteId } }) => {
    const tipo = (request.headers.get('Content-Type') || '').split(';')[0].trim();
    const regra = TIPOS_CONVERSA[tipo];
    if (!regra) throw new ErroHttp(400, 'Só entram imagens JPG e áudios M4A ou WEBM.');

    const grande = `O arquivo passou de ${regra.limiteMb} MB.`;
    const tamanho = Number(request.headers.get('Content-Length'));
    if (tamanho > regra.limiteMb * 1024 * 1024) throw new ErroHttp(413, grande);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength === 0) throw new ErroHttp(400, 'Arquivo vazio.');
    if (bytes.byteLength > regra.limiteMb * 1024 * 1024) throw new ErroHttp(413, grande);

    let chave;
    let pasta;
    if (conteudoId) {
      const [conteudo] = (await rest(env, `conteudos?select=status,na_vitrine&id=eq.${conteudoId}`)) ?? [];
      pasta = pastaDoConteudo(conteudo ?? {});
      chave = `${pasta}/${conteudoId}/conversa/${crypto.randomUUID()}.${regra.ext}`;
    } else {
      pasta = 'conversa';
      chave = `conversa/${clienteId}/${crypto.randomUUID()}.${regra.ext}`;
    }
    await env.MIDIAS.put(chave, bytes, { httpMetadata: { contentType: tipo } });
    return {
      arquivo_url: urlDaChave(chave),
      arquivo_mb: Math.round((bytes.byteLength / 1024 / 1024) * 100) / 100,
      arquivo_expira_em: expiraEm(pasta),
    };
  },
);
