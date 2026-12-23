# beacreativeco-clientes

Sistema de aprovação de conteúdos da BeaCreative (`clientes.beacreativeco.com.br`). Detalhes no `CLAUDE.md`.

## Estrutura

Só a pasta `public/` vai para o ar. O resto (migrações, docs, segredos locais) fica fora do site.

```
public/                     tudo que o navegador acessa
  index.html                login (admin e clientes)
  definir-senha/            criar senha a partir do convite / recuperação
  admin/                    área da Bea (clientes)
  cliente/                  área do cliente
  assets/css/base.css       cores e estilos base
  assets/js/                config, cliente Supabase, login, painel
  _headers                  cabeçalhos de segurança do Cloudflare Pages
functions/api/              Pages Functions (convite, upload e entrega de mídias)
functions/_lib/             código compartilhado das funções (não vira rota)
supabase/migrations/        migrações do banco
```

## Cloudflare Pages

Em **Settings → Builds & deployments**: Build command vazio e **Build output directory `public`**.
Em **Settings → Environment variables** (Production): `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (marcar como secret).

## Configurar o Supabase (uma vez)

1. Rodar `supabase/migrations/20261005000000_schema_inicial.sql` no SQL Editor (ou `supabase db push` com a CLI).
2. **Authentication → Sign In / Providers**: desligar "Allow new users to sign up". Clientes entram só por convite.
3. **Authentication → URL Configuration**:
   - Site URL: `https://clientes.beacreativeco.com.br`
   - Redirect URLs: `https://clientes.beacreativeco.com.br/definir-senha/` e `http://localhost:8788/definir-senha/` (convite e senha), `https://clientes.beacreativeco.com.br/` e `http://localhost:8788/` (volta do Google); para o Preview, `https://dev.beacreativeco-clientes.pages.dev/` e `https://dev.beacreativeco-clientes.pages.dev/definir-senha/`
4. Criar a conta da Bea em **Authentication → Users → Add user** e depois, no SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL-DA-BEA';
   ```
5. **Entrar com o Google:** no Google Cloud Console, configurar a tela de consentimento (externo, publicado) e criar um cliente OAuth (Aplicativo da Web) com o URI de redirecionamento `https://<projeto>.supabase.co/auth/v1/callback`; em **Authentication → Sign In / Providers → Google**, ligar e colar o Client ID e o Client Secret. Manter "Allow new users to sign up" desligado.
6. Copiar a URL do projeto e a chave **anon/publishable** para `public/assets/js/config.js`.

## Rodar local

```
npx wrangler pages dev public --port 8788 --r2 MIDIAS
```

Abre em `http://localhost:8788`. Segredos locais em `.dev.vars` (copiar de `.dev.vars.example`). Depois de clonar, `npm install` liga a trava de segredos (script `prepare`, que roda `git config core.hooksPath .githooks`).
`--r2 MIDIAS` cria um bucket R2 simulado em `.wrangler/` (os arquivos enviados localmente ficam só nele).
