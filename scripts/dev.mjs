// One-command dev runner: Postgres (docker) -> DB migrations -> API (:4000) + Web (:3000).
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const api = resolve(root, 'apps/api');
const web = resolve(root, 'apps/web');
const c = { db: '\x1b[35m', api: '\x1b[36m', web: '\x1b[32m', off: '\x1b[0m' };

function step(label, cmd, args, cwd) {
  console.log(`${c.db}[${label}]${c.off} ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`\n[${label}] failed (exit ${r.status}). Fix the error above and rerun.`);
    process.exit(r.status ?? 1);
  }
}

step('db', 'docker', ['compose', 'up', '-d', '--wait', 'db'], root);
step('db', 'npx', ['prisma', 'migrate', 'deploy'], api);

const children = [];
function run(name, cwd, args) {
  const p = spawn('npx', args, { cwd, env: process.env });
  const pipe = (s, out) => s.on('data', (d) => d.toString().split('\n').filter(Boolean).forEach((l) => out.write(`${c[name]}[${name}]${c.off} ${l}\n`)));
  pipe(p.stdout, process.stdout);
  pipe(p.stderr, process.stderr);
  p.on('exit', (code) => {
    console.log(`${c[name]}[${name}]${c.off} exited (${code})`);
    shutdown(code ?? 0);
  });
  children.push(p);
}

let closing = false;
function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  children.forEach((p) => p.kill('SIGTERM'));
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

run('api', api, ['nest', 'start', '--watch']);
run('web', web, ['next', 'dev']);
console.log('\n  Web: http://localhost:3000   API: http://localhost:4000 (docs: /docs)\n');
