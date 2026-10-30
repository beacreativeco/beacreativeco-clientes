-- Desfaz supabase/migrations/20261030000000_backup_contagem_excluidas.sql: a função e o esquema
-- backup deixam de existir (o backup semanal passa a falhar logo no começo, sem gerar nada).
-- Fica fora de migrations/ para nunca rodar por engano.
-- Rodar antes do desfazer da 20261027000000_backup_leitura: o drop role não passa enquanto o
-- usuário tiver os grants daqui.

revoke execute on function backup.linhas_das_excluidas() from backup_leitura;
revoke usage on schema backup from backup_leitura;

drop function backup.linhas_das_excluidas();
drop schema backup;
