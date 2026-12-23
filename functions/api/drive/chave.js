// GET /api/drive/chave   (só a admin)
// Chave de API do Google Picker. O Picker roda no navegador e precisa dela, mas a chave
// não fica no Git nem nos arquivos públicos: vem de GOOGLE_API_KEY (Cloudflare/.dev.vars)
// e só para a Bea logada. No Google Cloud, a chave fica restrita aos sites e à Picker API.
import { rota, ErroHttp } from '../../_lib/http.js';

export const onRequestGet = rota({ login: 'admin' }, ({ env }) => {
  // Configuração conferida depois do login (quem não é admin não fica sabendo dela).
  if (!env.GOOGLE_API_KEY) throw new ErroHttp(500, 'Drive sem chave do Google configurada no servidor.');
  return { chave: env.GOOGLE_API_KEY };
});
