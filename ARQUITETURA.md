# Arquitetura

Guia para mexer no código. As regras do produto (situações, armazenamento, segurança, versão,
branches) estão no `CLAUDE.md`; aqui fica onde cada coisa mora e para onde ela vai.

Sem build: HTML, CSS e JS puro. O que está em `public/` é exatamente o que vai ao ar
(Cloudflare Pages); `functions/` vira as rotas `/api/...`; o resto (testes, docs, migrações)
fica fora do site.

## Reorganização em andamento

A estrutura está mudando em etapas, sempre "mover sem mudar" (cada etapa só reorganiza; o
comportamento fica idêntico), na branch `dev`:

| Etapa | O quê | Situação |
| --- | --- | --- |
| 0 | Rede de segurança: este arquivo, Prettier, ESLint, `jsconfig.json`, CI | feita |
| 1 | Back: `rota()` e a nova `functions/_lib/` | feita (todos os endpoints na `rota()`, fora o `midia/[[caminho]]`, de propósito) |
| 2 | Camada de dados no front (`dados/`) | — |
| 3 | Pastas do front (`nucleo/`, `componentes/`, `paginas/`…) | — |
| 4 | CSS em camadas (`@layer`) | — |

## Estrutura alvo

```
public/assets/js/
  nucleo/        supabase, config, auth, erros, tema
  dados/         o ÚNICO lugar que fala com o banco (Supabase) e com /api
  dominio/       regras puras (sem DOM, sem rede): formatos, situações, datas, limites
  componentes/   ui, sino, conversa, previa-instagram, editor-midias, calendario…
  paginas/admin/ e paginas/cliente/   um arquivo por tela, ligado pelo index.html dela

public/assets/css/
  tokens.css  base.css  componentes/*.css  paginas/*.css   (ordem garantida por @layer)

functions/_lib/
  http.js        rota(): lê o corpo, valida, confere o login, erros sempre em JSON e no Sentry
  auth.js        usuarioDaSessao, exigirAdmin (vira exigirMembro na Fase 2)
  banco.js       rest() (chave de serviço) + rpcComoUsuario() (login de quem chamou)
  integracoes/   trello/, webpush, armazenamento
```

**Regra das camadas:** tela só desenha; `dados/` só busca e grava; `dominio/` só decide regras.
Uma página pede a `dados/`, passa o resultado por `dominio/` e entrega a `componentes/`.
`dominio/` não importa nada de fora dele (por isso roda nos testes do Node).

## Mapa do código atual

### `public/assets/js/` (front), agrupado pelo papel que terá

Coluna "Quem usa": quem importa (ou a página HTML que carrega). "Banco" marca quem hoje fala
direto com o Supabase ou com `/api` e terá essa parte levada para `dados/` na etapa 2.

**Núcleo** (`nucleo/`)

| Arquivo | O que faz | Quem usa |
| --- | --- | --- |
| `config.js` | URL e chave publishable do Supabase (dev ou produção pelo endereço), IDs do Google, chave VAPID pública | `supabase.js`, `drive.js`, `notificacoes.js`; no servidor `_lib/integracoes/webpush.js` e `api/conversa/apagar.js`; `testes/banco-dev.js` lê o texto |
| `supabase.js` | Cria o cliente Supabase (CDN) e `chamarServidor()` para `/api/...` com o login | quase todos |
| `auth.js` | Quem está logado (admin ou cliente), entrar (senha/Google), sair, nova senha, `protegerPagina`, `ROTAS` | todas as páginas, `ui.js`, `perfil-menu.js`, `perfil-comum.js`. Banco |
| `erros.js` | Sentry só em produção/Preview, limpando dados pessoais (`limpar`) | as 12 páginas HTML; `testes/erros.test.js` |
| `tema.js` | Claro/escuro no `<head>`, antes da pintura (script comum, não módulo) | as 12 páginas HTML |

**Componentes** (`componentes/`)

| Arquivo | O que faz | Quem usa |
| --- | --- | --- |
| `ui.js` | `iniciarPagina` (confere acesso, "Carregando…", erro com tentar de novo), topo, trilha, `avisar` | todas as páginas logadas, `avisos-admin`, `conversa`, `editor-midias`, `sino`, `perfil-comum`. Banco (pouco) |
| `conversa.js` | Conversa estilo WhatsApp (inteira ou filtrada num conteúdo), tempo real, áudio, imagem, editar/apagar | `admin-mensagens`, `cliente-mensagens`, `tela-conteudo`. Banco |
| `tela-conteudo.js` | Tela do conteúdo com prévia + conversa (computador lado a lado; celular página única ou abas) | `admin-conteudo`, `cliente-conteudo`. Banco |
| `previa-instagram.js` | Prévia fiel ao Instagram (Reels, Story, post, carrossel) | `admin-conteudo`, `cliente-conteudo` |
| `editor-midias.js` | Seção "Arquivos" do editor: lista, ordem, compressão, envio com progresso, baixar, remover | `admin-conteudo`. Banco |
| `gravador.js` | Gravação de áudio (M4A ou WEBM) para a conversa | `conversa` |
| `sino.js` | Sino de notificações, faixa "ativar", "Como liberar" | `ui`, `perfil-menu`. Banco |
| `perfil-menu.js` | Menu do avatar (Meu perfil, Sobre, tema, instalar, Sair) | `ui`, `perfil-comum` |
| `perfil-comum.js` | Foto e troca de senha, iguais nos dois "Meu perfil" | `admin-perfil`, `cliente-perfil`. Banco |
| `notificacoes.js` | Web Push: ativar, desligar, testar, aparelhos; seção do perfil | `ui`, `auth`, `sino`, `admin-mensagens`, `admin-perfil`, `cliente-perfil`. Banco |
| `instalar.js` | PWA: convite de instalação, passo a passo do iPhone | `ui`, `sino`, `perfil-menu`, `notificacoes` |
| `sobre.js` | Janela "Sobre o sistema" (versão e novidades do `CHANGELOG.md`), créditos | `ui`, `perfil-menu`, `public/index.html`; `testes/changelog.test.js` |
| `avisos-admin.js` | Número de não lidas em "Mensagens", aviso na tela e do navegador (Bea) | `ui`. Banco |
| `avisos-cliente.js` | Número de mensagens novas da Bea (cliente) | `ui`. Banco |

O calendário ainda não é componente: está inteiro em `admin-calendario.js`.

**Dados** (`dados/`, hoje quase não existe)

| Arquivo | O que faz | Quem usa |
| --- | --- | --- |
| `upload.js` | Upload em partes para o R2 (`/api/midias/*`), excluir mídia, anexar no Trello, limpar conversa | `admin-conteudo`, `editor-midias` |
| `drive.js` | Envio para o Google Drive direto do navegador (Picker + `drive.file`) | `editor-midias` |

O resto do acesso ao banco está espalhado nas páginas e componentes marcados "Banco".

**Domínio** (`dominio/`)

| Arquivo | O que faz | Quem usa |
| --- | --- | --- |
| `conteudos.js` | Vocabulário dos conteúdos: formatos, situações, datas, limites e regras de arquivo por formato. Mistura um pouco de tela (`marcarNaoLidas`, `avisarSeSumiu`) e URL (`parametro`), que saem daqui na etapa 3 | quase todas as páginas, `conversa`, `previa-instagram`, `tela-conteudo`, `upload`; `testes/conteudos.test.js` |
| `otimizar.js` | Deixa imagem (JPEG 85%, até 1080 × 1920) e vídeo (H.264 pela Mediabunny) leves antes de subir. Regra + processamento no navegador | `editor-midias`, `conversa` |

**Páginas** (`paginas/admin/` e `paginas/cliente/`)

| Arquivo | Tela | Carregado por |
| --- | --- | --- |
| `login.js` | Entrar | `public/index.html` |
| `definir-senha.js` | Definir senha (convite / nova senha) | `public/definir-senha/index.html` |
| `admin-clientes.js` | Lista e cadastro de clientes, espaço usado | `public/admin/index.html` |
| `admin-cliente.js` | Um cliente: conteúdos dele, excluir | `public/admin/cliente/index.html` |
| `admin-conteudo.js` | Editor do conteúdo (abas Editar / Conversa) | `public/admin/conteudo/index.html` |
| `admin-calendario.js` | Calendário do mês, sincronia com o Trello | `public/admin/calendario/index.html` |
| `admin-mensagens.js` | Aba Mensagens (lista + conversa) | `public/admin/mensagens/index.html` |
| `admin-perfil.js` | Meu perfil da Bea e dados da agência | `public/admin/perfil/index.html` |
| `cliente-lista.js` | Início do cliente: conteúdos por o que fazer | `public/cliente/index.html` |
| `cliente-conteudo.js` | Prévia + aprovar / pedir ajuste + conversa | `public/cliente/conteudo/index.html` |
| `cliente-mensagens.js` | Conversa com a Bea | `public/cliente/mensagens/index.html` |
| `cliente-perfil.js` | Meu perfil do cliente | `public/cliente/perfil/index.html` |

Todas as páginas falam direto com o banco hoje. `login.js` e `definir-senha.js` importam por
caminho absoluto (`/assets/js/...`); as outras, relativo (`./...`).

Fora de `assets/js/`: `public/sw.js` (service worker do PWA, sem cache; mostra os pushes) e
`public/assets/css/` (`tokens.css`, `base.css` com quase tudo, `previa.css` da prévia).

### `functions/` (servidor, Cloudflare Pages Functions)

`functions/_lib/` (com `_`: não vira rota)

| Arquivo | O que faz | Quem usa |
| --- | --- | --- |
| `http.js` | `rota()` (caminho de todo endpoint), `ErroHttp`, `validar`, `responder` (JSON), `UUID`; importa `auth.js` | todas as rotas (fora `midia/[[caminho]]`); `testes/http.test.js` |
| `banco.js` | `cabecalhosServidor`, `rest` (Supabase com chave de serviço), `rpcComoUsuario` (função do banco com o login de quem pediu) | rotas, `auth.js`, integrações; `testes/banco-dev.js`, `testes/banco.test.js` |
| `auth.js` | `tokenDaSessao`, `usuarioDaSessao`, `exigirAdmin`, `exigirAcessoConversa`, `exigirAcessoConversaDoCliente` | rotas com login |
| `acesso.js` | `usuarioDoAuth`, `convitePendente` (conta no Supabase Auth e convite ainda não usado) | `convidar`, `clientes/acessos` |
| `ambiente.js` | `ehProducao` (host), `bancoDeProducao`, hosts e URL do Supabase da produção | `convidar`, `erros/config`, `push/evento`, `trello/webhooks`, `trello.js`; testes |
| `integracoes/armazenamento/midias.js` | Regras das chaves do R2 (pastas, tipos, limites, expiração) | rotas de mídia/conversa/perfil, `armazenamento.js`; `testes/midias.test.js` |
| `integracoes/armazenamento/armazenamento.js` | Move os arquivos de um conteúdo para a pasta da situação | `api/conteudo/organizar` |
| `integracoes/trello/trello.js` | API do Trello, leitura do título dos cartões, quadros liberados fora da produção | rotas `trello/*`, `conteudo/organizar`, os outros do Trello; `testes/trello.test.js` |
| `integracoes/trello/refletir.js` | Sistema → Trello (etiquetas, comentários, anexo) | `api/conteudo/organizar` |
| `integracoes/trello/sincronizar.js` | Trello → sistema, um quadro | `trello/sincronizar`, `trello/webhook` |
| `integracoes/trello/webhook.js` | Assinatura e gestão dos webhooks do Trello | `trello/webhook`, `trello/webhooks`; `testes/trello.test.js` |
| `integracoes/webpush.js` | Web Push sem npm (RFC 8291 + VAPID) | `push/evento`, `push/teste`; `testes/webpush.test.js` |

`functions/api/` (cada arquivo é uma rota; quem chama é o front, salvo indicação)

Login: **admin** (`exigirAdmin`), **usuário** (qualquer sessão válida), **função** (acesso que depende do
recurso, conferido depois de validar a entrada) ou **nenhum** (sempre com outra proteção, na coluna ao lado).

| Rota | O que faz | Login | Proteção extra | `rota()` |
| --- | --- | --- | --- | --- |
| `clientes/acessos.js` | GET quem tem o convite ainda pendente (para a lista de clientes mostrar "Reenviar") | admin | — | sim |
| `clientes/excluir.js` | GET resumo / POST exclui um cliente de vez (R2, conteúdos, login) | admin | POST: só suspenso (ou sem login) e com o nome digitado | sim |
| `conteudo/organizar.js` | Depois de mudar a situação: arquivos na pasta certa do R2 e cartão do Trello | função: `exigirAcessoConversa` (admin ou cliente dono, fora do rascunho) | — | sim |
| `conversa/apagar.js` | Apaga mensagem e o arquivo do R2 | usuário | a função `apagar_mensagem` roda com o login da pessoa (`rpcComoUsuario`) | sim |
| `conversa/arquivo.js` | Sobe imagem/áudio da conversa | função: `exigirAcessoConversa` / `…DoCliente` | — | sim |
| `conversa/limpar.js` | Tira do R2 a pasta `conversa/` de um rascunho antes de excluir | admin | — | sim |
| `convidar.js` | Convite do cliente (e-mail só no banco da produção; fora dele, link para copiar) | admin | — | sim |
| `drive/chave.js` | Chave do Google Picker | admin | — | sim |
| `erros/config.js` | DSN do Sentry | nenhum | público de propósito: o DSN só sai na produção e no Preview | sim |
| `midia/[[caminho]].js` | Entrega arquivos do R2 (Range, `?download=1`) | nenhum | chave impossível de adivinhar (decisão no CLAUDE.md) | **não** (ver abaixo) |
| `midias/iniciar.js`, `parte.js`, `concluir.js`, `abortar.js` | Upload em partes | admin | — | sim |
| `midias/excluir.js` | Apaga uma mídia (R2 + banco) | admin | — | sim |
| `perfil/foto.js` | PUT/DELETE da foto de perfil | função: `donoDaFoto` (admin ou cliente ativo) | — | sim |
| `push/evento.js` | Manda os pushes; quem chama é só o banco (`pg_net`/`pg_cron`, por `push_destinos`) | nenhum | segredo `X-Push-Segredo` = `PUSH_SEGREDO` (tempo constante), antes de ler o corpo | sim |
| `push/teste.js` | Notificação de teste para os próprios aparelhos | usuário | — | sim |
| `trello/anexar.js` | Anexa mídia no cartão | admin | fora da produção, só quadros de teste | sim |
| `trello/quadros.js` | Lista os quadros da Bea | admin | — | sim |
| `trello/sincronizar.js` | Trello → sistema, todos os quadros | admin | — | sim |
| `trello/webhook.js` | Recebe os avisos do Trello | nenhum | assinatura `X-Trello-Webhook` (HMAC com `TRELLO_API_SECRET`); o HEAD (200 vazio) fica fora da `rota()` | sim (POST) |
| `trello/webhooks.js` | Cria/remove os webhooks | admin | só faz algo na produção | sim |

**Fora da `rota()`, de propósito:**
- `midia/[[caminho]].js`: entrega arquivos (Range 206/416, 304, HEAD sem corpo, cache longo) e os
  erros dele são texto, não JSON. Sem login e sem corpo, a `rota()` não acrescentaria nada e mudaria
  as respostas de erro.
- `trello/webhook.js` HEAD: só responde 200 vazio (o Trello confere que o endereço existe).

**`functions/` importando de `public/`:** só `integracoes/webpush.js` lê o `VAPID_PUBLIC_KEY` do
`config.js`. É necessário: o navegador se inscreve com essa chave pública, e o servidor precisa mandar
a mesma no envio (`k=` do VAPID); ter uma cópia só evita que as duas se desencontrem. É pública e
igual em todos os ambientes. (A chave publishable do Supabase não vem mais de lá: no servidor o
`config.js` não sabe o endereço e entregava sempre a da produção.)

### `testes/` e `e2e/`

| Arquivo | O que testa | Banco de dev? |
| --- | --- | --- |
| `banco-dev.js` | Não é teste: acesso ao banco de dev e a trava `pular` (usado por `rls`, `backup` e o Playwright) | — |
| `rls.test.js` | Regras de acesso (RLS e funções), criando e apagando Bea/clientes de teste | **sim** |
| `backup.test.js` | Usuário `backup_leitura` pelo `psql` (precisa também de `BACKUP_LEITURA_DB_URL`) | **sim** |
| `changelog.test.js` | Formato do `public/CHANGELOG.md` | não |
| `conteudos.test.js` | Regras de arquivo por formato | não |
| `erros.test.js` | Nada pessoal vai ao Sentry | não |
| `midias.test.js` | Chaves de arquivo do R2 | não |
| `trello.test.js` | Títulos dos cartões e assinatura do webhook | não |
| `http.test.js` | `rota()`: login, esquema, `ErroHttp`, 500 sem stack, login-função | não |
| `banco.test.js` | `rpcComoUsuario` roda como a pessoa (nunca como servidor) e repassa o P0001 | **sim** |
| `webpush.test.js` | Criptografia do push contra a RFC 8291 | não |
| `e2e/fluxos.spec.js` | Ponta a ponta no Preview (Playwright) | **sim** |

## Como fazer

O detalhe está no `CLAUDE.md`; aqui só o caminho.

**Uma tela nova**
1. `public/<area>/<nome>/index.html` copiando uma página irmã (no `<head>`: `tema.js` e logo
   depois `erros.js`; no fim, o `<script type="module">` da página).
2. O JS da página em `public/assets/js/` (hoje `admin-<nome>.js` ou `cliente-<nome>.js`;
   depois da etapa 3, `paginas/<area>/`), começando por `iniciarPagina(area, montar)` do `ui.js`.
3. Leitura e escrita pelo Supabase (o RLS protege) ou por `chamarServidor('/api/...')`.
4. Testar em ~375px e no computador (CLAUDE.md, "Como trabalhar").

**Um endpoint novo** (sempre pela `rota()` de `_lib/http.js`; exemplo pronto: `functions/api/midias/`)

1. `functions/api/<grupo>/<nome>.js` exportando `onRequestGet`/`onRequestPost`/… = `rota(opcoes, tratar)`:

   ```js
   import { rota, ErroHttp } from '../../_lib/http.js';
   import { rest } from '../../_lib/banco.js';

   export const onRequestPost = rota(
     {
       login: 'admin', // 'admin' | 'usuario' | 'nenhum' (obrigatório)
       precisa: ['MIDIAS'], // configurações conferidas antes de tudo (500 com a mensagem de FALTANDO)
       invalido: 'Pedido inválido.', // 400 padrão do esquema
       corpo: {
         conteudo_id: ['uuid', 'Conteúdo inválido.'], // [tipo, mensagem própria]
         nome: 'texto?', // '?' = opcional
         tamanho: (n) => Number.isFinite(n) && n > 0, // função ou RegExp também valem
       },
       // query: { … } — o mesmo esquema, para os parâmetros da URL (valores sempre texto)
     },
     async ({ env, usuario, corpo, query, params, waitUntil, request }) => {
       const [conteudo] = (await rest(env, `conteudos?select=id&id=eq.${corpo.conteudo_id}`)) ?? [];
       if (!conteudo) throw new ErroHttp(404, 'Conteúdo não encontrado.');
       return { ok: true }; // objeto → 200 em JSON; ou um Response pronto (responder, arquivo…)
     },
   );
   ```

2. A ordem é sempre: configuração → login → query e corpo (o primeiro campo inválido responde) →
   `tratar`. O `tratar` recebe o corpo inteiro (o esquema só confere os campos listados).
3. Erro esperado: `throw new ErroHttp(status, 'mensagem para a pessoa')`. Qualquer outro erro
   (banco fora do ar, bug) vira `500 { erro: 'Algo deu errado…' }` com `console.error`: nunca
   HTML, nunca stack para o navegador.
4. Acesso que depende do recurso pedido (conversa, conteúdo, foto): `login` como função, que roda
   **depois** de validar a entrada e recebe `{ request, env, corpo, query }`; devolve `{ usuario }` ou
   `{ resposta }` (as de `_lib/auth.js` já são assim), e o que ela devolve chega ao `tratar` em `acesso`.
   Função do banco com o login de quem pediu: `rpcComoUsuario(env, tokenDaSessao(request), …)`.
   `login: 'nenhum'` só com outra proteção (assinatura, segredo) ou público de propósito; anotar na
   tabela de rotas. Endpoint que confere um segredo antes de ler o corpo não usa esquema (a `rota()`
   leria o corpo antes): ver `push/evento.js`.
5. Segredo só em variável do Cloudflare e no `.dev.vars` (CLAUDE.md, "Regras de segurança").
   Envio para fora (e-mail, webhook) passa por `ehProducao` (CLAUDE.md, "Branches e ambientes").
6. Teste: a `rota()` já é coberta por `testes/http.test.js`; regra nova do endpoint (cálculo,
   validação própria) ganha teste junto.

Configuração que hoje é conferida depois do login (para quem não é admin não ficar sabendo dela) fica
dentro do `tratar` com `ErroHttp(500, …)` em vez de `precisa` (ex.: Trello, Drive, `clientes/excluir`).

**Uma migração**
1. `supabase/migrations/<aaaammddhhmmss>_<nome>.sql`, com RLS em toda tabela nova.
2. Roda nos dois bancos (dev e produção); antes da produção, o backup à mão (CLAUDE.md,
   "Backup do banco").
3. Mexeu em policy ou função: ajustar `testes/rls.test.js` junto.

## Testes

```
node --test "testes/*.test.js"                    # todos (os de banco só com o .dev.vars no banco de dev)
TESTES_SEM_BANCO=1 node --test "testes/*.test.js" # só os sem banco (o mesmo do hook de commit)
npm run e2e                                       # Playwright no Preview
```

Quando rodar cada um: CLAUDE.md, "Como trabalhar neste repositório".

## Lint e formatação

Primeira vez (ou depois de mudar o `package.json`): `npm install`.

```
npm run lint               # ESLint: aponta problemas (variável sem uso, global inexistente…)
npm run formatar:conferir  # Prettier: só diz quais arquivos estão fora do estilo
npm run formatar           # Prettier: reescreve os arquivos no estilo
```

- **ESLint** (`eslint.config.js`): regras recomendadas do `@eslint/js`, com os globais de cada
  ambiente: navegador em `public/` (`tema.js` e `sw.js` como script comum, o `sw.js` com os
  globais de service worker), Workers em `functions/`, Node em `testes/`, `e2e/` e `*.config.js`.
  Só problemas; estilo é com o Prettier.
- **Prettier** (`.prettierrc.json`): imita o código atual (aspas simples, ponto e vírgula,
  2 espaços, vírgula no fim de listas quebradas, `(x) =>`, linha até 140). `endOfLine: lf`:
  o `.gitattributes` (`* text=auto eol=lf`) faz o Git gravar e entregar tudo em LF, inclusive no
  Windows; binários (imagens, vídeos, fontes) marcados como `binary`. Fora do Prettier (`.prettierignore`):
  Markdown (o `CHANGELOG.md` é lido pela janela "Sobre" e os docs são escritos à mão),
  `supabase/` e o `package-lock.json`.
- **`jsconfig.json`**: faz o VS Code entender os módulos (ir para a definição, autocompletar),
  inclusive os imports absolutos `/assets/js/...`. `checkJs` está **desligado**: a checagem de
  tipos entra aos poucos, arquivo por arquivo, com `// @ts-check` no topo de cada um, nas
  próximas etapas.
- **Lint limpo**: `npm run lint` passa sem nenhum problema, e o CI reprova se aparecer algum.
  Exceção pontual só com `// eslint-disable-next-line <regra>` e um comentário dizendo o porquê.
- **Prettier aplicado** em JS e CSS (HTML fica para a etapa 3). `npm run formatar` antes de
  commitar; o `npm run formatar:conferir` tem que dizer que está tudo no estilo.
- **`git blame` sem os commits de formatação**: o `.git-blame-ignore-revs` lista os commits que só
  mudaram formato (Prettier e quebra de linha). Uma vez por clone:
  `git config blame.ignoreRevsFile .git-blame-ignore-revs`. O GitHub já usa o arquivo sozinho.
  Novo commit só de formatação: acrescentar o hash completo no arquivo, num commit seguinte.

## CI (GitHub Actions)

`.github/workflows/testes.yml`, em todo push e pull request para `dev` e `main`:
`npm ci`, `npm run lint` e os testes sem banco (`TESTES_SEM_BANCO=1`, o mesmo do hook de commit).

- Os testes que precisam do banco de dev (`rls.test.js`, `backup.test.js`) e o Playwright
  ficam **fora**: o CI não tem `.dev.vars` nem segredo nenhum. Eles continuam sendo rodados à
  mão antes de cada subida para produção (CLAUDE.md).
- **Lint reprova o workflow**: qualquer problema do `npm run lint` deixa o CI vermelho.
- O hook `.githooks/pre-commit` continua valendo localmente (barra chaves e roda os testes
  sem banco). Em clone novo, o `npm install` liga o hook sozinho (script `prepare`, que roda
  `git config core.hooksPath .githooks`).
