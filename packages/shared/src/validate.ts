import {
  ContentPackSchema,
  type ContentPack,
  type ContentPackSummary,
} from './schema.js';

export type ValidationResult =
  | { ok: true; pack: ContentPack; summary: ContentPackSummary }
  | { ok: false; errors: string[] };

function assertUniqueIds<T extends { id: string }>(
  tableName: string,
  rows: T[],
  errors: string[],
): Set<string> {
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) {
      errors.push(`[${tableName}] 存在重复 ID: ${row.id}`);
    }
    seen.add(row.id);
  }
  return seen;
}

export function summarizeContentPack(pack: ContentPack): ContentPackSummary {
  return {
    classes: pack.classes.length,
    traits: pack.traits.length,
    members: pack.members.length,
    events: pack.events.length,
    bosses: pack.bosses.length,
    items: pack.items.length,
    lootTables: pack.lootTables.length,
    codex: pack.codex.length,
  };
}

/**
 * 校验完整游戏内容包：
 * 1. Zod 结构与数值范围校验
 * 2. 表内 ID 唯一性校验
 * 3. 跨表外键引用闭环校验（杜绝运行时 undefined）
 */
export function validateContentPack(raw: unknown): ValidationResult {
  const parsed = ContentPackSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (issue) => `[Schema] ${issue.path.join('.') || '<root>'}: ${issue.message}`,
      ),
    };
  }

  const pack = parsed.data;
  const errors: string[] = [];

  const classMap = new Map(pack.classes.map((c) => [c.id, c]));
  assertUniqueIds('classes', pack.classes, errors);
  const traitIds = assertUniqueIds('traits', pack.traits, errors);
  const memberIds = assertUniqueIds('members', pack.members, errors);
  assertUniqueIds('events', pack.events, errors);
  assertUniqueIds('bosses', pack.bosses, errors);
  const itemIds = assertUniqueIds('items', pack.items, errors);
  const lootTableIds = assertUniqueIds('lootTables', pack.lootTables, errors);
  const codexIds = assertUniqueIds('codex', pack.codex, errors);

  for (const trait of pack.traits) {
    if (trait.codexId && !codexIds.has(trait.codexId)) {
      errors.push(`[traits:${trait.id}] 引用了不存在的 codexId: ${trait.codexId}`);
    }
  }

  for (const member of pack.members) {
    const cls = classMap.get(member.classId);
    if (!cls) {
      errors.push(`[members:${member.id}] 引用了不存在的 classId: ${member.classId}`);
    } else {
      if (!cls.allowedRaces.includes(member.race)) {
        errors.push(
          `[members:${member.id}] 职业 ${cls.name} 不允许种族 ${member.race}`,
        );
      }
      if (!cls.allowedRoles.includes(member.primaryRole)) {
        errors.push(
          `[members:${member.id}] 职业 ${cls.name} 不支持主职责 ${member.primaryRole}`,
        );
      }
      if (member.secondaryRole && !cls.allowedRoles.includes(member.secondaryRole)) {
        errors.push(
          `[members:${member.id}] 职业 ${cls.name} 不支持副职责 ${member.secondaryRole}`,
        );
      }
    }

    for (const traitId of member.traitIds) {
      if (!traitIds.has(traitId)) {
        errors.push(`[members:${member.id}] 引用了不存在的 traitId: ${traitId}`);
      }
    }
  }

  for (const ev of pack.events) {
    if (ev.speakerMemberId && !memberIds.has(ev.speakerMemberId)) {
      errors.push(
        `[events:${ev.id}] 引用了不存在的 speakerMemberId: ${ev.speakerMemberId}`,
      );
    }
    for (const choice of ev.choices) {
      if (choice.unlockCodexId && !codexIds.has(choice.unlockCodexId)) {
        errors.push(
          `[events:${ev.id}.${choice.id}] 引用了不存在的 unlockCodexId: ${choice.unlockCodexId}`,
        );
      }
    }
  }

  for (const boss of pack.bosses) {
    if (!lootTableIds.has(boss.lootTableId)) {
      errors.push(
        `[bosses:${boss.id}] 引用了不存在的 lootTableId: ${boss.lootTableId}`,
      );
    }
  }

  for (const table of pack.lootTables) {
    for (const entry of table.entries) {
      if (!itemIds.has(entry.itemId)) {
        errors.push(
          `[lootTables:${table.id}] 引用了不存在的 itemId: ${entry.itemId}`,
        );
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    pack,
    summary: summarizeContentPack(pack),
  };
}
