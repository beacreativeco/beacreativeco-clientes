// Respostas JSON das Pages Functions, validações comuns de entrada e rota(), o caminho único
// de todo endpoint: configuração → login → corpo/query → tratar → erros sempre em JSON.
// Pasta com "_" e sem onRequest: não vira rota.
import { exigirAdmin, usuarioDaSessao } from './auth.js';

export function responder(status, erro, dados = {}) {
  return new Response(JSON.stringify(erro ? { erro } : dados), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Erro esperado: vira { erro: mensagem } com este status (sem console.error, sem Sentry). */
export class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// Mensagem de cada configuração que falta (variável ou binding do Cloudflare).
const FALTANDO = {
  MIDIAS: 'Armazenamento de arquivos não configurado.',
  VAPID_PRIVATE_KEY: 'Notificações não configuradas no servidor (VAPID_PRIVATE_KEY).',
};

const TIPOS = {
  uuid: (v) => typeof v === 'string' && UUID.test(v),
  texto: (v) => typeof v === 'string' && v.length > 0,
};

/**
 * Confere um objeto contra um esquema. Devolve a mensagem do primeiro campo inválido, ou null.
 * Cada campo: 'uuid' | 'texto' | RegExp | (valor, objeto) => boolean, com '?' no fim do nome do tipo
 * para opcional (ausente ou null passa). Mensagem própria: [tipo, 'mensagem']; sem ela, `padrao`.
 */
export function validar(objeto, esquema, padrao) {
  for (const [campo, regra] of Object.entries(esquema)) {
    const [tipo, mensagem = padrao] = Array.isArray(regra) ? regra : [regra];
    const valor = objeto[campo];
    let ok;
    if (typeof tipo === 'string') {
      const opcional = tipo.endsWith('?');
      const conferir = TIPOS[opcional ? tipo.slice(0, -1) : tipo];
      if (!conferir) throw new Error(`Tipo desconhecido no esquema: ${tipo}`);
      ok = (opcional && valor == null) || conferir(valor);
    } else if (tipo instanceof RegExp) {
      ok = tipo.test(valor || '');
    } else {
      ok = tipo(valor, objeto);
    }
    if (!ok) return mensagem;
  }
  return null;
}

/**
 * Monta a função que o Cloudflare chama (onRequestGet, onRequestPost…).
 * opcoes:
 *   login: 'admin' | 'usuario' | 'nenhum'   (obrigatório, para nenhuma rota ficar aberta sem querer)
 *          ou ({ request, env, corpo, query }) => { usuario } | { resposta }: acesso que depende do
 *          recurso pedido (ex.: a conversa); roda DEPOIS de validar o corpo e a query. O que ela
 *          devolve chega ao tratar inteiro em `acesso` (ex.: onde gravar a foto do perfil).
 *   precisa: ['MIDIAS', …]                   configurações conferidas antes de tudo
 *   corpo / query: esquema (ver validar)     corpo JSON / parâmetros da URL
 *   invalido: 'mensagem'                     400 padrão do esquema
 * tratar({ request, env, usuario, acesso, corpo, query, params, waitUntil }) devolve um Response ou um
 * objeto (vira 200 em JSON). ErroHttp vira o status dele; qualquer outro erro, 500 em JSON.
 */
export function rota(opcoes, tratar) {
  const { login, precisa = [], corpo: esquemaCorpo, query: esquemaQuery, invalido = 'Pedido inválido.' } = opcoes;
  if (typeof login !== 'function' && !['admin', 'usuario', 'nenhum'].includes(login)) throw new Error(`rota(): login inválido: ${login}`);

  return async ({ request, env, params, waitUntil }) => {
    try {
      for (const nome of precisa) {
        if (!env[nome]) return responder(500, FALTANDO[nome] ?? `Servidor sem ${nome} configurado.`);
      }

      let usuario = null;
      let acesso = null;
      if (login === 'admin' || login === 'usuario') {
        const r = await (login === 'admin' ? exigirAdmin : usuarioDaSessao)(request, env);
        if (r.resposta) return r.resposta;
        usuario = r.usuario;
        acesso = r;
      }

      // Nome repetido na URL: fica o primeiro, como no searchParams.get().
      const query = {};
      for (const [nome, valor] of new URL(request.url).searchParams) if (!(nome in query)) query[nome] = valor;
      let corpo = null;
      if (esquemaCorpo) {
        const lido = await request.json().catch(() => null);
        corpo = lido && typeof lido === 'object' ? lido : {};
      }
      const erro = (esquemaQuery && validar(query, esquemaQuery, invalido)) || (esquemaCorpo && validar(corpo, esquemaCorpo, invalido));
      if (erro) return responder(400, erro);

      if (typeof login === 'function') {
        const r = await login({ request, env, corpo, query });
        if (r.resposta) return r.resposta;
        usuario = r.usuario ?? null;
        acesso = r;
      }

      const resultado = await tratar({ request, env, usuario, acesso, corpo, query, params, waitUntil });
      return resultado instanceof Response ? resultado : responder(200, null, resultado);
    } catch (err) {
      if (err instanceof ErroHttp) return responder(err.status, err.message);
      console.error('rota', new URL(request.url).pathname, err);
      return responder(500, 'Algo deu errado no servidor. Tente de novo em instantes.');
    }
  };
}
