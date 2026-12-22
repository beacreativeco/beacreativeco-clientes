// Respostas JSON das Pages Functions e validações comuns de entrada.
// Pasta com "_" e sem onRequest: não vira rota.

export function responder(status, erro, dados = {}) {
  return new Response(JSON.stringify(erro ? { erro } : dados), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
