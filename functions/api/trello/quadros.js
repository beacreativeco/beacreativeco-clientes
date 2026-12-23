// GET /api/trello/quadros → { quadros: [{ id, nome }] }
// Os quadros abertos da conta da Bea, para ligar cada cliente ao dela. Só a admin.
import { rota, ErroHttp } from '../../_lib/http.js';
import { trello, trelloConfigurado, quadroLiberado } from '../../_lib/integracoes/trello/trello.js';

export const onRequestGet = rota({ login: 'admin' }, async ({ env }) => {
  if (!trelloConfigurado(env)) throw new ErroHttp(500, 'O Trello ainda não foi configurado no servidor.');

  try {
    const quadros = await trello(env, '/members/me/boards', { params: { fields: 'name', filter: 'open' } });
    return { quadros: quadros.filter((q) => quadroLiberado(env, q.id)).map((q) => ({ id: q.id, nome: q.name })) };
  } catch (err) {
    throw new ErroHttp(502, err.message);
  }
});
