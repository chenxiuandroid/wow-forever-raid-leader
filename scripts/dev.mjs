#!/usr/bin/env node
/**
 * 跨平台并行开发启动脚本（适配 Windows PowerShell 5.1 与 Unix）
 * 同时启动 @wow-rl/server (Hono :3001) 与 @wow-rl/web (Vite :5173)
 * 使用 stdin='ignore' 防止 Vite / tsx 在 Windows 下争抢交互终端导致挂起。
 */
import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';

function startProcess(label, pnpmArgs) {
  const child = isWin
    ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'pnpm', ...pnpmArgs], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawn('pnpm', pnpmArgs, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

  const prefixPipe = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.length > 0) {
          target.write(`[${label}] ${line}\n`);
        }
      }
    });
    stream.on('end', () => {
      if (buffer.length > 0) {
        target.write(`[${label}] ${buffer}\n`);
      }
    });
  };

  prefixPipe(child.stdout, process.stdout);
  prefixPipe(child.stderr, process.stderr);
  return child;
}

const children = [
  startProcess('server', ['--filter', '@wow-rl/server', 'dev']),
  startProcess('web', ['--filter', '@wow-rl/web', 'dev']),
];

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown) {
      shutdown(code ?? 0);
    }
  });
}
