import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadRawContentPackFromDir } from './cli/validate-data.js';
import { validateContentPack } from './validate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');

describe('ContentPack Schema & Cross-Table Validation', () => {
  it('validates the real data/ content pack with zero errors and includes all 26 named guildmates including 哼唧姐姐', () => {
    const raw = loadRawContentPackFromDir(DATA_DIR);
    const result = validateContentPack(raw);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.summary.members).toBeGreaterThanOrEqual(26);
    expect(result.summary.classes).toBe(9);
    expect(result.summary.bosses).toBeGreaterThanOrEqual(3);
    expect(result.summary.codex).toBeGreaterThanOrEqual(20);

    const names = new Set(result.pack.members.map((m) => m.name));
    for (const expectedName of [
      '夜雨声贼烦 憨憨之手',
      '基多 不压身',
      '失信 被执行',
      '大漠 一柱擎天',
      '夜楼听雨 我爱吃好时',
      '长生寓 時光荏苒',
      '长生寓 工具萨',
      '皮裤套棉裤 指定有缘故',
      '柠檬味 气泡水',
      '鬼退治',
      '霸特',
      'Lulu',
      '范尼',
      '北多酚',
      '安霍尔',
      '华夏古拳法',
      '雾岛听风',
      '原子',
      '洋帆',
      '谈笑间箭歪',
      '小手儿',
      '三天',
      '汀上',
      '哔哔啦吓',
      '哼唧姐姐',
    ]) {
      expect(names.has(expectedName)).toBe(true);
    }

    const hengji = result.pack.members.find((m) => m.id === 'mem_hengji');
    expect(hengji).toBeDefined();
    expect(hengji?.castTier).toBe('featured_support');
    expect(hengji?.leaveChance).toBeGreaterThan(0);
    expect(hengji?.traitIds).toEqual(
      expect.arrayContaining(['trait_clumsy_enthusiast', 'trait_chronic_leave']),
    );
  });

  it('rejects dangling foreign keys across tables', () => {
    const raw = loadRawContentPackFromDir(DATA_DIR);
    const mutated = structuredClone(raw) as {
      lootTables: Array<{ entries: Array<{ itemId: string }> }>;
      members: Array<{ traitIds: string[] }>;
    };
    mutated.lootTables[0]!.entries[0]!.itemId = 'item_does_not_exist';
    mutated.members[0]!.traitIds.push('trait_ghost');

    const result = validateContentPack(mutated);
    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.some((e) => e.includes('item_does_not_exist'))).toBe(true);
    expect(result.errors.some((e) => e.includes('trait_ghost'))).toBe(true);
  });
});
