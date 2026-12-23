// rota() de functions/_lib/http.js, sem banco: o fetch do Supabase é trocado por um falso que
// conhece dois tokens (admin e cliente). Confere login, esquema, ErroHttp e o 500 sem stack.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { rota, ErroHttp, validar } from '../functions/_lib/http.js';

const env = { SUPABASE_URL: 'https://banco.teste', SUPABASE_SERVICE_ROLE_KEY: 'falsa', MIDIAS: {} };
const USUARIOS = { 'token-admin': { id: 'id-admin' }, 'token-cliente': { id: 'id-cliente' } };

let fetchOriginal;
let consoleOriginal;
beforeEach(() => {
  fetchOriginal = globalThis.fetch;
  consoleOriginal = console.error;
  console.error = () => {};
  globalThis.fetch = async (url, { headers } = {}) => {
    const u = new URL(url);
    if (u.pathname === '/auth/v1/user') {
      const usuario = USUARIOS[(headers.Authorization || '').replace('Bearer ', '')];
      return usuario ? Response.json(usuario) : new Response('{"error_code":"bad_jwt"}', { status: 401 });
    }
    if (u.pathname === '/rest/v1/admins') {
      return Response.json(u.searchParams.get('user_id') === 'eq.id-admin' ? [{ user_id: 'id-admin' }] : []);
    }
    throw new Error(`fetch inesperado: ${url}`);
  };
});
afterEach(() => {
  globalThis.fetch = fetchOriginal;
  console.error = consoleOriginal;
});

const chamar = (fn, { token, corpo, query = '' } = {}) =>
  fn({
    env,
    params: {},
    waitUntil: () => {},
    request: new Request(`https://site.teste/api/x${query}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    }),
  });

const respostaDe = async (r) => ({ status: r.status, corpo: await r.json(), tipo: r.headers.get('Content-Type') });
const ok = rota({ login: 'admin' }, () => ({ ok: true }));

test('rota: sem login → 401', async () => {
  const r = await respostaDe(await chamar(ok));
  assert.equal(r.status, 401);
  assert.deepEqual(r.corpo, { erro: 'Sua sessão expirou. Entre de novo.' });
});

test('rota: login de quem não é admin → 403; admin passa', async () => {
  const r = await respostaDe(await chamar(ok, { token: 'token-cliente' }));
  assert.equal(r.status, 403);
  assert.deepEqual(r.corpo, { erro: 'Só a admin pode fazer isso.' });
  assert.deepEqual((await respostaDe(await chamar(ok, { token: 'token-admin' }))).corpo, { ok: true });
});

test("rota: login 'usuario' aceita qualquer sessão e entrega o usuário", async () => {
  const fn = rota({ login: 'usuario' }, ({ usuario }) => ({ id: usuario.id }));
  assert.deepEqual((await respostaDe(await chamar(fn, { token: 'token-cliente' }))).corpo, { id: 'id-cliente' });
});

test('rota: configuração faltando → 500 com a mensagem dela, antes do login', async () => {
  const fn = rota({ login: 'admin', precisa: ['MIDIAS'] }, () => ({}));
  const r = await respostaDe(await fn({ env: { ...env, MIDIAS: undefined }, request: new Request('https://site.teste/api/x') }));
  assert.equal(r.status, 500);
  assert.deepEqual(r.corpo, { erro: 'Armazenamento de arquivos não configurado.' });
});

test('rota: corpo inválido → 400 com a mensagem do campo ou a padrão', async () => {
  const fn = rota(
    {
      login: 'admin',
      invalido: 'Upload inválido.',
      corpo: { conteudo_id: ['uuid', 'Conteúdo inválido.'], nome: 'texto?', uploadId: 'texto' },
    },
    ({ corpo }) => ({ recebido: corpo }),
  );
  const id = crypto.randomUUID();
  const casos = [
    [{}, 'Conteúdo inválido.'],
    [{ conteudo_id: 'abc' }, 'Conteúdo inválido.'],
    [{ conteudo_id: id, nome: 5, uploadId: 'u' }, 'Upload inválido.'],
    [{ conteudo_id: id }, 'Upload inválido.'],
    ['isto não é json', 'Conteúdo inválido.'],
  ];
  for (const [corpo, mensagem] of casos) {
    const r = await respostaDe(await chamar(fn, { token: 'token-admin', corpo }));
    assert.equal(r.status, 400, JSON.stringify(corpo));
    assert.deepEqual(r.corpo, { erro: mensagem });
  }
  const valido = { conteudo_id: id, uploadId: 'u', extra: [1] };
  assert.deepEqual((await respostaDe(await chamar(fn, { token: 'token-admin', corpo: valido }))).corpo, { recebido: valido });
});

test('rota: query inválida → 400; RegExp e função no esquema', async () => {
  const fn = rota({ login: 'admin', invalido: 'Parte inválida.', query: { chave: /^ok$/, n: (v) => Number(v) >= 1 } }, () => ({ ok: 1 }));
  assert.equal((await chamar(fn, { token: 'token-admin', query: '?chave=nao&n=1' })).status, 400);
  assert.equal((await chamar(fn, { token: 'token-admin', query: '?chave=ok&n=0' })).status, 400);
  assert.equal((await chamar(fn, { token: 'token-admin', query: '?chave=ok&n=2' })).status, 200);
});

test('rota: ErroHttp → o status e a mensagem dele', async () => {
  const fn = rota({ login: 'admin' }, () => {
    throw new ErroHttp(404, 'Conteúdo não encontrado.');
  });
  const r = await respostaDe(await chamar(fn, { token: 'token-admin' }));
  assert.equal(r.status, 404);
  assert.deepEqual(r.corpo, { erro: 'Conteúdo não encontrado.' });
});

test('rota: erro inesperado → 500 em JSON, sem stack nem a mensagem interna', async () => {
  const fn = rota({ login: 'nenhum' }, async () => {
    throw new Error('segredo interno: senha=123');
  });
  const resp = await chamar(fn);
  const texto = await resp.clone().text();
  const r = await respostaDe(resp);
  assert.equal(r.status, 500);
  assert.match(r.tipo, /^application\/json/);
  assert.deepEqual(Object.keys(r.corpo), ['erro']);
  assert.doesNotMatch(texto, /segredo|senha|\bat\b|http\.test\.js|stack/);
});

test("rota: login é obrigatório e só 'admin', 'usuario' ou 'nenhum'", () => {
  assert.throws(() => rota({}, () => {}));
  assert.throws(() => rota({ login: 'cliente' }, () => {}));
});

test('validar: opcional aceita ausente e null, não aceita tipo errado', () => {
  assert.equal(validar({}, { a: 'uuid?' }, 'x'), null);
  assert.equal(validar({ a: null }, { a: 'texto?' }, 'x'), null);
  assert.equal(validar({ a: 1 }, { a: 'texto?' }, 'x'), 'x');
  assert.throws(() => validar({}, { a: 'numero' }, 'x'));
});

test('rota: login como função roda depois de validar e recebe a query', async () => {
  const vistos = [];
  const fn = rota(
    {
      invalido: 'Conversa inválida.',
      query: { id: 'uuid' },
      login: ({ query }) => {
        vistos.push(query.id);
        return query.id.startsWith('0') ? { usuario: { id: 'u' } } : { resposta: new Response('{"erro":"sem acesso"}', { status: 403 }) };
      },
    },
    ({ usuario, acesso }) => ({ id: usuario.id, acesso }),
  );
  assert.equal((await chamar(fn, { query: '?id=x' })).status, 400);
  assert.deepEqual(vistos, [], 'com a query inválida o acesso nem é conferido');
  const negado = `?id=${'1'.repeat(8)}-1111-4111-8111-111111111111`;
  assert.equal((await chamar(fn, { query: negado })).status, 403);
  const liberado = `?id=${'0'.repeat(8)}-1111-4111-8111-111111111111`;
  assert.deepEqual((await respostaDe(await chamar(fn, { query: liberado }))).corpo, { id: 'u', acesso: { usuario: { id: 'u' } } });
});

test('validar: a função do campo recebe o objeto inteiro', () => {
  const esquema = { b: (v, o) => Boolean(o.a) || v === 'ok' };
  assert.equal(validar({ a: 1 }, esquema, 'x'), null);
  assert.equal(validar({ b: 'ok' }, esquema, 'x'), null);
  assert.equal(validar({}, esquema, 'x'), 'x');
});
