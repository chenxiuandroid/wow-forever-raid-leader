import type { ClassDef, ContentPack, MemberDef } from '@wow-rl/shared';

export interface DamageMeterRow {
  rank: number;
  memberId: string;
  name: string;
  classId: string;
  className: string;
  iconKey: ClassDef['iconKey'];
  colorHex: string;
  dps: number;
  totalDamageWan: number;
  barPercent: number;
}

/**
 * 生成基于内容包参考开荒战报的「造成伤害」排行榜视图模型
 * （后续在 TASK-0002 半即时团本战斗中将由实时战斗 Tick 数据动态驱动同一视图模型）
 */
export function buildReferenceDamageMeter(pack: ContentPack): DamageMeterRow[] {
  const classById = new Map<string, ClassDef>(pack.classes.map((c) => [c.id, c]));
  const ranked: MemberDef[] = pack.members
    .filter((m) => typeof m.meterRank === 'number')
    .sort((a, b) => (a.meterRank ?? 999) - (b.meterRank ?? 999));

  const topDamage = ranked[0]?.referenceTotalDamageWan ?? 1;

  return ranked.map((m, idx) => {
    const cls = classById.get(m.classId);
    const totalWan = m.referenceTotalDamageWan ?? Number(((m.referenceDps * 395) / 10000).toFixed(2));
    return {
      rank: m.meterRank ?? idx + 1,
      memberId: m.id,
      name: m.name,
      classId: m.classId,
      className: cls?.name ?? m.classId,
      iconKey: cls?.iconKey ?? 'warrior',
      colorHex: cls?.colorHex ?? '#C69B6D',
      dps: m.referenceDps,
      totalDamageWan: totalWan,
      barPercent: Math.max(12, Math.min(100, Math.round((totalWan / topDamage) * 100))),
    };
  });
}
