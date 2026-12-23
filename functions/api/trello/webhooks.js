// POST /api/trello/webhooks → { webhooks: { quadros, criados, removidos, falharam } | null, faltando? }
// Deixa um webhook do Trello para cada quadro ligado a um cliente (e nenhum para os outros).
// Chamado pela página Clientes depois de salvar e pelo Calendário depois de sincronizar.
// Só a admin, e só na produção: no Preview e no localhost não faz nada (os webhooks são
// os da produção; mexer neles daqui apagaria ou duplicaria os avisos do site oficial).
import { rota, ErroHttp } from '../../_lib/http.js';
import { ehProducao } from '../../_lib/ambiente.js';
import { webhookConfigurado, variaveisFaltando, garantirWebhooks } from '../../_lib/integracoes/trello/webhook.js';

export const onRequestPost = rota({ login: 'admin' }, async ({ request, env }) => {
  if (!ehProducao(request)) return { webhooks: null, producao: false };
  if (!webhookConfigurado(env)) return { webhooks: null, faltando: variaveisFaltando(env) };

  try {
    return { webhooks: await garantirWebhooks(env) };
  } catch (err) {
    console.error('webhooks do Trello', err);
    throw new ErroHttp(502, err.message || 'Não foi possível ligar os avisos do Trello.');
  }
});
