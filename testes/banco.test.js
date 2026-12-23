// rpcComoUsuario (functions/_lib/banco.js) no banco de dev: a função do banco roda com o login de
// quem pediu, nunca como servidor. Só roda com o .dev.vars no banco de dev (senão fica pulado).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pular, ENV_DEV, api, inserir, novoLogin, apagarLogin } from './banco-dev.js';
import { rpcComoUsuario } from '../functions/_lib/banco.js';
import { ErroHttp } from '../functions/_lib/http.js';

const t = {};
before(async () => {
  if (pular) return;
  t.admin = await novoLogin('rpc-admin');
  await inserir('admins', { user_id: t.admin.id, nome: 'Admin RPC' });
  t.outro = await novoLogin('rpc-outro');
});
after(async () => {
  if (t.admin) {
    await api(`/rest/v1/admins?user_id=eq.${t.admin.id}`, { metodo: 'DELETE' });
    await apagarLogin(t.admin.id);
  }
  if (t.outro) await apagarLogin(t.outro.id);
});

const erroHttp = (status, mensagem) => (e) => e instanceof ErroHttp && e.status === status && (!mensagem || e.message === mensagem);

test('rpcComoUsuario roda como a pessoa: a admin logada vê o espaço usado', { skip: pular }, async () => {
  const mb = await rpcComoUsuario(ENV_DEV, t.admin.token, 'espaco_usado', {});
  assert.equal(typeof mb, 'number');
  // Referência: só com a chave do servidor (sem pessoa), a mesma função recusa.
  const comoServidor = await api('/rest/v1/rpc/espaco_usado', { metodo: 'POST', corpo: {} });
  assert.notEqual(comoServidor.status, 200);
});

test('rpcComoUsuario: quem não é admin recebe a recusa da função (400 com a falha padrão)', { skip: pular }, async () => {
  await assert.rejects(rpcComoUsuario(ENV_DEV, t.outro.token, 'espaco_usado', {}, 'Falhou.'), erroHttp(400, 'Falhou.'));
});

test('rpcComoUsuario: token inválido → 401, nunca cai para a chave do servidor', { skip: pular }, async () => {
  await assert.rejects(rpcComoUsuario(ENV_DEV, 'invalido', 'espaco_usado', {}), erroHttp(401, 'Sua sessão expirou. Entre de novo.'));
});

test('rpcComoUsuario: mensagem P0001 do banco chega à pessoa como está', { skip: pular }, async () => {
  await assert.rejects(
    rpcComoUsuario(ENV_DEV, t.outro.token, 'apagar_mensagem', { p_mensagem_id: crypto.randomUUID() }),
    erroHttp(400, 'Você só pode mexer nas suas próprias mensagens.'),
  );
});
