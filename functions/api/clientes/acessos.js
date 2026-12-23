// GET /api/clientes/acessos (só a admin)
//   → { pendentes: [cliente_id, ...] }: clientes convidados que nunca abriram o link
//     (a página Clientes mostra "Convite pendente" com "Reenviar convite").
import { rota } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { usuarioDoAuth, convitePendente } from '../../_lib/acesso.js';

export const onRequestGet = rota({ login: 'admin' }, async ({ env }) => {
  const clientes = (await rest(env, 'clientes?select=id,user_id&user_id=not.is.null&arquivado_em=is.null')) ?? [];
  const situacoes = await Promise.all(
    clientes.map(async (c) => {
      try {
        const usuario = await usuarioDoAuth(env, c.user_id);
        return usuario && convitePendente(usuario) ? c.id : null;
      } catch {
        return null; // na dúvida, a tela continua como estava ("Acesso ativo")
      }
    }),
  );
  return { pendentes: situacoes.filter(Boolean) };
});
