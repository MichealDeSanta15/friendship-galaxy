import { spawn } from 'node:child_process';

const extraArgs = process.argv.slice(2);
const procs = [
  spawn(process.execPath, ['server/index.mjs'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...extraArgs], { stdio: 'inherit' }),
];

let exiting = false;
function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  for (const p of procs) {
    if (!p.killed) p.kill();
  }
  process.exit(code);
}

for (const p of procs) {
  p.on('exit', (code) => {
    if (!exiting) shutdown(code ?? 0);
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
