// Prova que um backup volta: restaura o .dump num PostgreSQL temporário e conta os registros.
//   npm run db:restore-test               (usa o backup mais recente de backups/)
//   npm run db:restore-test -- arquivo.dump
// Não toca no banco do Railway nem no seu banco de desenvolvimento: o container é criado e apagado aqui.
// Mostra só contagens, nunca o conteúdo (são dados reais).
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const IMAGE = 'postgres:18-alpine'; // a mesma versão do Railway
const NAME = 'razao-restore-test';

const file = process.argv[2] ?? readdirSync('backups').filter((f) => f.endsWith('.dump')).sort().at(-1);
if (!file) throw new Error('Nenhum backup em backups/. Rode antes: npm run db:backup');

const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' });
const exec = (...args) => run('docker', ['exec', NAME, ...args]);
const sql = (query) => exec('psql', '-U', 'postgres', '-d', 'razao', '-tAc', query);

run('docker', ['rm', '-f', NAME]); // sobra de uma execução anterior que tenha parado no meio
const started = run('docker', ['run', '-d', '--rm', '--name', NAME, '-e', 'POSTGRES_PASSWORD=descartavel',
  '-v', `${process.cwd()}/backups:/backups:ro`, IMAGE]);
if (started.status !== 0) throw new Error(`Não consegui subir o container: ${started.stderr}`);

try {
  for (let i = 0; i < 60 && exec('pg_isready', '-U', 'postgres').status !== 0; i++) await new Promise((r) => setTimeout(r, 500));
  // pg_isready responde antes do servidor terminar a inicialização; um createdb que falha é repetido.
  for (let i = 0; i < 20 && exec('createdb', '-U', 'postgres', 'razao').status !== 0; i++) await new Promise((r) => setTimeout(r, 500));

  const restore = exec('pg_restore', '-U', 'postgres', '-d', 'razao', '--no-owner', '--exit-on-error', `/backups/${file}`);
  if (restore.status !== 0) throw new Error(`A restauração falhou:\n${restore.stderr}`);

  console.log(`Backup ${file} restaurado com sucesso num banco temporário:`);
  for (const table of ['users', 'accounts', 'categories', 'transactions', 'invitations']) {
    console.log(`  ${table.padEnd(13)} ${sql(`select count(*) from ${table}`).stdout.trim()}`);
  }
  console.log(`  migrations    ${sql('select count(*) from "__EFMigrationsHistory"').stdout.trim()} aplicadas`);
} finally {
  run('docker', ['stop', NAME]); // o --rm apaga o container e os dados restaurados
}
