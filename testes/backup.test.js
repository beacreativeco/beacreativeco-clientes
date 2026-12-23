// Usuário do backup (migração 20261027000000) no banco de desenvolvimento, nunca o da produção.
// Pelo psql como backup_leitura: só lê (bypassrls e pg_read_all_data, sem nenhum poder a mais) e
// não escreve. A URL do backup_leitura do dev vem só da variável BACKUP_LEITURA_DB_URL do
// terminal (a senha nunca vai para arquivo); sem ela, os testes ficam pulados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pular, URL_DEV } from './banco-dev.js';
import { SUPABASE_PRODUCAO } from '../functions/_lib/ambiente.js';

const ref = (url) => new URL(url).hostname.split('.')[0];
const URL_BACKUP = process.env.BACKUP_LEITURA_DB_URL ?? '';
const pularPsql =
  pular ||
  (!URL_BACKUP && 'sem BACKUP_LEITURA_DB_URL no terminal') ||
  ((URL_BACKUP.includes(ref(SUPABASE_PRODUCAO)) || !URL_BACKUP.includes(ref(URL_DEV))) && 'BACKUP_LEITURA_DB_URL não é do banco de dev');

// TESTE_PSQL_FALSO: script node no lugar do psql, só para conferir os testes com falhas plantadas.
const [PSQL, ...ANTES] = process.env.TESTE_PSQL_FALSO ? [process.execPath, process.env.TESTE_PSQL_FALSO] : ['psql'];
const psql = (args, input) =>
  execFileSync(PSQL, [...ANTES, URL_BACKUP, '-X', '-q', '-v', 'ON_ERROR_STOP=1', ...args], {
    input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
    .replace(/\r/g, '')
    .trim();

// A mensagem do execFileSync traz o comando inteiro, com a URL (e a senha): só sai o erro do psql.
const sql = (consulta) => {
  try {
    return psql(['-A', '-t', '-c', consulta]);
  } catch (e) {
    // Sem { cause: e } de propósito: a causa traria a URL com a senha (ver o comentário acima).
    // eslint-disable-next-line preserve-caught-error
    throw new Error(
      `psql falhou: ${
        String(e.stderr ?? '')
          .replace(/\r/g, '')
          .trim() || `código ${e.status}`
      }`,
    );
  }
};
// Roda um script inteiro (pela entrada padrão); devolve o erro do psql, ou null se passou.
const erroDe = (script) => {
  try {
    psql(['-f', '-'], script);
    return null;
  } catch (e) {
    return String(e.stderr ?? '').replace(/\r/g, '') || `código ${e.status}`;
  }
};

test('backup_leitura tem bypassrls e é membro de pg_read_all_data', { skip: pularPsql }, () => {
  assert.equal(
    sql("select rolbypassrls, pg_has_role(current_user, 'pg_read_all_data', 'member') from pg_roles where rolname = current_user"),
    't|t',
  );
});

test('backup_leitura não é superuser, nem cria papéis ou bancos', { skip: pularPsql }, () => {
  assert.equal(sql('select rolsuper, rolcreaterole, rolcreatedb from pg_roles where rolname = current_user'), 'f|f|f');
});

test('backup_leitura não cria tabela nem insere em public (transação desfeita)', { skip: pularPsql }, () => {
  assert.match(
    erroDe('begin;\ncreate table public.teste_backup_leitura (id int);\nrollback;\n') ?? 'a tabela foi criada',
    /permission denied/,
  );
  assert.match(erroDe('begin;\ninsert into public.agencia default values;\nrollback;\n') ?? 'o insert passou', /permission denied/);
});

test('backup_leitura conta as linhas de auth.users (só o número)', { skip: pularPsql }, () => {
  assert.match(sql('select count(*) from auth.users'), /^\d+$/);
});
