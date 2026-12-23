// Acesso ao Supabase (PostgREST) com a chave secreta do servidor.
import { ErroHttp } from './http.js';

// Chaves novas (sb_secret_...) vão só no apikey; as antigas (JWT) também no Authorization.
export function cabecalhosServidor(env) {
  const chave = env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: chave };
  if (chave.startsWith('eyJ')) h.Authorization = `Bearer ${chave}`;
  return h;
}

// GET/POST/PATCH/DELETE no PostgREST com a chave secreta. Devolve o JSON ou null.
// `prefer` soma ao Prefer (ex.: 'resolution=merge-duplicates' para inserir ou atualizar).
export async function rest(env, caminho, { metodo = 'GET', corpo, retornar = true, prefer } = {}) {
  const headers = { ...cabecalhosServidor(env) };
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  if (metodo !== 'GET') headers.Prefer = [retornar ? 'return=representation' : 'return=minimal', prefer].filter(Boolean).join(',');

  const resp = await fetch(`${env.SUPABASE_URL}/rest/v1/${caminho}`, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!resp.ok) {
    console.error('supabase', metodo, caminho, resp.status, await resp.text());
    throw new Error('Falha ao falar com o banco.');
  }
  return retornar && resp.status !== 204 ? resp.json() : null;
}

/**
 * Chama uma função do banco COM O LOGIN de quem pediu (não como servidor): valem o RLS e as
 * regras da função, como na tela. A chave do servidor vai só no apikey (o gateway do Supabase
 * pede uma chave do projeto); quem decide o papel é o JWT da pessoa no Authorization, e um
 * token inválido volta 401, nunca cai para a chave de serviço (conferido em testes/banco.test.js).
 * Devolve o resultado da função. Erros viram ErroHttp: 401 → sessão expirada; P0001 (mensagem
 * escrita no banco para a pessoa ler) → 400 com ela; qualquer outro → 400 com `falha`.
 */
export async function rpcComoUsuario(env, token, funcao, parametros, falha = 'Não foi possível concluir.') {
  const resp = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${funcao}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(parametros),
  });
  const corpo = await resp.json().catch(() => null);
  if (resp.ok) return corpo;
  if (resp.status === 401) throw new ErroHttp(401, 'Sua sessão expirou. Entre de novo.');
  throw new ErroHttp(400, corpo?.code === 'P0001' ? corpo.message : falha);
}
