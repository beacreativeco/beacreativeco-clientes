-- =============================================================
-- Usuário só de leitura para o backup semanal (repositório privado beacreativeco-backup).
-- O pg_dump entra com ele em vez do postgres: lê public e auth, não escreve nada.
--
-- Sem senha aqui (o repositório é tratado como público): a senha (aleatória, 32+ caracteres,
-- de um gerador de senhas) é definida à mão em cada banco pelo psql, conectado como postgres:
--   \password backup_leitura
-- Nunca pelo SQL Editor (o Supabase guarda o histórico das consultas). Passo a passo no README
-- do repositório beacreativeco-backup. Sem senha definida, ninguém entra com ele.
--
-- bypassrls: o pg_dump desliga o RLS e para com erro numa tabela com RLS se o usuário não
-- puder ignorá-lo (ou faria um backup incompleto, só com as linhas visíveis).
--
-- pg_read_all_data em vez de grants por esquema: o esquema auth é do supabase_admin, e o
-- postgres tem USAGE nele sem poder repassar (o "grant usage on schema auth" só dá aviso e não
-- faz nada; 11 tabelas do auth também são do supabase_auth_admin). O pg_read_all_data é um papel
-- do próprio Postgres que só lê (SELECT em tabelas e sequências, USAGE em esquemas) e cobre
-- também as tabelas que o Supabase criar depois. Ele lê TODOS os esquemas, inclusive storage e
-- vault: a senha deste usuário vale como leitura do banco inteiro. Conferido no dev em
-- 30/10/2026: 14 de 14 tabelas de public e 27 de 27 de auth legíveis.
-- =============================================================

create role backup_leitura login bypassrls;

grant pg_read_all_data to backup_leitura;
