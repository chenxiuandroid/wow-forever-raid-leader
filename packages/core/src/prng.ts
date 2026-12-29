export interface DeterministicRng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  weightedPick<T extends { weight: number }>(entries: readonly T[]): T;
  getState(): number;
}

/**
 * Mulberry32 确定性伪随机数生成器（纯函数逻辑，零环境依赖）
 */
export function createPrng(seed: number): DeterministicRng {
  let state = seed >>> 0;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min: number, max: number): number {
    if (max < min) {
      throw new Error(`Invalid int range: min=${min} > max=${max}`);
    }
    return Math.floor(next() * (max - min + 1)) + min;
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array');
    }
    const idx = Math.floor(next() * items.length);
    return items[idx]!;
  }

  function weightedPick<T extends { weight: number }>(entries: readonly T[]): T {
    if (entries.length === 0) {
      throw new Error('Cannot weightedPick from an empty array');
    }
    const total = entries.reduce((sum, e) => sum + e.weight, 0);
    if (total <= 0) {
      throw new Error('Total weight must be positive');
    }
    let roll = next() * total;
    for (const entry of entries) {
      roll -= entry.weight;
      if (roll <= 0) {
        return entry;
      }
    }
    return entries[entries.length - 1]!;
  }

  function getState(): number {
    return state >>> 0;
  }

  return { next, int, pick, weightedPick, getState };
}
