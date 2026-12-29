import fs from 'node:fs';
import path from 'node:path';
import { parseAndMigrateSave, serializeSave } from '@wow-rl/core';
import type { SaveEnvelope, SaveSlotMeta } from '@wow-rl/shared';

const SLOT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;

export function assertValidSlotId(slotId: string): string {
  if (!SLOT_ID_PATTERN.test(slotId)) {
    throw new Error('非法存档槽位名：仅允许 1–32 位字母、数字、下划线或短横线');
  }
  return slotId;
}

export class LocalSaveStore {
  constructor(private readonly savesDir: string) {}

  private ensureDir(): void {
    fs.mkdirSync(this.savesDir, { recursive: true });
  }

  private getSlotPaths(slotId: string): {
    mainPath: string;
    bakPath: string;
    tmpPath: string;
  } {
    const safeId = assertValidSlotId(slotId);
    return {
      mainPath: path.join(this.savesDir, `${safeId}.json`),
      bakPath: path.join(this.savesDir, `${safeId}.json.bak`),
      tmpPath: path.join(this.savesDir, `${safeId}.json.tmp`),
    };
  }

  listSlots(): SaveSlotMeta[] {
    if (!fs.existsSync(this.savesDir)) return [];
    const files = fs
      .readdirSync(this.savesDir)
      .filter((f) => f.endsWith('.json') && !f.endsWith('.tmp.json'));

    const metas: SaveSlotMeta[] = [];
    for (const file of files) {
      const slotId = file.slice(0, -'.json'.length);
      if (!SLOT_ID_PATTERN.test(slotId)) continue;
      try {
        const save = this.readSlot(slotId);
        if (!save) continue;
        const { bakPath } = this.getSlotPaths(slotId);
        metas.push({
          slotId: save.slotId,
          savedAt: save.savedAt,
          week: save.campaign.week,
          phase: save.campaign.phase,
          guildName: save.campaign.guildName,
          codexCount: save.profile.unlockedCodexIds.length,
          hasBackup: fs.existsSync(bakPath),
        });
      } catch {
        // 损坏文件跳过列表渲染，避免拖垮其他槽位
      }
    }

    return metas.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }

  readSlot(slotId: string): SaveEnvelope | null {
    const { mainPath } = this.getSlotPaths(slotId);
    if (!fs.existsSync(mainPath)) return null;
    const raw = fs.readFileSync(mainPath, 'utf8');
    return parseAndMigrateSave(raw);
  }

  writeSlot(slotId: string, payload: unknown): {
    save: SaveEnvelope;
    hasBackup: boolean;
  } {
    const safeId = assertValidSlotId(slotId);
    this.ensureDir();

    const parsed = parseAndMigrateSave(payload);
    const normalized: SaveEnvelope = {
      ...parsed,
      slotId: safeId,
      savedAt: new Date().toISOString(),
    };
    const serialized = serializeSave(normalized);

    const { mainPath, bakPath, tmpPath } = this.getSlotPaths(safeId);

    // 若旧主存档存在，先轮转为 .bak 备份
    let hasBackup = fs.existsSync(bakPath);
    if (fs.existsSync(mainPath)) {
      fs.copyFileSync(mainPath, bakPath);
      hasBackup = true;
    }

    // 原子写入：先写 .tmp 再 rename 覆盖主文件
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, mainPath);

    return { save: normalized, hasBackup };
  }

  deleteSlot(slotId: string): boolean {
    const { mainPath, bakPath, tmpPath } = this.getSlotPaths(slotId);
    let removed = false;
    for (const target of [mainPath, bakPath, tmpPath]) {
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
        removed = true;
      }
    }
    return removed;
  }
}
