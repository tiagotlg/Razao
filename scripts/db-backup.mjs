// Baixa uma cópia do banco do Railway para backups/razao-AAAA-MM-DD-HHmm.dump (fora do git).
//   npm run db:backup
// Precisa de: Railway CLI logada e com o projeto ligado (railway link), chave SSH registrada e Docker aberto.
// Usa o túnel da CLI (o banco continua sem acesso público) e o pg_dump de dentro do Docker.
// A senha do banco vai do túnel direto para o pg_dump, por variável de ambiente: não aparece na tela nem em arquivo.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';

const PORT = '15432';
const PG_IMAGE = 'postgres:18-alpine'; // pg_dump precisa ser igual ou mais novo que o servidor
const isWindows = process.platform === 'win32';

const tunnel = spawn('railway', ['connect', 'Postgres', '--tunnel-only', '-P', PORT], { shell: isWindows });
let output = '';

const url = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('O túnel não abriu em 60 segundos.')), 60_000);
  const onData = (chunk) => {
    output += chunk.toString().replace(/\x1b\[[0-9;]*m/g, '');
    const match = output.match(/postgres(?:ql)?:\/\/\S+/);
    if (match) {
      clearTimeout(timer);
      resolve(new URL(match[0]));
    }
  };
  tunnel.stdout.on('data', onData);
  tunnel.stderr.on('data', onData);
  tunnel.on('exit', () => {
    clearTimeout(timer);
    reject(new Error(`A Railway CLI fechou antes de abrir o túnel:\n${mask(output)}`));
  });
});

try {
  // Dentro do Docker, "localhost" é o próprio container: o túnel do seu PC é host.docker.internal.
  const env = { ...process.env, PGPASSWORD: decodeURIComponent(url.password) };
  const conn = ['-h', 'host.docker.internal', '-p', url.port || PORT, '-U', decodeURIComponent(url.username), '-d', url.pathname.slice(1)];
  const docker = (args, extra = {}) =>
    spawnSync('docker', ['run', '--rm', '-e', 'PGPASSWORD', ...extra.volumes ?? [], PG_IMAGE, ...args], { env, encoding: 'utf8' });

  const version = docker(['psql', ...conn, '-tAc', 'show server_version']);
  if (version.status !== 0) throw new Error(`Não consegui falar com o banco: ${mask(version.stderr)}`);

  mkdirSync('backups', { recursive: true });
  const stamp = new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', '-').replace(':', '');
  const file = `razao-${stamp}.dump`;
  const volumes = ['-v', `${process.cwd()}/backups:/backups`];

  const dump = docker(['pg_dump', ...conn, '-Fc', '--no-owner', '-f', `/backups/${file}`], { volumes });
  if (dump.status !== 0) throw new Error(`O pg_dump falhou: ${mask(dump.stderr)}`);

  // Confere se o arquivo abre e quantas tabelas tem dentro.
  const list = docker(['pg_restore', '-l', `/backups/${file}`], { volumes });
  const tables = (list.stdout.match(/ TABLE DATA /g) ?? []).length;

  console.log(`Backup salvo em backups/${file}`);
  console.log(`  ${(statSync(`backups/${file}`).size / 1024).toFixed(1)} KB, ${tables} tabelas, PostgreSQL ${version.stdout.trim()}`);
} finally {
  // Fecha o túnel (no Windows, o processo "railway" fica embaixo de um shell).
  if (isWindows) spawnSync('taskkill', ['/pid', String(tunnel.pid), '/T', '/F']);
  else tunnel.kill();
}

function mask(text) {
  return text.replace(/(:\/\/[^:/@\s]+:)[^@\s]+@/g, '$1<senha>@').replace(/(password\S*\s*[:=]\s*)\S+/gi, '$1<senha>');
}
