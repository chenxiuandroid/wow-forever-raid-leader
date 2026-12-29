import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createServerApp } from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

const port = Number(process.env.PORT ?? 3001);
const dataDir = process.env.WOW_RL_DATA_DIR ?? path.join(REPO_ROOT, 'data');
const savesDir = process.env.WOW_RL_SAVES_DIR ?? path.join(REPO_ROOT, 'saves');

const app = createServerApp({ dataDir, savesDir });

serve(
  {
    fetch: app.fetch,
    port,
    hostname: '127.0.0.1',
  },
  (info) => {
    console.log(
      `[wow-rl-server] 《魔兽世界无限服团长模拟器》本地服务已启动: http://${info.address}:${info.port}`,
    );
    console.log(`[wow-rl-server] 内容包目录: ${dataDir}`);
    console.log(`[wow-rl-server] 本地存档目录: ${savesDir}`);
  },
);
