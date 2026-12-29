import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContentPack } from '../validate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'data');

const TABLE_FILES = {
  classes: 'classes.json',
  traits: 'traits.json',
  members: 'members.json',
  events: 'events.json',
  bosses: 'bosses.json',
  items: 'items.json',
  lootTables: 'loot-tables.json',
  codex: 'codex.json',
} as const;

export function loadRawContentPackFromDir(dataDir: string): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const [key, filename] of Object.entries(TABLE_FILES)) {
    const filePath = path.join(dataDir, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`缺少内容表文件: ${filePath}`);
    }
    raw[key] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return raw;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  try {
    const raw = loadRawContentPackFromDir(DATA_DIR);
    const result = validateContentPack(raw);
    if (!result.ok) {
      console.error('=== 数据内容包校验失败 ===');
      for (const err of result.errors) {
        console.error(`[FAIL] ${err}`);
      }
      process.exit(1);
    }

    const s = result.summary;
    console.log('=== 《魔兽世界无限服团长模拟器》内容包校验通过 ===');
    console.log(
      `[PASS] 职业 ${s.classes} | 词条 ${s.traits} | 团员 ${s.members} | 事件 ${s.events} | 首领 ${s.bosses} | 物品 ${s.items} | 掉落表 ${s.lootTables} | 图鉴 ${s.codex}`,
    );
  } catch (err) {
    console.error('[FAIL]', err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
