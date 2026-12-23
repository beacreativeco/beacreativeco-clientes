// POST /api/conteudo/organizar  { conteudo_id }
// Chamado pela página depois que a situação de um conteúdo muda (enviado, retirado, aprovado,
// pedido de ajuste). Lê o estado no banco e acerta o que fica fora dele:
//   1. arquivos na pasta certa do R2 (trabalho/, aprovados/, vitrine/), com a data em que expiram;
//   2. o cartão do Trello (etiquetas, comentários, link do sistema).
// A Bea ou o cliente dono do conteúdo podem chamar; nada aqui confia no que a página diz.
import { rota } from '../../_lib/http.js';
import { exigirAcessoConversa } from '../../_lib/auth.js';
import { organizarArquivos } from '../../_lib/integracoes/armazenamento/armazenamento.js';
import { refletirNoTrello } from '../../_lib/integracoes/trello/refletir.js';
import { trelloConfigurado } from '../../_lib/integracoes/trello/trello.js';

const OPCOES = {
  corpo: { conteudo_id: ['uuid', 'Conteúdo inválido.'] },
  // Depois de validar o corpo (como sempre foi): a admin, ou o cliente dono do conteúdo fora do rascunho.
  login: ({ request, env, corpo }) => exigirAcessoConversa(request, env, corpo.conteudo_id),
};

export const onRequestPost = rota(OPCOES, async ({ env, corpo: { conteudo_id: conteudoId } }) => {
  // Um não impede o outro: o Trello fora do ar não deixa arquivo na pasta errada, e vice-versa.
  const resultado = {};
  if (env.MIDIAS) {
    try {
      resultado.arquivos = await organizarArquivos(env, conteudoId);
    } catch (err) {
      console.error('organizar arquivos', conteudoId, err);
      resultado.arquivos = { erro: 'Não foi possível organizar os arquivos.' };
    }
  }
  if (trelloConfigurado(env)) {
    try {
      resultado.trello = await refletirNoTrello(env, conteudoId);
    } catch (err) {
      console.error('refletir no Trello', conteudoId, err);
      resultado.trello = { erro: err.message || 'Não foi possível atualizar o Trello.' };
    }
  }
  return resultado;
});
