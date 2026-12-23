// POST /api/trello/sincronizar  { cliente_id? }   (sem cliente_id: todos os clientes ligados a um quadro)
// Trello → sistema, todos os quadros de uma vez (regras em functions/_lib/integracoes/trello/sincronizar.js).
// Chamado ao abrir o Calendário e pelo botão. Com o webhook ligado, o Trello já avisa cada
// mudança sozinho (/api/trello/webhook); isto fica como conferência geral.
import { rota, ErroHttp, UUID } from '../../_lib/http.js';
import { rest } from '../../_lib/banco.js';
import { trelloConfigurado } from '../../_lib/integracoes/trello/trello.js';
import { sincronizarQuadro } from '../../_lib/integracoes/trello/sincronizar.js';

// cliente_id vazio (ou ausente) = todos os clientes.
const CORPO = { cliente_id: [(id) => !id || UUID.test(id), 'Cliente inválido.'] };

export const onRequestPost = rota({ login: 'admin', corpo: CORPO }, async ({ env, corpo }) => {
  if (!trelloConfigurado(env)) throw new ErroHttp(500, 'O Trello ainda não foi configurado no servidor.');
  const so = corpo.cliente_id;

  const clientes = await rest(
    env,
    `clientes?select=id,nome,trello_board_id&trello_board_id=not.is.null${so ? `&id=eq.${so}` : ''}&order=nome`,
  );

  const resultado = [];
  for (const cliente of clientes ?? []) {
    try {
      resultado.push({ cliente: cliente.nome, ...(await sincronizarQuadro(env, cliente)) });
    } catch (err) {
      console.error('sincronizar', cliente.nome, err);
      resultado.push({ cliente: cliente.nome, erro: err.message || 'Falha ao sincronizar.' });
    }
  }
  return { resultado, em: new Date().toISOString() };
});
