// POST /api/push/teste   (quem está logado)
// "Enviar notificação de teste" (seção Notificações do perfil): manda um aviso para todos os
// aparelhos de quem pediu. Só para os próprios aparelhos, então vale também no Preview.
import { rota, ErroHttp } from '../../_lib/http.js';
import { avisarUsuario } from '../../_lib/integracoes/webpush.js';

export const onRequestPost = rota({ login: 'usuario', precisa: ['VAPID_PRIVATE_KEY'] }, async ({ request, env, usuario }) => {
  // Tocar no teste volta para a página de onde ele foi pedido (só caminhos do próprio site).
  const voltar = new URL(request.url).searchParams.get('voltar') ?? '';
  const entregues = await avisarUsuario(env, usuario.id, {
    titulo: 'BeaCreative',
    corpo: 'Notificação de teste. Está tudo certo: os avisos vão chegar aqui.',
    url: /^\/(?!\/)[\w\-/?=&.]*$/.test(voltar) ? voltar : '/',
    tag: 'teste',
  });
  if (!entregues) throw new ErroHttp(404, 'Nenhum aparelho com as notificações ativadas. Ative neste aparelho e tente de novo.');
  return { entregues };
});
