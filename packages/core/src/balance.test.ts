import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateContentPack } from '@wow-rl/shared';
import {
  DUNGEON_5_ALL_4_IDS,
  autoFillRoster,
  createInitialSave,
  createPrng,
  createRaidEncounter,
  issueRaidCommand,
  purchasePrepSupply,
  selectTargetBoss,
  stepRaidEncounter,
} from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');

const PACK = (() => {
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
  if (!res.ok) throw new Error(res.errors.join('\n'));
  return res.pack;
})();

function simulateRaidFight(
  bossId: string,
  mode: 'active_leader' | 'afk_leader',
  seed: number,
  withSupplies: boolean,
) {
  let save = createInitialSave(PACK, { seed });
  save = selectTargetBoss(save, PACK, bossId).save;
  save = autoFillRoster(save, PACK).save;
  if (withSupplies) {
    save = purchasePrepSupply(save, 'flasks').save;
    save = purchasePrepSupply(save, 'resistPotions').save;
  }

  let enc = createRaidEncounter(save, PACK, { skipCountdown: true, seedOffset: seed });

  for (let i = 0; i < 850; i++) {
    if (enc.status === 'victory' || enc.status === 'wipe') break;

    if (mode === 'active_leader') {
      for (const m of enc.mechanics) {
        if (
          m.castingRemainingSec > 0 &&
          m.castingRemainingSec <= m.castDurationSec - 0.5 &&
          !m.countered
        ) {
          enc = issueRaidCommand(enc, m.recommendedCommand);
        }
      }
      const alive = enc.members.filter((u) => u.alive);
      const avgTilt =
        alive.reduce((s, u) => s + u.tilt, 0) / Math.max(1, alive.length);
      if (avgTilt >= 48) {
        enc = issueRaidCommand(enc, 'CALL_RALLY_CALM');
      }
    }

    enc = stepRaidEncounter(enc, 0.25, PACK, { disableMidEvents: true });
  }

  return enc;
}

describe('Monte Carlo Raid & Loot Balance Verification', () => {
  it(
    'keeps Chillhowl (10m) engaging (55–120s clear), winnable with active leading (>=75%) and lethal if AFK (<=20%)',
    () => {
      const runs = 40;
      let activeWins = 0;
      let afkWins = 0;
      let totalActiveDuration = 0;

      for (let i = 0; i < runs; i++) {
        const seed = 1000 + i * 37;
        const activeRes = simulateRaidFight('boss_barrow_chillhowl', 'active_leader', seed, false);
        const afkRes = simulateRaidFight('boss_barrow_chillhowl', 'afk_leader', seed, false);

        expect(Number.isNaN(activeRes.bossHp)).toBe(false);
        expect(Number.isNaN(afkRes.bossHp)).toBe(false);

        if (activeRes.status === 'victory') {
          activeWins++;
          totalActiveDuration += activeRes.elapsedSec;
        }
        if (afkRes.status === 'victory') {
          afkWins++;
        }
      }

      const activeWinRate = activeWins / runs;
      const afkWinRate = afkWins / runs;
      const avgClearSec = activeWins > 0 ? totalActiveDuration / activeWins : 0;

      console.log(
        `[Balance] 寒嚎(10人) 40场蒙特卡洛 -> 认真指挥胜率 ${(activeWinRate * 100).toFixed(1)}% (均耗时 ${avgClearSec.toFixed(0)}s) | 挂机不指挥胜率 ${(afkWinRate * 100).toFixed(1)}%`,
      );

      expect(activeWinRate).toBeGreaterThanOrEqual(0.75);
      expect(afkWinRate).toBeLessThanOrEqual(0.2);
      expect(avgClearSec).toBeGreaterThanOrEqual(55);
      expect(avgClearSec).toBeLessThanOrEqual(120);
    },
    15000,
  );

  it(
    'validates all remaining 22 bosses (100% 23/23 Grand Slam: 9/9 Barrow Deeps + 13/13 Hyjal Summit + Onyxia) active vs AFK contrast',
    () => {
      for (const bossId of [
        'boss_barrow_tangleclaw',
        'boss_barrow_spiders',
        'boss_barrow_well',
        'boss_barrow_amethrax',
        'boss_barrow_songwood',
        'boss_barrow_ravus_darlissa',
        'boss_barrow_sonia',
        'boss_barrow_umbrinoth',
        'boss_hyjal_bandalar',
        'boss_hyjal_gloomlurker',
        'boss_hyjal_gharalis',
        'boss_hyjal_kathris',
        'boss_hyjal_decay_ancient',
        'boss_hyjal_timelost',
        'boss_hyjal_sylvestris',
        'boss_hyjal_anara',
        'boss_hyjal_minderel',
        'boss_hyjal_stillwind',
        'boss_hyjal_thorns_council',
        'boss_hyjal_nythus',
        'boss_hyjal_wild_king',
        'boss_onyxia_revamp',
      ]) {
        const runs = 12;
        let activeWins = 0;
        let afkWins = 0;
        let activeDurSum = 0;

        for (let i = 0; i < runs; i++) {
          const seed = 5000 + i * 53;
          const activeRes = simulateRaidFight(bossId, 'active_leader', seed, true);
          const afkRes = simulateRaidFight(bossId, 'afk_leader', seed, false);
          if (activeRes.status === 'victory') {
            activeWins++;
            activeDurSum += activeRes.elapsedSec;
          }
          if (afkRes.status === 'victory') afkWins++;
        }

        const avgSec = activeWins > 0 ? activeDurSum / activeWins : 0;
        console.log(
          `[Balance] ${bossId} 12场蒙特卡洛 -> 认真指挥胜率 ${((activeWins / runs) * 100).toFixed(1)}% (均耗时 ${avgSec.toFixed(0)}s) | 挂机胜率 ${((afkWins / runs) * 100).toFixed(1)}%`,
        );

        expect(activeWins / runs).toBeGreaterThanOrEqual(0.7);
        expect(afkWins / runs).toBeLessThanOrEqual(0.2);
      }
    },
    20000,
  );

  it(
    'validates all 4 classic Act-1 5-Man Dungeon bosses active leading (>=75%) vs AFK (<=20%) contrast',
    () => {
      for (const bossId of DUNGEON_5_ALL_4_IDS) {
        const runs = 12;
        let activeWins = 0;
        let afkWins = 0;
        let durSum = 0;

        for (let i = 0; i < runs; i++) {
          const seed = 9000 + i * 47;
          const activeRes = simulateRaidFight(bossId, 'active_leader', seed, false);
          const afkRes = simulateRaidFight(bossId, 'afk_leader', seed, false);
          if (activeRes.status === 'victory') {
            activeWins++;
            durSum += activeRes.elapsedSec;
          }
          if (afkRes.status === 'victory') afkWins++;
        }

        const avgSec = activeWins > 0 ? durSum / activeWins : 0;
        console.log(
          `[Balance 5-Man] ${bossId} 12场蒙特卡洛 -> 认真指挥胜率 ${((activeWins / runs) * 100).toFixed(1)}% (均耗时 ${avgSec.toFixed(0)}s) | 挂机胜率 ${((afkWins / runs) * 100).toFixed(1)}%`,
        );

        expect(activeWins / runs).toBeGreaterThanOrEqual(0.75);
        expect(afkWins / runs).toBeLessThanOrEqual(0.2);
      }
    },
    15000,
  );

  it('verifies 5,000 weighted loot rolls match configured probability distribution', () => {
    const table = PACK.lootTables.find((t) => t.id === 'loot_barrow_chillhowl')!;
    const totalWeight = table.entries.reduce((s, e) => s + e.weight, 0);
    const rng = createPrng(20261229);
    const counts = new Map<string, number>();

    const rolls = 5000;
    for (let i = 0; i < rolls; i++) {
      const pick = rng.weightedPick(table.entries);
      counts.set(pick.itemId, (counts.get(pick.itemId) ?? 0) + 1);
    }

    for (const entry of table.entries) {
      const expected = entry.weight / totalWeight;
      const observed = (counts.get(entry.itemId) ?? 0) / rolls;
      expect(Math.abs(observed - expected)).toBeLessThan(0.025);
    }
  });
});
