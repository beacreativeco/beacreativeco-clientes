// PUT    /api/perfil/foto   (corpo = JPEG quadrado, já recortado e comprimido no navegador)
// DELETE /api/perfil/foto   → tira a foto (volta às iniciais)
// Foto de perfil em perfil/<uuid>.jpg; apaga a anterior. Serve aos dois lados:
// a Bea grava em admins.foto_url; o cliente (login ativo) em clientes.contato_foto_url.
import { rota, ErroHttp, responder } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { usuarioDaSessao } from '../../_lib/auth.js';
import { CHAVE_PERFIL, LIMITE_FOTO_PERFIL_MB, urlDaChave, chaveDaUrl } from '../../_lib/integracoes/armazenamento/midias.js';

const LIMITE = LIMITE_FOTO_PERFIL_MB * 1024 * 1024;

// De quem é a foto: devolve { linha, coluna } (onde gravar) ou { resposta } (erro pronto).
async function donoDaFoto(request, env) {
  const { usuario, resposta } = await usuarioDaSessao(request, env);
  if (resposta) return { resposta };
  const { id } = usuario;

  const admins = await rest(env, `admins?select=user_id&user_id=eq.${id}`);
  if (admins?.length) return { linha: `admins?user_id=eq.${id}`, coluna: 'foto_url' };

  const [cliente] = (await rest(env, `clientes?select=id&user_id=eq.${id}&login_ativo=is.true`)) ?? [];
  if (cliente) return { linha: `clientes?id=eq.${cliente.id}`, coluna: 'contato_foto_url' };

  return { resposta: responder(403, 'Seu acesso não está ativo no momento.') };
}

const OPCOES = { precisa: ['MIDIAS'], login: ({ request, env }) => donoDaFoto(request, env) };

export const onRequestPut = rota(OPCOES, async ({ request, env, acesso: dono }) => {
  const tipo = (request.headers.get('Content-Type') || '').split(';')[0].trim();
  if (tipo !== 'image/jpeg') throw new ErroHttp(400, 'A foto precisa ser JPG.');
  if (Number(request.headers.get('Content-Length')) > LIMITE) throw new ErroHttp(413, `A foto passou de ${LIMITE_FOTO_PERFIL_MB} MB.`);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0) throw new ErroHttp(400, 'Arquivo vazio.');
  if (bytes.byteLength > LIMITE) throw new ErroHttp(413, `A foto passou de ${LIMITE_FOTO_PERFIL_MB} MB.`);

  const chave = `perfil/${crypto.randomUUID()}.jpg`;
  await env.MIDIAS.put(chave, bytes, { httpMetadata: { contentType: 'image/jpeg' } });
  const fotoUrl = urlDaChave(chave);
  await trocarFoto(env, dono, fotoUrl);
  return { foto_url: fotoUrl };
});

export const onRequestDelete = rota(OPCOES, async ({ env, acesso: dono }) => {
  await trocarFoto(env, dono, null);
  return { foto_url: null };
});

// Grava a nova no banco e só então apaga a anterior (nunca fica link quebrado no meio).
async function trocarFoto(env, { linha, coluna }, fotoUrl) {
  const [atual] = (await rest(env, `${linha}&select=${coluna}`)) ?? [];
  await rest(env, linha, { metodo: 'PATCH', corpo: { [coluna]: fotoUrl }, retornar: false });
  const anterior = chaveDaUrl(atual?.[coluna]);
  if (CHAVE_PERFIL.test(anterior)) await env.MIDIAS.delete(anterior);
}
