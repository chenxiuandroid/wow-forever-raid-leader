import {
  SaveEnvelopeSchema,
  type CommanderOriginId,
  type ContentPack,
  type SaveEnvelope,
} from '@wow-rl/shared';
import { PLAYER_AVATAR_ID } from './gacha.js';
import { getCommanderOrigin } from './origins.js';
import { createPrng } from './prng.js';

export const CURRENT_SAVE_SCHEMA_VERSION = 10;

export interface CreateInitialSaveOptions {
  slotId?: string;
  seed?: number;
  guildName?: string;
  commanderTitle?: string;
  commanderOriginId?: CommanderOriginId;
  skipCharacterCreate?: boolean;
  zeroToHero?: boolean;
  nowIso?: string;
}

export const DEFAULT_STARTER_10 = [
  'mem_guituizhi',
  'mem_wudi',
  'mem_bate',
  'mem_lulu',
  'mem_yeyu_hanhan',
  'mem_jiduo',
  'mem_shixin',
  'mem_damo',
  'mem_changsheng_shaman',
  'mem_yelou_hershey',
];

export const STREAMER_ALLSTAR_10 = [
  'mem_guituizhi',
  'mem_wudi',
  'str_heihuanxi',
  'str_pingguoniu',
  'str_yeluo',
  'str_erxi',
  'str_maofeng',
  'str_bangbanxian',
  'str_huaimuyang',
  'str_xiayige',
];

export const MIXED_FUN_10 = [
  'mem_guituizhi',
  'mem_wudi',
  'mem_bate',
  'str_heihuanxi',
  'mem_yeyu_hanhan',
  'str_yeluo',
  'str_maofeng',
  'str_bangbanxian',
  'mem_hengji',
  'mem_lemon_soda',
];

export function createInitialSave(
  pack: ContentPack,
  options: CreateInitialSaveOptions = {},
): SaveEnvelope {
  const seed = options.seed ?? 20261105;
  const rng = createPrng(seed);
  const origin = getCommanderOrigin(options.commanderOriginId ?? 'iron_warrior');
  const memberIds = new Set(pack.members.map((m) => m.id));

  const starterRoster = DEFAULT_STARTER_10.filter((id) => memberIds.has(id));
  if (starterRoster.length < 10) {
    for (const m of pack.members) {
      if (starterRoster.length >= 10) break;
      if (!starterRoster.includes(m.id) && m.castTier !== 'pug_blindbox') {
        starterRoster.push(m.id);
      }
    }
  }

  const starterSet = new Set(starterRoster);
  const benchMemberIds = pack.members
    .filter(
      (m) =>
        m.castTier !== 'pug_blindbox' &&
        m.castTier !== 'rookie_pug' &&
        !m.isPlayerAvatar &&
        !starterSet.has(m.id),
    )
    .map((m) => m.id);

  const lfgCandidateIds = pack.members
    .filter((m) => m.castTier === 'pug_blindbox')
    .slice(0, 4)
    .map((m) => m.id);

  const rosterBond: Record<string, number> = {};
  for (const m of pack.members) {
    if (m.castTier !== 'pug_blindbox') {
      rosterBond[m.id] = starterSet.has(m.id) ? 60 : 50;
    }
  }

  const skipCreate = options.skipCharacterCreate ?? false;
  const zeroToHero = options.zeroToHero ?? false;
  const defaultOwned = Array.from(new Set([...starterRoster, ...benchMemberIds]));
  const firstD5Id =
    pack.bosses.find((b) => b.id === 'boss_d5_vc_vancleef')?.id ??
    pack.bosses[0]?.id ??
    'boss_barrow_chillhowl';

  return SaveEnvelopeSchema.parse({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: options.slotId ?? 'slot-1',
    savedAt: options.nowIso ?? new Date().toISOString(),
    campaign: {
      commanderTitle: options.commanderTitle ?? '狗团',
      commanderOriginId: origin.id,
      setupCompleted: skipCreate,
      guildName: options.guildName ?? '长生寓深穴开荒大队',
      week: 1,
      maxSeasonWeeks: 8,
      endlessMode: false,
      phase: skipCreate
        ? 'PREP_RECRUIT'
        : zeroToHero
          ? 'PROLOGUE'
          : 'CHARACTER_CREATE',
      selectedBossId: zeroToHero
        ? firstD5Id
        : (pack.bosses[0]?.id ?? 'boss_barrow_chillhowl'),
      prepActionsLeft: origin.startingPrepActions,
      seed,
      rngState: rng.getState(),
      resources: { ...origin.startingResources },
      prepBuffs: {
        flasked: false,
        resistPotions: false,
        broochReady: false,
        repairBot: false,
      },
      activeRosterIds: zeroToHero ? [PLAYER_AVATAR_ID] : starterRoster,
      benchMemberIds: zeroToHero ? [] : benchMemberIds,
      lfgCandidateIds: zeroToHero ? [] : lfgCandidateIds,
      inspectedMemberIds: [],
      absentMemberIds: [],
      rosterBond,
      memberGear: {},
      purifiedGear: {},
      memberStats: {},
      treatedMemberIds: [],
      commanderTalents: {},
      legendaryStage: 0,
      legendaryHolderId: null,
      raidDifficulty: 'standard',
      unlockedCosmeticIds: [],
      equippedMountId: null,
      equippedBannerId: null,
      coachModeEnabled: true,
      taughtMechanicIds: [],
      storyAct: zeroToHero ? 1 : 2,
      guildRoute: null,
      ownedMemberIds: zeroToHero ? [PLAYER_AVATAR_ID] : defaultOwned,
      recruitHorns: 6,
      gachaPity: 0,
      gachaTotalPulls: 0,
      memberStars: {},
      memberTraining: {},
      clearedDungeon5Ids: [],
      lootRule: 'equal_split',
      triggeredEventIds: [],
      defeatedBossIds: [],
      currentWeekWipes: 0,
      activeEndingId: null,
      weekHistory: [],
    },
    profile: {
      unlockedCodexIds: [],
      achievedEndings: [],
      totalWeeksPlayed: 0,
      totalBossKills: 0,
      totalWipes: 0,
    },
  });
}

export function serializeSave(save: SaveEnvelope): string {
  const validated = SaveEnvelopeSchema.parse(save);
  return JSON.stringify(validated, null, 2);
}

function migrateV1ToV2(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.maxSeasonWeeks ??= 8;
  campaign.endlessMode ??= false;
  campaign.selectedBossId ??= 'boss_barrow_chillhowl';
  campaign.prepActionsLeft ??= 3;
  campaign.prepBuffs ??= {
    flasked: false,
    resistPotions: false,
    broochReady: false,
    repairBot: false,
  };
  campaign.benchMemberIds ??= [];
  campaign.lfgCandidateIds ??= [];
  campaign.inspectedMemberIds ??= [];
  campaign.absentMemberIds ??= [];
  campaign.defeatedBossIds ??= [];
  campaign.currentWeekWipes ??= 0;
  campaign.activeEndingId ??= null;
  campaign.weekHistory ??= [];
  draft.campaign = campaign;
  draft.schemaVersion = 2;
}

function migrateV2ToV3(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.commanderOriginId ??= 'iron_warrior';
  // 旧 v1/v2 存档已经在游玩中，迁移后保留原阶段不强制退回捏人页
  campaign.setupCompleted ??= true;
  draft.campaign = campaign;
  draft.schemaVersion = 3;
}

function migrateV3ToV4(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.memberGear ??= {};
  campaign.memberStats ??= {};
  campaign.treatedMemberIds ??= [];
  draft.campaign = campaign;
  draft.schemaVersion = 4;
}

function migrateV4ToV5(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.commanderTalents ??= {};
  draft.campaign = campaign;
  draft.schemaVersion = 5;
}

function migrateV5ToV6(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.purifiedGear ??= {};
  draft.campaign = campaign;
  draft.schemaVersion = 6;
}

function migrateV6ToV7(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.legendaryStage ??= 0;
  campaign.legendaryHolderId ??= null;
  draft.campaign = campaign;
  draft.schemaVersion = 7;
}

function migrateV7ToV8(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.raidDifficulty ??= 'standard';
  campaign.unlockedCosmeticIds ??= [];
  campaign.equippedMountId ??= null;
  campaign.equippedBannerId ??= null;
  draft.campaign = campaign;
  draft.schemaVersion = 8;
}

function migrateV8ToV9(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  campaign.coachModeEnabled ??= true;
  campaign.taughtMechanicIds ??= [];
  draft.campaign = campaign;
  draft.schemaVersion = 9;
}

function migrateV9ToV10(draft: Record<string, unknown>): void {
  const campaign = (draft.campaign ?? {}) as Record<string, unknown>;
  const defeated = Array.isArray(campaign.defeatedBossIds)
    ? (campaign.defeatedBossIds as string[])
    : [];
  const hasHyjalKill = defeated.some((id) => id.startsWith('boss_hyjal_'));
  const active = Array.isArray(campaign.activeRosterIds)
    ? (campaign.activeRosterIds as string[])
    : [];
  const bench = Array.isArray(campaign.benchMemberIds)
    ? (campaign.benchMemberIds as string[])
    : [];

  campaign.storyAct ??= hasHyjalKill ? 3 : 2;
  campaign.guildRoute ??= null;
  campaign.ownedMemberIds ??= Array.from(new Set([...active, ...bench]));
  campaign.recruitHorns ??= 6;
  campaign.gachaPity ??= 0;
  campaign.gachaTotalPulls ??= 0;
  campaign.memberStars ??= {};
  campaign.memberTraining ??= {};
  campaign.clearedDungeon5Ids ??= [];
  draft.campaign = campaign;
  draft.schemaVersion = 10;
}

/**
 * 解析并迁移旧版本存档至 CURRENT_SAVE_SCHEMA_VERSION（支持 v1 -> v10 自动无损迁移）。
 */
export function parseAndMigrateSave(rawInput: string | unknown): SaveEnvelope {
  const rawObj: unknown =
    typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;

  if (!rawObj || typeof rawObj !== 'object') {
    throw new Error('存档格式非法：根对象不是有效 JSON 对象');
  }

  const draft = JSON.parse(JSON.stringify(rawObj)) as Record<string, unknown>;
  let version =
    typeof draft.schemaVersion === 'number' ? draft.schemaVersion : 0;

  if (version < 1) {
    throw new Error(`不支持的存档 schemaVersion: ${String(draft.schemaVersion)}`);
  }

  if (version > CURRENT_SAVE_SCHEMA_VERSION) {
    throw new Error(
      `存档版本 (v${version}) 高于当前游戏支持版本 (v${CURRENT_SAVE_SCHEMA_VERSION})`,
    );
  }

  if (version === 1) {
    migrateV1ToV2(draft);
    version = 2;
  }
  if (version === 2) {
    migrateV2ToV3(draft);
    version = 3;
  }
  if (version === 3) {
    migrateV3ToV4(draft);
    version = 4;
  }
  if (version === 4) {
    migrateV4ToV5(draft);
    version = 5;
  }
  if (version === 5) {
    migrateV5ToV6(draft);
    version = 6;
  }
  if (version === 6) {
    migrateV6ToV7(draft);
    version = 7;
  }
  if (version === 7) {
    migrateV7ToV8(draft);
    version = 8;
  }
  if (version === 8) {
    migrateV8ToV9(draft);
    version = 9;
  }
  if (version === 9) {
    migrateV9ToV10(draft);
    version = 10;
  }

  return SaveEnvelopeSchema.parse(draft);
}
