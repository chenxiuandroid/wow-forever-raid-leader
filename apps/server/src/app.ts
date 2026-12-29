import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  NarrativeRequestSchema,
  validateContentPack,
  type ContentPack,
  type ContentPackSummary,
  type HealthResponse,
} from '@wow-rl/shared';
import {
  createDefaultNarrativeProvider,
  type NarrativeProvider,
} from './narrative.js';
import { LocalSaveStore, assertValidSlotId } from './saves-store.js';

export interface ServerAppOptions {
  dataDir: string;
  savesDir: string;
  narrativeProvider?: NarrativeProvider;
}

const DATA_FILES = {
  classes: 'classes.json',
  traits: 'traits.json',
  members: 'members.json',
  events: 'events.json',
  bosses: 'bosses.json',
  items: 'items.json',
  lootTables: 'loot-tables.json',
  codex: 'codex.json',
} as const;

export function loadValidatedContentPack(dataDir: string): {
  pack: ContentPack;
  summary: ContentPackSummary;
} {
  const raw: Record<string, unknown> = {};
  for (const [key, filename] of Object.entries(DATA_FILES)) {
    const full = path.join(dataDir, filename);
    raw[key] = JSON.parse(fs.readFileSync(full, 'utf8'));
  }
  const result = validateContentPack(raw);
  if (!result.ok) {
    throw new Error(`内容包校验失败:\n${result.errors.join('\n')}`);
  }
  return { pack: result.pack, summary: result.summary };
}

export function createServerApp(options: ServerAppOptions) {
  const { pack, summary } = loadValidatedContentPack(options.dataDir);
  const saveStore = new LocalSaveStore(options.savesDir);
  const narrative = options.narrativeProvider ?? createDefaultNarrativeProvider();

  const app = new Hono();

  app.use(
    '/api/*',
    cors({
      origin: [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
      ],
    }),
  );

  app.get('/api/health', (c) => {
    const body: HealthResponse = {
      ok: true,
      service: 'wow-forever-raid-leader-server',
      version: '0.1.0',
      narrativeProvider: narrative.name,
      llmFlavorOnly: true,
      contentSummary: summary,
    };
    return c.json(body);
  });

  app.get('/api/content', (c) => {
    return c.json({ ok: true, summary, pack });
  });

  app.get('/api/saves', (c) => {
    return c.json({ ok: true, slots: saveStore.listSlots() });
  });

  app.get('/api/saves/:slot', (c) => {
    const rawSlot = c.req.param('slot');
    try {
      const slot = assertValidSlotId(rawSlot);
      const save = saveStore.readSlot(slot);
      if (!save) {
        return c.json({ ok: false, error: `存档槽位 ${slot} 不存在` }, 404);
      }
      return c.json({ ok: true, save });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : '读取存档失败' },
        400,
      );
    }
  });

  app.put('/api/saves/:slot', async (c) => {
    const rawSlot = c.req.param('slot');
    try {
      const slot = assertValidSlotId(rawSlot);
      const body = await c.req.json();
      const { save, hasBackup } = saveStore.writeSlot(slot, body);
      return c.json({ ok: true, save, hasBackup });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : '写入存档失败' },
        400,
      );
    }
  });

  app.delete('/api/saves/:slot', (c) => {
    const rawSlot = c.req.param('slot');
    try {
      const slot = assertValidSlotId(rawSlot);
      const deleted = saveStore.deleteSlot(slot);
      return c.json({ ok: true, deleted });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : '删除存档失败' },
        400,
      );
    }
  });

  app.get('/api/narrative/status', (c) => {
    return c.json({
      ok: true,
      provider: narrative.name,
      llmFlavorOnly: true,
      supportedFutureProviders: ['ollama', 'openai-compatible', 'gemini'],
    });
  });

  app.post('/api/narrative/generate', async (c) => {
    try {
      const rawBody = await c.req.json();
      const parsed = NarrativeRequestSchema.safeParse(rawBody);
      if (!parsed.success) {
        return c.json(
          {
            ok: false,
            error: parsed.error.issues.map((i) => i.message).join('; '),
          },
          400,
        );
      }
      const generated = await narrative.generate(parsed.data, pack);
      return c.json({ ok: true, ...generated });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : '生成风味文本失败' },
        400,
      );
    }
  });

  return app;
}
