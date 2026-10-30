-- Desfaz supabase/migrations/20261027000000_backup_leitura.sql: o usuário do backup deixa de existir
-- (o backup semanal passa a falhar até ser configurado de novo).
-- Fica fora de migrations/ para nunca rodar por engano.
--
-- Revogação explícita em vez de "drop owned by": no Postgres 16+ o postgres do Supabase não tem
-- os privilégios do usuário que criou (só admin option), e o drop owned pode parar em
-- "permission denied". Os revokes do meio tiram os grants da versão antiga desta migração (só
-- existem no dev, de antes de 30/10/2026); onde não existem, o revoke só dá aviso. Se o drop role
-- ainda reclamar, a mensagem lista o que sobrou.

revoke pg_read_all_data from backup_leitura;

alter default privileges for role postgres in schema public revoke select on sequences from backup_leitura;
alter default privileges for role postgres in schema public revoke select on tables from backup_leitura;
revoke select on all sequences in schema public, auth from backup_leitura;
revoke select on all tables in schema public, auth from backup_leitura;
revoke usage on schema public, auth from backup_leitura;

drop role backup_leitura;
