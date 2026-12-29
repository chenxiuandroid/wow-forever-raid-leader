import bossesRaw from '@data/bosses.json';
import classesRaw from '@data/classes.json';
import codexRaw from '@data/codex.json';
import eventsRaw from '@data/events.json';
import itemsRaw from '@data/items.json';
import lootTablesRaw from '@data/loot-tables.json';
import membersRaw from '@data/members.json';
import traitsRaw from '@data/traits.json';
import { validateContentPack, type ContentPack, type ContentPackSummary } from '@wow-rl/shared';

let cached: { pack: ContentPack; summary: ContentPackSummary } | null = null;

export function getBundledContentPack(): {
  pack: ContentPack;
  summary: ContentPackSummary;
} {
  if (cached) return cached;

  const result = validateContentPack({
    classes: classesRaw,
    traits: traitsRaw,
    members: membersRaw,
    events: eventsRaw,
    bosses: bossesRaw,
    items: itemsRaw,
    lootTables: lootTablesRaw,
    codex: codexRaw,
  });

  if (!result.ok) {
    throw new Error(`前端内置内容包校验失败:\n${result.errors.join('\n')}`);
  }

  cached = { pack: result.pack, summary: result.summary };
  return cached;
}
