// Função de contagem do backup (migração 20261030000000) no banco de desenvolvimento, nunca o da produção.
// Pela API do site (anon e logado): o esquema backup não aparece. Pelo psql como backup_leitura: ele
// executa a função, e ninguém além dele tem acesso. A URL do backup_leitura do dev vem só da variável
// BACKUP_LEITURA_DB_URL do terminal (a senha nunca vai para arquivo); sem ela, essa parte fica pulada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pular, api, novoLogin, apagarLogin, URL_DEV } from './banco-dev.js';
import { SUPABASE_PRODUCAO } from '../functions/_lib/ambiente.js';

const FUNCAO = 'backup.linhas_das_excluidas()';
const ref = (url) => new URL(url).hostname.split('.')[0];
const URL_BACKUP = process.env.BACKUP_LEITURA_DB_URL ?? '';
const pularPsql = pular
  || (!URL_BACKUP && 'sem BACKUP_LEITURA_DB_URL no terminal')
  || ((URL_BACKUP.includes(ref(SUPABASE_PRODUCAO)) || !URL_BACKUP.includes(ref(URL_DEV))) && 'BACKUP_LEITURA_DB_URL não é do banco de dev');

const sql = (consulta) => {
  try {
    return execFileSync('psql', [URL_BACKUP, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-c', consulta], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (e) {
    // A mensagem do execFileSync traz o comando inteiro, com a URL (e a senha): só sai o erro do psql.
    throw new Error(`psql falhou: ${String(e.stderr ?? '').trim() || `código ${e.status}`}`);
  }
};

test('pela API do site, ninguém chega na função do backup', { skip: pular }, async () => {
  const login = await novoLogin('backup');
  try {
    for (const token of [null, login.token]) {
      const quem = token ? 'logado' : 'anon';
      const noEsquema = await api('/rest/v1/rpc/linhas_das_excluidas', { metodo: 'POST', corpo: {}, token, cabecalhos: { 'Content-Profile': 'backup' } });
      assert.notEqual(noEsquema.status, 200, `${quem} com o esquema backup`);
      assert.equal(noEsquema.dados?.code, 'PGRST106', `${quem}: o esquema backup não pode estar exposto (${JSON.stringify(noEsquema.dados)})`);
      const noPublic = await api('/rest/v1/rpc/linhas_das_excluidas', { metodo: 'POST', corpo: {}, token });
      assert.notEqual(noPublic.status, 200, `${quem} no public`);
    }
  } finally {
    await apagarLogin(login.id);
  }
});

test('backup_leitura executa a função; anon, authenticated, service_role e public, não', { skip: pularPsql }, () => {
  const linhas = sql(`select tabela || '|' || linhas from ${FUNCAO} order by 1`).split('\n');
  assert.equal(linhas.length, 11, linhas.join(', '));
  for (const l of linhas) assert.match(l, /^auth\.[a-z_]+\|\d+$/);

  assert.equal(sql(`select has_function_privilege('backup_leitura', '${FUNCAO}', 'execute')`), 't');
  assert.equal(sql("select has_schema_privilege('backup_leitura', 'backup', 'create')"), 'f', 'backup_leitura não cria nada no esquema');
  for (const papel of ['public', 'anon', 'authenticated', 'service_role']) {
    assert.equal(sql(`select has_function_privilege('${papel}', '${FUNCAO}', 'execute')`), 'f', `${papel} executa a função`);
    assert.equal(sql(`select has_schema_privilege('${papel}', 'backup', 'usage')`), 'f', `${papel} usa o esquema backup`);
  }
  // Dona postgres e security definer com search_path vazio, como na migração.
  assert.equal(sql("select pg_get_userbyid(proowner) || '|' || prosecdef || '|' || array_to_string(proconfig, ',') from pg_proc where oid = 'backup.linhas_das_excluidas'::regproc"),
    'postgres|t|search_path=""');
});
