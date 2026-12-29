import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInitialSave } from '@wow-rl/core';
import { createServerApp, loadValidatedContentPack } from './app.js';
import { SafeLlmFlavorProvider } from './narrative.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');

describe('@wow-rl/server Hono API integration', () => {
  let tmpSavesDir = '';

  beforeEach(() => {
    tmpSavesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wow-rl-saves-'));
  });

  afterEach(() => {
    fs.rmSync(tmpSavesDir, { recursive: true, force: true });
  });

  it('serves /api/health with content summary and flavor-only narrative marker', async () => {
    const app = createServerApp({ dataDir: DATA_DIR, savesDir: tmpSavesDir });
    const res = await app.request('/api/health');

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      llmFlavorOnly: boolean;
      contentSummary: { members: number };
    };
    expect(body.ok).toBe(true);
    expect(body.llmFlavorOnly).toBe(true);
    expect(body.contentSummary.members).toBeGreaterThanOrEqual(26);
  });

  it('writes, rotates .bak backup, reads, lists, and deletes local save slots safely', async () => {
    const app = createServerApp({ dataDir: DATA_DIR, savesDir: tmpSavesDir });
    const { pack } = loadValidatedContentPack(DATA_DIR);
    const save = createInitialSave(pack, { slotId: 'slot-1', seed: 100 });

    const put1 = await app.request('/api/saves/slot-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(save),
    });
    expect(put1.status).toBe(200);
    const put1Json = (await put1.json()) as { ok: boolean; hasBackup: boolean };
    expect(put1Json.ok).toBe(true);
    expect(put1Json.hasBackup).toBe(false);

    // 二次写入应生成 .bak 备份
    const updated = {
      ...save,
      campaign: { ...save.campaign, week: 2 },
    };
    const put2 = await app.request('/api/saves/slot-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    expect(put2.status).toBe(200);
    const put2Json = (await put2.json()) as { ok: boolean; hasBackup: boolean };
    expect(put2Json.hasBackup).toBe(true);
    expect(fs.existsSync(path.join(tmpSavesDir, 'slot-1.json.bak'))).toBe(true);

    // 读取并校验周次更新
    const getRes = await app.request('/api/saves/slot-1');
    expect(getRes.status).toBe(200);
    const getJson = (await getRes.json()) as {
      ok: boolean;
      save: { campaign: { week: number; commanderTitle: string } };
    };
    expect(getJson.save.campaign.week).toBe(2);
    expect(getJson.save.campaign.commanderTitle).toBe('狗团');

    // 拒绝非法路径穿越槽位名
    const badRes = await app.request('/api/saves/..evil..');
    expect(badRes.status).toBe(400);

    // 删除槽位
    const delRes = await app.request('/api/saves/slot-1', { method: 'DELETE' });
    expect(delRes.status).toBe(200);
    expect(fs.existsSync(path.join(tmpSavesDir, 'slot-1.json'))).toBe(false);
  });

  it('generates offline 狗团 flavor text via /api/narrative/generate', async () => {
    const app = createServerApp({ dataDir: DATA_DIR, savesDir: tmpSavesDir });
    const res = await app.request('/api/narrative/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'yy_chatter',
        memberId: 'mem_yeyu_hanhan',
        seed: 777,
      }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      speaker: string;
      text: string;
      llmFlavorOnly: boolean;
    };
    expect(body.ok).toBe(true);
    expect(body.llmFlavorOnly).toBe(true);
    expect(body.speaker).toBe('夜雨声贼烦 憨憨之手');
    expect(body.text).toContain('狗团');

    const hengjiRes = await app.request('/api/narrative/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'whisper',
        memberId: 'mem_hengji',
        seed: 2026,
      }),
    });
    expect(hengjiRes.status).toBe(200);
    const hengjiBody = (await hengjiRes.json()) as {
      ok: boolean;
      speaker: string;
      text: string;
      llmFlavorOnly: boolean;
    };
    expect(hengjiBody.ok).toBe(true);
    expect(hengjiBody.llmFlavorOnly).toBe(true);
    expect(hengjiBody.speaker).toBe('哼唧姐姐');
    expect(hengjiBody.text).toContain('狗团');
  });

  it('gracefully falls back to offline templates when optional LLM provider fails or times out', async () => {
    const brokenFetch: typeof fetch = async () => {
      throw new Error('simulated connection refused');
    };
    const safeLlm = new SafeLlmFlavorProvider({
      baseUrl: 'http://127.0.0.1:11434/v1',
      model: 'mock-ollama',
      timeoutMs: 200,
      fetchImpl: brokenFetch,
    });
    const app = createServerApp({
      dataDir: DATA_DIR,
      savesDir: tmpSavesDir,
      narrativeProvider: safeLlm,
    });

    const res = await app.request('/api/narrative/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'wipe_comfort',
        memberId: 'mem_lemon_soda',
        bossName: '荒野之王',
        seed: 888,
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      provider: string;
      llmFlavorOnly: boolean;
      text: string;
    };
    expect(body.ok).toBe(true);
    expect(body.llmFlavorOnly).toBe(true);
    expect(body.provider).toContain('fallback');
    expect(body.text).toContain('狗团');
  });
});
