// POST /api/conversa/apagar  { mensagem_id }
// Apaga uma mensagem da conversa e, se tinha áudio ou imagem, tira o arquivo do R2.
// Quem decide se pode é o banco: chamamos apagar_mensagem com o login de quem pediu
// (não com a chave secreta), então valem as mesmas regras da tela.
import { rota } from '../../_lib/http.js';
import { tokenDaSessao } from '../../_lib/auth.js';
import { rpcComoUsuario } from '../../_lib/banco.js';
import { CHAVE_CONVERSA, CHAVE_CONVERSA_CLIENTE, chaveDaUrl } from '../../_lib/integracoes/armazenamento/midias.js';

export const onRequestPost = rota(
  { login: 'usuario', corpo: { mensagem_id: ['uuid', 'Mensagem inválida.'] } },
  async ({ request, env, corpo: { mensagem_id: mensagemId } }) => {
    const arquivoUrl = await rpcComoUsuario(
      env,
      tokenDaSessao(request),
      'apagar_mensagem',
      { p_mensagem_id: mensagemId },
      'Não foi possível apagar a mensagem.',
    );

    const chave = chaveDaUrl(arquivoUrl);
    if (env.MIDIAS && (CHAVE_CONVERSA.test(chave) || CHAVE_CONVERSA_CLIENTE.test(chave))) await env.MIDIAS.delete(chave);
    return { ok: true };
  },
);
