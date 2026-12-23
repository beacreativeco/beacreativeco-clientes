// Quem está chamando: sessão do Supabase, admin e acesso às conversas.
import { responder } from './http.js';
import { rest } from './banco.js';

/** O token da sessão do Supabase que o navegador manda (Authorization: Bearer …), ou ''. */
export function tokenDaSessao(request) {
  return (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
}

/**
 * Quem está logado, pelo token da sessão. Devolve { usuario } ou { resposta } (erro pronto).
 * Separa chave do servidor recusada (configuração, 500) de sessão vencida (401): antes as
 * duas viravam "Sua sessão expirou" e sair e entrar de novo não resolvia nada.
 */
export async function usuarioDaSessao(request, env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { resposta: responder(500, 'Servidor sem configuração do Supabase.') };
  }

  const token = tokenDaSessao(request);
  if (!token) return { resposta: responder(401, 'Sua sessão expirou. Entre de novo.') };

  const resp = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` },
  });
  if (resp.ok) return { usuario: await resp.json() };

  // Chave recusada: o Supabase responde "Invalid API key" / "Unregistered API key".
  // Token ruim ou vencido vem como bad_jwt, sem falar em API key.
  const corpo = await resp.text();
  if (/api key/i.test(corpo)) {
    console.error('SUPABASE_SERVICE_ROLE_KEY recusada', resp.status, corpo);
    return { resposta: responder(500, 'Chave do servidor inválida (configuração). Avise o suporte.') };
  }
  return { resposta: responder(401, 'Sua sessão expirou. Entre de novo.') };
}

/**
 * Confere o token da sessão e se o usuário está em `admins`.
 * Devolve { usuario } ou { resposta } (um erro pronto para retornar).
 */
export async function exigirAdmin(request, env) {
  const { usuario, resposta } = await usuarioDaSessao(request, env);
  if (resposta) return { resposta };

  const admins = await rest(env, `admins?select=user_id&user_id=eq.${usuario.id}`);
  if (!admins?.length) return { resposta: responder(403, 'Só a admin pode fazer isso.') };

  return { usuario };
}

/**
 * Quem pode escrever na conversa de um conteúdo: a admin, ou o cliente dono dele
 * (login ativo) quando o conteúdo não está em rascunho. As mesmas regras do RLS.
 * Devolve { autor: 'bea' | 'cliente' } ou { resposta } (um erro pronto para retornar).
 */
export async function exigirAcessoConversa(request, env, conteudoId) {
  const { usuario, resposta } = await usuarioDaSessao(request, env);
  if (resposta) return { resposta };

  const [conteudo] = (await rest(env, `conteudos?select=id,cliente_id,status&id=eq.${conteudoId}`)) ?? [];
  if (!conteudo) return { resposta: responder(404, 'Conteúdo não encontrado.') };

  const admins = await rest(env, `admins?select=user_id&user_id=eq.${usuario.id}`);
  if (admins?.length) return { autor: 'bea' };

  const [cliente] = (await rest(env, `clientes?select=id&user_id=eq.${usuario.id}&login_ativo=is.true&id=eq.${conteudo.cliente_id}`)) ?? [];
  if (!cliente || conteudo.status === 'rascunho') {
    return { resposta: responder(403, 'Você não tem acesso a esta conversa.') };
  }
  return { autor: 'cliente' };
}

/**
 * Quem pode escrever na conversa de um cliente (mensagem sem conteúdo): a admin, ou o
 * próprio cliente com o login ativo. Devolve { autor } ou { resposta }.
 */
export async function exigirAcessoConversaDoCliente(request, env, clienteId) {
  const { usuario, resposta } = await usuarioDaSessao(request, env);
  if (resposta) return { resposta };

  const admins = await rest(env, `admins?select=user_id&user_id=eq.${usuario.id}`);
  if (admins?.length) {
    const [existe] = (await rest(env, `clientes?select=id&id=eq.${clienteId}`)) ?? [];
    return existe ? { autor: 'bea' } : { resposta: responder(404, 'Cliente não encontrado.') };
  }

  const [cliente] = (await rest(env, `clientes?select=id&user_id=eq.${usuario.id}&login_ativo=is.true&id=eq.${clienteId}`)) ?? [];
  if (!cliente) return { resposta: responder(403, 'Você não tem acesso a esta conversa.') };
  return { autor: 'cliente' };
}
