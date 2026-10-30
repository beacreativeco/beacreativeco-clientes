-- =============================================================
-- Contagem das tabelas do auth que ficam fora do backup semanal (repositório beacreativeco-backup).
--
-- Estas 11 tabelas são do supabase_auth_admin: o postgres lê, mas não consegue dar SELECT ao
-- backup_leitura. São recursos do Supabase que o sistema não usa (passkeys, códigos de
-- recuperação de MFA, servidor OAuth, SCIM) e estão vazias. O backup as deixa fora do pg_dump e,
-- antes de cada rodada, chama esta função: se alguma tiver linha, o backup para.
-- A lista do backup fica em scripts/tabelas-excluidas.txt (lá); mudou aqui, muda lá.
--
-- Só números, nunca conteúdo. Esquema próprio, fora dos expostos pela API (não colocar "backup"
-- em Exposed schemas): o PostgREST não enxerga a função. Só o backup_leitura executa.
-- Corpo em texto (sem "begin atomic") de propósito: assim a função não prende as tabelas, e uma
-- migração do próprio Supabase que mude ou apague uma delas não trava; a função passa a dar erro,
-- e o backup para com aviso.
-- Rodar depois da 20261027000000_backup_leitura (precisa do usuário).
-- =============================================================

create schema backup;

create function backup.linhas_das_excluidas()
returns table (tabela text, linhas bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select 'auth.custom_oauth_providers', count(*) from auth.custom_oauth_providers
  union all select 'auth.mfa_recovery_code_sets', count(*) from auth.mfa_recovery_code_sets
  union all select 'auth.mfa_recovery_codes', count(*) from auth.mfa_recovery_codes
  union all select 'auth.oauth_authorizations', count(*) from auth.oauth_authorizations
  union all select 'auth.oauth_client_states', count(*) from auth.oauth_client_states
  union all select 'auth.oauth_clients', count(*) from auth.oauth_clients
  union all select 'auth.oauth_consents', count(*) from auth.oauth_consents
  union all select 'auth.scim_tokens', count(*) from auth.scim_tokens
  union all select 'auth.scim_users', count(*) from auth.scim_users
  union all select 'auth.webauthn_challenges', count(*) from auth.webauthn_challenges
  union all select 'auth.webauthn_credentials', count(*) from auth.webauthn_credentials
$$;

alter function backup.linhas_das_excluidas() owner to postgres;

revoke all on function backup.linhas_das_excluidas() from public, anon, authenticated, service_role;
revoke all on schema backup from public, anon, authenticated, service_role;

grant usage on schema backup to backup_leitura;
grant execute on function backup.linhas_das_excluidas() to backup_leitura;
