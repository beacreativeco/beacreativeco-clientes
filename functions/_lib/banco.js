// Acesso ao Supabase (PostgREST) com a chave secreta do servidor.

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
