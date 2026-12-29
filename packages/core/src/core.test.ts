import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateContentPack } from '@wow-rl/shared';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  LEGENDARY_STAFF_ILVL_BONUS,
  PLAYER_AVATAR_ID,
  PURIFY_GEAR_ILVL_BONUS,
  STREAMER_ALLSTAR_10,
  acknowledgeMechanicTutorial,
  advanceLegendaryStage,
  advanceToNextWeek,
  applyAuctionDecision,
  autoFillRoster,
  buildReferenceDamageMeter,
  chooseGuildRoute,
  computeCosmeticBonuses,
  computeEncounterMvp,
  createInitialSave,
  createPrng,
  createRaidEncounter,
  crownLegendaryHolder,
  drawNextEvent,
  evaluateEndingId,
  evaluatePartyTactics,
  evaluateSquadComposition,
  finalizeCharacterCreation,
  finalizeWeekOutcome,
  generateLootSettlement,
  getActProgressionStatus,
  getLiveDamageMeter,
  getMemberEffectiveItemLevel,
  getTalentPointStatus,
  inspectLfgCandidate,
  investCommanderTalent,
  issueRaidCommand,
  openMechanicGuideReview,
  parseAndMigrateSave,
  placeSkullMark,
  placeWorldBeacon,
  promoteStoryAct,
  pullTavernGacha,
  purchasePrepSupply,
  purifyMemberGearItem,
  recruitLfgCandidate,
  recruitTargetedRole,
  resetBossTutorials,
  resetCommanderTalents,
  resolveEventChoice,
  resolveMidRaidEventChoice,
  runReadyCheck,
  selectTargetBoss,
  serializeSave,
  setCoachModeEnabled,
  setLootRule,
  setRaidDifficulty,
  simulateDummyParse,
  spotRescueMember,
  startZeroToHeroCampaign,
  stepRaidEncounter,
  swapActiveRosterSlots,
  toggleEncounterCoachMode,
  trainRookieMember,
  treatMemberCampfireAle,
  unlockOrEquipCosmetic,
} from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');

export function loadValidatedPack() {
  const readJson = (file: string) =>
    JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  const res = validateContentPack({
    classes: readJson('classes.json'),
    traits: readJson('traits.json'),
    members: readJson('members.json'),
    events: readJson('events.json'),
    bosses: readJson('bosses.json'),
    items: readJson('items.json'),
    lootTables: readJson('loot-tables.json'),
    codex: readJson('codex.json'),
  });
  if (!res.ok) {
    throw new Error(res.errors.join('\n'));
  }
  return res.pack;
}

describe('@wow-rl/core deterministic PRNG, Save v1->v2 migration & weekly campaign', () => {
  it('produces identical deterministic sequences for identical seeds', () => {
    const a = createPrng(20261105);
    const b = createPrng(20261105);

    const seqA = Array.from({ length: 10 }, () => a.int(1, 1000));
    const seqB = Array.from({ length: 10 }, () => b.int(1, 1000));
    expect(seqA).toEqual(seqB);
  });

  it('creates v3 save starting in CHARACTER_CREATE and completes character + streamer draft', () => {
    const pack = loadValidatedPack();
    const save = createInitialSave(pack, {
      slotId: 'slot-1',
      seed: 42,
      nowIso: '2026-12-29T13:30:00.000Z',
    });

    expect(save.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(save.campaign.phase).toBe('CHARACTER_CREATE');
    expect(save.campaign.setupCompleted).toBe(false);
    expect(save.campaign.commanderTitle).toBe('狗团');
    expect(save.campaign.resources.gold).toBe(249);
    expect(save.campaign.resources.silver).toBe(11);

    const created = finalizeCharacterCreation(save, pack, {
      commanderTitle: '铁血狗团',
      guildName: '主播整活开荒团',
      originId: 'holy_paladin',
      starterRosterIds: STREAMER_ALLSTAR_10,
    });
    expect(created.save.campaign.phase).toBe('PREP_RECRUIT');
    expect(created.save.campaign.setupCompleted).toBe(true);
    expect(created.save.campaign.resources.gold).toBe(339);
    expect(created.save.campaign.activeRosterIds).toContain('str_bangbanxian');
    expect(created.save.campaign.activeRosterIds).toContain('str_maofeng');

    const json = serializeSave(created.save);
    const parsed = parseAndMigrateSave(json);
    expect(parsed).toEqual(created.save);
  });

  it('migrates legacy v1 save cleanly to v3 without forcing character re-creation', () => {
    const legacyV1 = {
      schemaVersion: 1,
      slotId: 'slot-1',
      savedAt: '2026-12-29T13:32:05.000Z',
      campaign: {
        commanderTitle: '狗团',
        guildName: '长生寓深穴开荒大队',
        week: 1,
        phase: 'PREP_RECRUIT',
        seed: 20261105,
        rngState: 20261105,
        resources: { sanity: 85, gold: 249, silver: 11, cohesion: 78, reputation: 62 },
        activeRosterIds: ['mem_guituizhi', 'mem_yeyu_hanhan'],
        rosterBond: { mem_guituizhi: 55 },
        lootRule: 'equal_split',
        triggeredEventIds: [],
      },
      profile: {
        unlockedCodexIds: [],
        achievedEndings: [],
        totalWeeksPlayed: 0,
        totalBossKills: 0,
        totalWipes: 0,
      },
    };

    const migrated = parseAndMigrateSave(legacyV1);
    expect(migrated.schemaVersion).toBe(10);
    expect(migrated.campaign.setupCompleted).toBe(true);
    expect(migrated.campaign.commanderOriginId).toBe('iron_warrior');
    expect(migrated.campaign.selectedBossId).toBe('boss_barrow_chillhowl');
    expect(migrated.campaign.memberGear).toEqual({});
    expect(migrated.campaign.purifiedGear).toEqual({});
    expect(migrated.campaign.commanderTalents).toEqual({});
    expect(migrated.campaign.legendaryStage).toBe(0);
    expect(migrated.campaign.legendaryHolderId).toBeNull();
    expect(migrated.campaign.raidDifficulty).toBe('standard');
    expect(migrated.campaign.unlockedCosmeticIds).toEqual([]);
    expect(migrated.campaign.coachModeEnabled).toBe(true);
    expect(migrated.campaign.taughtMechanicIds).toEqual([]);
    expect(migrated.campaign.storyAct).toBe(2);
    expect(migrated.campaign.guildRoute).toBeNull();
    expect(migrated.campaign.recruitHorns).toBe(6);
    expect(migrated.campaign.memberStars).toEqual({});
    expect(migrated.campaign.memberTraining).toEqual({});
    expect(migrated.campaign.resources.gold).toBe(249);
  });

  it('rejects future unsupported save versions', () => {
    const pack = loadValidatedPack();
    const save = createInitialSave(pack);
    const future = { ...save, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION + 99 };

    expect(() => parseAndMigrateSave(future)).toThrow(/高于当前游戏支持版本/);
  });

  it('builds 9-row reference damage meter headed by 夜雨声贼烦 憨憨之手', () => {
    const pack = loadValidatedPack();
    const rows = buildReferenceDamageMeter(pack);

    expect(rows).toHaveLength(9);
    expect(rows[0]?.name).toBe('夜雨声贼烦 憨憨之手');
    expect(rows[0]?.dps).toBe(878);
    expect(rows[0]?.barPercent).toBe(100);
    expect(rows[8]?.name).toBe('柠檬味 气泡水');
    expect(rows[8]?.dps).toBe(464);
  });

  it('executes full weekly loop: LFG inspect -> supplies -> event -> ready check -> loot -> summary -> week 2', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 9527 });

    // 1. 集合石盲盒验货 & 招募
    const candId = save.campaign.lfgCandidateIds[0]!;
    const inspectRes = inspectLfgCandidate(save, pack, candId);
    save = inspectRes.save;
    expect(save.campaign.inspectedMemberIds).toContain(candId);
    expect(inspectRes.unlockedCodexIds).toContain('codex_meme_blind_lfg');

    const recruitRes = recruitLfgCandidate(save, pack, candId);
    save = recruitRes.save;
    expect(save.campaign.lfgCandidateIds).not.toContain(candId);

    // 2. 买合剂补给
    const supplyRes = purchasePrepSupply(save, 'flasks');
    save = supplyRes.save;
    expect(save.campaign.prepBuffs.flasked).toBe(true);
    expect(save.campaign.resources.gold).toBe(249 - 45);

    // 3. 抽并处理周中事件
    const drawn = drawNextEvent(save, pack, 'prep');
    expect(drawn.event).not.toBeNull();
    const evRes = resolveEventChoice(
      save,
      pack,
      drawn.event!.id,
      drawn.event!.choices[0]!.id,
      true,
    );
    save = evRes.save;
    expect(save.campaign.triggeredEventIds).toContain(drawn.event!.id);

    // 4. 阵容评估与光环联动
    const evalInfo = evaluateSquadComposition(
      pack,
      save.campaign.activeRosterIds,
      save.campaign.selectedBossId,
      save.campaign.prepBuffs,
    );
    expect(evalInfo.canLaunch).toBe(true);
    expect(evalInfo.synergies.some((s) => s.id === 'syn_windfury_melee')).toBe(true);

    // 5. 分配规则与 /rc 就位确认
    save = setLootRule(save, 'equal_split').save;
    const rcRes = runReadyCheck(save, pack);
    save = rcRes.save;
    expect(rcRes.data?.results.length).toBe(save.campaign.activeRosterIds.length);

    // 6. 战后分赃与结算进入第 2 周
    const { ledger } = generateLootSettlement(save, pack, 'boss_barrow_chillhowl', 1);
    expect(ledger.items.length).toBe(2);
    expect(ledger.unlockedCodexIds).toContain('codex_raid_chillhowl_kill');
    expect(ledger.unlockedCodexIds).toContain('codex_meme_love_power');

    const summaryRes = finalizeWeekOutcome(save, pack, {
      outcome: 'kill',
      wipes: 1,
      durationSec: 260,
      topDpsName: '夜雨声贼烦 憨憨之手',
      topDpsValue: 878,
      ledger,
    });
    save = summaryRes.save;
    expect(save.campaign.phase).toBe('WEEK_SUMMARY');
    expect(save.profile.totalBossKills).toBe(1);
    expect(save.profile.unlockedCodexIds).toContain('codex_raid_chillhowl_kill');

    const nextWeekRes = advanceToNextWeek(save, pack);
    save = nextWeekRes.save;
    expect(save.campaign.week).toBe(2);
    expect(save.campaign.phase).toBe('PREP_RECRUIT');
    expect(save.campaign.selectedBossId).toBe('boss_barrow_tangleclaw');
  });

  it('auto-fills 20-man squad cleanly for Hyjal Summit Council of Thorns', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 2026 });
    save = selectTargetBoss(save, pack, 'boss_hyjal_thorns_council').save;
    save = autoFillRoster(save, pack).save;

    expect(save.campaign.activeRosterIds).toHaveLength(20);
    const evalInfo = evaluateSquadComposition(
      pack,
      save.campaign.activeRosterIds,
      'boss_hyjal_thorns_council',
    );
    expect(evalInfo.canLaunch).toBe(true);
    expect(evalInfo.tanks).toBeGreaterThanOrEqual(2);
    expect(evalInfo.healers).toBeGreaterThanOrEqual(4);
  });

  it('pauses mid-raid for drama events and generates live damage meter rows', () => {
    const pack = loadValidatedPack();
    const save = createInitialSave(pack, { seed: 31415 });
    let enc = createRaidEncounter(save, pack, { skipCountdown: true });

    let pausedSeen = false;
    let tutorialSeen = false;
    for (let step = 0; step < 3000; step++) {
      if (enc.status === 'paused_tutorial' && enc.pendingTutorial) {
        tutorialSeen = true;
        enc = acknowledgeMechanicTutorial(enc, true).state;
        expect(enc.status).toBe('running');
      }
      if (enc.status === 'paused_event' && enc.pendingMidEvent) {
        pausedSeen = true;
        const resolved = resolveMidRaidEventChoice(
          enc,
          enc.pendingMidEvent.choices[0]!.id,
        );
        enc = resolved.state;
        expect(enc.status).toBe('running');
      }
      // 模拟合理指挥
      for (const m of enc.mechanics) {
        if (m.castingRemainingSec > 0 && !m.countered) {
          enc = issueRaidCommand(enc, m.recommendedCommand);
        }
      }
      enc = stepRaidEncounter(enc, 0.2, pack);
      if (enc.status === 'victory' || enc.status === 'wipe') break;
    }

    expect(tutorialSeen).toBe(true);
    expect(pausedSeen).toBe(true);
    const meter = getLiveDamageMeter(enc);
    expect(meter.length).toBeGreaterThanOrEqual(9);
    expect(meter[0]!.totalDamageWan).toBeGreaterThan(0);
    expect(Number.isNaN(enc.bossHp)).toBe(false);
  });

  it('drops interactive world beacon on canvas coordinates and repositions ranged units', () => {
    const pack = loadValidatedPack();
    const save = createInitialSave(pack, { seed: 777, skipCharacterCreate: true });
    let enc = createRaidEncounter(save, pack, { skipCountdown: true });
    enc = placeWorldBeacon(enc, 120, 140);
    expect(enc.beaconSec).toBeGreaterThan(5);
    expect(enc.beaconX).toBe(120);
    expect(enc.beaconY).toBe(140);
  });

  it('supports v5 Bloodlust [6], Skull Mark micro, Spot Rescue, Campfire Ale, Gavel Auction & Equipped Gear progression', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 202605, skipCharacterCreate: true });

    // 1. 营地麦酒涨羁绊
    const aleRes = treatMemberCampfireAle(save, pack, 'mem_yeyu_hanhan');
    save = aleRes.save;
    expect(save.campaign.treatedMemberIds).toContain('mem_yeyu_hanhan');
    expect(aleRes.unlockedCodexIds).toContain('codex_heart_campfire_ale');

    // 2. 实战嗜血、骷髅标与点名救场
    let enc = createRaidEncounter(save, pack, { skipCountdown: true });
    enc = issueRaidCommand(enc, 'CALL_BLOODLUST');
    expect(enc.bloodlustUsed).toBe(true);
    expect(enc.bloodlustSec).toBeGreaterThan(10);
    expect(enc.unlockedCodexIds).toContain('codex_raid_bloodlust_rush');

    enc = placeSkullMark(enc, 200, 110);
    expect(enc.skullMarkSec).toBeGreaterThan(5);
    expect(enc.unlockedCodexIds).toContain('codex_raid_skull_micro');

    enc.members[0]!.hp = Math.round(enc.members[0]!.maxHp * 0.4);
    const beforeHp = enc.members[0]!.hp;
    enc = spotRescueMember(enc, enc.members[0]!.memberId);
    expect(enc.members[0]!.hp).toBeGreaterThan(beforeHp);
    expect(enc.spotRescueCdSec).toBeGreaterThan(7);

    // 3. 互动拍卖台 + 结算后装备真正穿戴到角色身上并提高有效装等
    const { ledger: rawLedger } = generateLootSettlement(save, pack, 'boss_barrow_chillhowl', 0);
    const firstValidIdx = rawLedger.items.findIndex((x) => !x.passed && x.winnerId);
    expect(firstValidIdx).toBeGreaterThanOrEqual(0);
    const gavelRes = applyAuctionDecision(rawLedger, firstValidIdx, 'hammer', save);
    expect(gavelRes.ledger.items[firstValidIdx]?.settled).toBe(true);

    const summary = finalizeWeekOutcome(save, pack, {
      outcome: 'kill',
      wipes: 0,
      durationSec: 75,
      topDpsName: '夜雨声贼烦 憨憨之手',
      topDpsValue: 920,
      ledger: gavelRes.ledger,
      encounterUnits: enc.members.map((u) => ({
        memberId: u.memberId,
        currentDps: 880,
        alive: u.alive,
      })),
    });
    save = summary.save;
    const equippedMembers = Object.keys(save.campaign.memberGear);
    expect(equippedMembers.length).toBeGreaterThanOrEqual(1);
    const sampleMember = pack.members.find((m) => m.id === equippedMembers[0])!;
    expect(getMemberEffectiveItemLevel(sampleMember, save, pack)).toBeGreaterThan(
      sampleMember.itemLevel,
    );

    // 4. 缚梦者尼苏斯 10% 血量清醒直接获胜
    let nythusSave = selectTargetBoss(save, pack, 'boss_hyjal_nythus').save;
    nythusSave = autoFillRoster(nythusSave, pack).save;
    let nythusEnc = createRaidEncounter(nythusSave, pack, { skipCountdown: true });
    expect(nythusEnc.victoryHpPct).toBe(10);
    nythusEnc.bossHp = Math.round(nythusEnc.bossMaxHp * 0.101);
    nythusEnc = stepRaidEncounter(nythusEnc, 0.25, pack, { disableMidEvents: true });
    expect(nythusEnc.status).toBe('victory');
  });

  it('supports v6 3-Tree Commander Talents, Respec, Supply Discount & S/A/B MVP Podium calculation', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 202606, skipCharacterCreate: true });
    expect(getTalentPointStatus(save).available).toBe(1);

    const inv = investCommanderTalent(save, 't_iron_alchemist');
    save = inv.save;
    expect(inv.unlockedCodexIds).toContain('codex_meme_talent_master');
    expect(getTalentPointStatus(save).available).toBe(0);

    // 7 折买合剂（Math.round(45 * 0.7) = 31G）
    const goldBefore = save.campaign.resources.gold;
    save = purchasePrepSupply(save, 'flasks').save;
    expect(goldBefore - save.campaign.resources.gold).toBe(31);

    // 洗点退回天赋点并扣 20G
    const respec = resetCommanderTalents(save);
    save = respec.save;
    expect(getTalentPointStatus(save).available).toBe(1);

    // 赛后 MVP 与评级计算
    let enc = createRaidEncounter(save, pack, { skipCountdown: true });
    enc = stepRaidEncounter(enc, 1.0, pack, { disableMidEvents: true });
    enc.metrics.commandsMatched = 4;
    enc.metrics.commandsMissed = 0;
    const mvp = computeEncounterMvp(enc);
    expect(mvp.grade).toBe('S');
    expect(mvp.hitRatePct).toBe(100);
    expect(mvp.topDps.name.length).toBeGreaterThan(0);
  });

  it('supports v7 T1 5-Man Gear Purification (+4 iLvl), Campfire Dummy Parse & Songwood 10% Time Stop victory', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 202607, skipCharacterCreate: true });

    // 给夜雨声贼烦装上 T1 护手代币，验证 5 人本净化前后的装等跃升与图鉴解锁
    save = {
      ...save,
      campaign: {
        ...save.campaign,
        memberGear: { mem_yeyu_hanhan: ['item_t1_gloves_token'] },
      },
    };
    const yeyu = pack.members.find((m) => m.id === 'mem_yeyu_hanhan')!;
    const ilvlBefore = getMemberEffectiveItemLevel(yeyu, save, pack);

    const purRes = purifyMemberGearItem(save, pack, 'mem_yeyu_hanhan', 'item_t1_gloves_token');
    save = purRes.save;
    expect(purRes.unlockedCodexIds).toContain('codex_t1_purification');
    expect(save.campaign.purifiedGear.mem_yeyu_hanhan).toContain('item_t1_gloves_token');
    expect(getMemberEffectiveItemLevel(yeyu, save, pack)).toBe(
      ilvlBefore + PURIFY_GEAR_ILVL_BONUS,
    );

    // 营地木桩打榜：嗜血模式总 DPS 显著高于常规模式，且解锁木桩战神图鉴
    const normalParse = simulateDummyParse(save, pack, { useBloodlust: false });
    save = normalParse.save;
    expect(normalParse.unlockedCodexIds).toContain('codex_dummy_parse_god');
    expect(normalParse.data!.rows.length).toBeGreaterThanOrEqual(8);

    const lustParse = simulateDummyParse(save, pack, { useBloodlust: true });
    expect(lustParse.data!.totalRaidDps).toBeGreaterThan(normalParse.data!.totalRaidDps);

    // 深穴老六德利纳尔·歌木 10% 血量时间停止自动逃跑获胜！
    let swSave = selectTargetBoss(save, pack, 'boss_barrow_songwood').save;
    swSave = autoFillRoster(swSave, pack).save;
    let swEnc = createRaidEncounter(swSave, pack, { skipCountdown: true });
    expect(swEnc.victoryHpPct).toBe(10);
    swEnc.bossHp = Math.round(swEnc.bossMaxHp * 0.101);
    swEnc = stepRaidEncounter(swEnc, 0.25, pack, { disableMidEvents: true });
    expect(swEnc.status).toBe('victory');
  });

  it('supports v8 Legendary Staff 4-Stage Forge (+12 iLvl / +14% Raid HPS) & 4-Party Tactical Swapper', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 202608, skipCharacterCreate: true });

    // 1. 暴雪 4 队排班器：互换 1 队和 2 队成员并验证小队风怒/防恐光环与图鉴解锁
    const beforeId0 = save.campaign.activeRosterIds[0]!;
    const beforeId5 = save.campaign.activeRosterIds[5]!;
    const swapRes = swapActiveRosterSlots(save, pack, 0, 5);
    save = swapRes.save;
    expect(save.campaign.activeRosterIds[0]).toBe(beforeId5);
    expect(save.campaign.activeRosterIds[5]).toBe(beforeId0);
    expect(swapRes.unlockedCodexIds).toContain('codex_party_tactics_master');
    const pt = evaluatePartyTactics(pack, save.campaign.activeRosterIds);
    expect(pt.groups.length).toBeGreaterThanOrEqual(2);

    // 2. 四阶段传说橙杖《塔德拉米尔·低语之木》锻造并授勋给霸特
    for (let s = 1; s <= 4; s++) {
      const adv = advanceLegendaryStage(save, pack, 'mem_bate');
      save = adv.save;
      expect(save.campaign.legendaryStage).toBe(s);
      if (s === 4) {
        expect(adv.unlockedCodexIds).toContain('codex_legendary_taldramir');
      }
    }
    const crownRes = crownLegendaryHolder(save, pack, 'mem_bate');
    save = crownRes.save;
    expect(save.campaign.legendaryHolderId).toBe('mem_bate');

    const bate = pack.members.find((m) => m.id === 'mem_bate')!;
    expect(getMemberEffectiveItemLevel(bate, save, pack)).toBe(
      bate.itemLevel + LEGENDARY_STAFF_ILVL_BONUS,
    );

    const enc = createRaidEncounter(save, pack, { skipCountdown: true });
    expect(enc.legendaryHolderId).toBe('mem_bate');
    expect(enc.synergySummary.hpsBonus).toBeGreaterThanOrEqual(0.14);
  });

  it('supports v10 Guild Stable Mounts/Banners & 12/10 Launch-Day Hell / Speedrun Raid Difficulties', () => {
    const pack = loadValidatedPack();
    let save = createInitialSave(pack, { seed: 202610, skipCharacterCreate: true });

    // 1. 购置并装备 888 镀金豪华露营帐篷战旗与千金马大队
    const tentRes = unlockOrEquipCosmetic(save, 'relic_888_tent_deluxe');
    save = tentRes.save;
    expect(tentRes.unlockedCodexIds).toContain('codex_guild_stable_collector');
    expect(save.campaign.equippedBannerId).toBe('relic_888_tent_deluxe');

    const mountRes = unlockOrEquipCosmetic(save, 'mount_kodo_guild');
    save = mountRes.save;
    expect(save.campaign.equippedMountId).toBe('mount_kodo_guild');

    const cb = computeCosmeticBonuses(save);
    expect(cb.equippedBanner?.shortLabel).toBe('888镀金帐篷');
    expect(cb.equippedMount?.shortLabel).toBe('千金马大队');

    // 2. 切换至 12/10 开服初版地狱难度：Boss 血量 +28%，掉落数 +1 件，解锁地狱老兵图鉴
    save = setRaidDifficulty(save, 'launch_day_hell').save;
    const hellEnc = createRaidEncounter(save, pack, { skipCountdown: true });
    const chillhowl = pack.bosses.find((b) => b.id === 'boss_barrow_chillhowl')!;
    expect(hellEnc.bossMaxHp).toBe(Math.round(chillhowl.maxHp * 1.28));
    expect(hellEnc.equippedBannerLabel).toBe('888镀金帐篷');
    expect(hellEnc.raidDifficulty).toBe('launch_day_hell');

    const { ledger: hellLedger } = generateLootSettlement(save, pack, 'boss_barrow_chillhowl', 0);
    expect(hellLedger.items.length).toBe(3);
    expect(hellLedger.unlockedCodexIds).toContain('codex_raid_launch_day_hell');

    // 3. 切换至极限竞速冲榜模式：狂暴时间压缩至 75%
    save = setRaidDifficulty(save, 'speedrun_challenge').save;
    const speedEnc = createRaidEncounter(save, pack, { skipCountdown: true });
    expect(speedEnc.enrageSec).toBe(Math.round(chillhowl.enrageSec * 0.75));
  });

  it('supports v11 Raid Mechanic Coach Teaching Mode across all 27 bosses (108 structured guides)', () => {
    const pack = loadValidatedPack();

    // 1. 校验 27 个首领（4座5人本 + 23全大满贯）共 108 个机制全部拥有完整结构化教学数据
    expect(pack.bosses.length).toBe(27);
    let totalGuides = 0;
    for (const boss of pack.bosses) {
      for (const mech of boss.mechanics) {
        expect(mech.guide, `${boss.id}/${mech.id} missing guide`).toBeDefined();
        expect(mech.guide!.mechanicDetail.length).toBeGreaterThan(15);
        expect(mech.guide!.tankTask.length).toBeGreaterThan(8);
        expect(mech.guide!.healerTask.length).toBeGreaterThan(8);
        expect(mech.guide!.dpsTask.length).toBeGreaterThan(8);
        expect(mech.guide!.wipeTrap.length).toBeGreaterThan(10);
        totalGuides += 1;
      }
    }
    expect(totalGuides).toBe(108);

    // 2. 新副本首次触发第一个技能 -> 自动进入 paused_tutorial，点“立刻按宏并继续”立即化解且解锁金牌讲本团长图鉴
    let save = createInitialSave(pack, { seed: 202611, skipCharacterCreate: true });
    expect(save.campaign.coachModeEnabled).toBe(true);
    let enc = createRaidEncounter(save, pack, { skipCountdown: true });

    for (let i = 0; i < 60 && enc.status === 'running'; i++) {
      enc = stepRaidEncounter(enc, 0.2, pack);
    }
    expect(enc.status).toBe('paused_tutorial');
    expect(enc.pendingTutorial).not.toBeNull();
    expect(enc.pendingTutorial!.isManualReview).toBe(false);
    expect(enc.pendingTutorial!.castActive).toBe(true);
    const firstMechId = enc.pendingTutorial!.mechanicId;

    // 暂停期间步进不会推进时间
    const frozenTime = enc.elapsedSec;
    enc = stepRaidEncounter(enc, 0.5, pack);
    expect(enc.elapsedSec).toBe(frozenTime);

    // 确认教学并一键自动施放推荐宏
    const ack = acknowledgeMechanicTutorial(enc, true);
    enc = ack.state;
    expect(enc.status).toBe('running');
    expect(enc.pendingTutorial).toBeNull();
    expect(ack.newlyTaughtId).toBe(firstMechId);
    expect(ack.unlockedCodexIds).toContain('codex_raid_coach_graduate');
    expect(enc.mechanics.find((m) => m.id === firstMechId)?.countered).toBe(true);

    // 3. 随时点击顶部任意技能手查复习 -> 进入手动复习态
    const secondMech = enc.mechanics[1]!;
    enc = openMechanicGuideReview(enc, secondMech.id);
    expect(enc.status).toBe('paused_tutorial');
    expect(enc.pendingTutorial?.isManualReview).toBe(true);
    expect(enc.pendingTutorial?.mechanicId).toBe(secondMech.id);
    enc = acknowledgeMechanicTutorial(enc, false).state;
    expect(enc.status).toBe('running');

    // 4. 关闭教学模式或重开已学技能时不会再自动暂停；重置本王教学后可再次精讲
    save = {
      ...save,
      campaign: {
        ...save.campaign,
        taughtMechanicIds: [...enc.taughtMechanicIds],
      },
    };
    const disabledEnc = toggleEncounterCoachMode(
      createRaidEncounter(setCoachModeEnabled(save, false).save, pack, { skipCountdown: true }),
      false,
    );
    expect(disabledEnc.coachModeEnabled).toBe(false);

    const resetRes = resetBossTutorials(save, pack, save.campaign.selectedBossId);
    expect(resetRes.save.campaign.taughtMechanicIds).not.toContain(firstMechId);
  });

  it('supports v12 Zero-to-Hero 4-Act Campaign, World-Channel Tavern Gacha, Rookie Training & 3-Way Guild Routes', () => {
    const pack = loadValidatedPack();

    // 1. 新周目以 PROLOGUE 独自 1 人起步（仅 mem_player_leader + 6 枚集结号角）
    let save = createInitialSave(pack, { seed: 202612, zeroToHero: true });
    expect(save.campaign.phase).toBe('PROLOGUE');
    expect(save.campaign.storyAct).toBe(1);
    expect(save.campaign.ownedMemberIds).toEqual([PLAYER_AVATAR_ID]);
    expect(save.campaign.recruitHorns).toBe(6);

    const started = startZeroToHeroCampaign(save, pack, {
      commanderTitle: '草根狗团',
      guildName: '不毛装五人小队',
      originId: 'iron_warrior',
    });
    save = started.save;
    expect(save.campaign.phase).toBe('PREP_RECRUIT');
    expect(save.campaign.selectedBossId).toBe('boss_d5_vc_vancleef');
    expect(started.unlockedCodexIds).toContain('codex_prologue_betrayed');

    // 2. 酒馆世界频道 5 连招募：用 5 枚号角瞬间结交 5 位新朋友并自动编入 5 人出战名单
    const pull1 = pullTavernGacha(save, pack, 'love_rookie', 5, 'horn');
    save = pull1.save;
    expect(pull1.results).toHaveLength(5);
    expect(save.campaign.recruitHorns).toBe(1);
    expect(save.campaign.activeRosterIds.length).toBe(5);
    expect(save.campaign.ownedMemberIds.length).toBeGreaterThanOrEqual(5);

    // 再抽重金池 2 轮 5 连（给足测试金币），验证 10 抽硬保底 SSR 必出 + 图鉴解锁
    save = {
      ...save,
      campaign: {
        ...save.campaign,
        resources: { ...save.campaign.resources, gold: 2000 },
      },
    };
    const pull2 = pullTavernGacha(save, pack, 'whale_legends', 5, 'gold');
    save = pull2.save;
    const pull3 = pullTavernGacha(save, pack, 'whale_legends', 5, 'gold');
    save = pull3.save;
    const allResults = [...pull1.results, ...pull2.results, ...pull3.results];
    expect(allResults.some((r) => r.rarity === 'SSR')).toBe(true);
    expect(save.profile.unlockedCodexIds).toContain('codex_gacha_first_ssr');
    expect(save.campaign.ownedMemberIds.length).toBeGreaterThanOrEqual(10);

    // 3. 菜鸟手把手特训 3 阶 -> 永久 +9 装等并解锁「绿卡菜鸟破茧成蝶」图鉴
    const rookie = pack.members.find((m) => m.id === 'rookie_green_war')!;
    const beforeIlvl = getMemberEffectiveItemLevel(rookie, save, pack);
    for (let lv = 1; lv <= 3; lv++) {
      const tr = trainRookieMember(save, pack, rookie.id);
      save = tr.save;
      expect(save.campaign.memberTraining[rookie.id]).toBe(lv);
      if (lv === 3) {
        expect(tr.unlockedCodexIds).toContain('codex_rookie_awakening');
      }
    }
    expect(getMemberEffectiveItemLevel(rookie, save, pack)).toBe(beforeIlvl + 9);

    // 4. 通关 5 人本范克里夫 -> 掉落 +2 集结号角 -> 满足条件晋级 Act 2 十人深穴！
    const { ledger } = generateLootSettlement(save, pack, 'boss_d5_vc_vancleef', 0);
    const fin = finalizeWeekOutcome(save, pack, {
      outcome: 'kill',
      wipes: 0,
      durationSec: 70,
      topDpsName: '草根狗团（你自己）',
      topDpsValue: 550,
      ledger,
    });
    save = fin.save;
    expect(save.campaign.clearedDungeon5Ids).toContain('boss_d5_vc_vancleef');
    expect(getActProgressionStatus(save).canPromote).toBe(true);

    const prom = promoteStoryAct(save, pack);
    save = prom.save;
    expect(save.campaign.storyAct).toBe(2);
    expect(save.campaign.selectedBossId).toBe('boss_barrow_chillhowl');
    expect(prom.unlockedCodexIds).toContain('codex_act1_dungeon_master');

    // 5. 中期三选一路线抉择（效率现实 G 团 & 黑心毛人团结局校验）
    const routeRes = chooseGuildRoute(save, 'pragmatic_gold');
    save = routeRes.save;
    expect(save.campaign.guildRoute).toBe('pragmatic_gold');
    expect(routeRes.unlockedCodexIds).toContain('codex_route_pragmatic_gold');
    expect(
      evaluateEndingId({
        ...save,
        campaign: { ...save.campaign, week: 8 },
      }),
    ).toBe('codex_ending_pragmatic_ace');

    const blackRes = chooseGuildRoute(save, 'black_heart');
    expect(blackRes.unlockedCodexIds).toContain('codex_route_black_heart');
    expect(
      evaluateEndingId({
        ...blackRes.save,
        campaign: { ...blackRes.save.campaign, week: 8 },
      }),
    ).toBe('codex_ending_black_dragon');
  });

  it('prevents zero-tank soft-lock via flex-tank secondaryRole launch, 5-pull trinity pity & 0G emergency recruit', () => {
    const pack = loadValidatedPack();

    // 1. 复现玩家真实阵容：夜雨声贼烦 + 三十九级甩狙王 + 雾岛听风 + 大漠(secondaryRole:tank) + 范尼(healer)
    let save = createInitialSave(pack, { seed: 202699, zeroToHero: true });
    save = startZeroToHeroCampaign(save, pack, {
      commanderTitle: '法爷狗团',
      guildName: '没抽到坦救援队',
      originId: 'arcane_mage',
    }).save;
    const flexParty = [
      'mem_yeyu_hanhan',
      'pug_sniper_hunter',
      'mem_wudao',
      'mem_damo',
      'mem_fanni',
    ];
    const evalFlex = evaluateSquadComposition(
      pack,
      flexParty,
      'boss_d5_vc_vancleef',
      save.campaign.prepBuffs,
      save,
    );
    expect(evalFlex.canLaunch).toBe(true);
    expect(evalFlex.warnings.some((w) => w.includes('副职客串主T'))).toBe(true);

    // 实战中大漠自动切防骑扛怪（带盾标 + 1.48x 血量），认真指挥能稳赢范克里夫！
    const flexSave = {
      ...save,
      campaign: { ...save.campaign, activeRosterIds: flexParty },
    };
    let enc = createRaidEncounter(flexSave, pack, { skipCountdown: true });
    const damoUnit = enc.members.find((u) => u.memberId === 'mem_damo')!;
    expect(damoUnit.role).toBe('tank');
    expect(damoUnit.hasTankBadge).toBe(true);
    expect(enc.activeTankId).toBe('mem_damo');
    for (let i = 0; i < 600 && enc.status === 'running'; i++) {
      for (const m of enc.mechanics) {
        if (m.castingRemainingSec > 0 && !m.countered) {
          enc = issueRaidCommand(enc, m.recommendedCommand);
        }
      }
      enc = stepRaidEncounter(enc, 0.25, pack, { disableMidEvents: true });
    }
    expect(enc.status).toBe('victory');

    // 2. 法爷开局 0 坦克 -> 5 连抽保底必出至少 1 名专职坦克！
    const p5 = pullTavernGacha(save, pack, 'love_rookie', 5, 'horn');
    expect(p5.results.some((r) => r.role === 'tank')).toBe(true);

    // 3. 破产且 0 专职坦克 -> 0G 免费急招萌新坦克救急并自动顶进主力！
    const brokeSave = {
      ...save,
      campaign: {
        ...save.campaign,
        recruitHorns: 0,
        resources: { ...save.campaign.resources, gold: 0 },
        ownedMemberIds: flexParty,
        activeRosterIds: flexParty,
      },
    };
    const rescue = recruitTargetedRole(brokeSave, pack, 'tank', 'free');
    expect(rescue.results).toHaveLength(1);
    expect(rescue.results[0]!.role).toBe('tank');
    expect(rescue.save.campaign.activeRosterIds).toContain(rescue.results[0]!.memberId);
  });
});
