// W0.1: Deterministic PRNG (Mulberry32) with isolated Gameplay & FX streams

export function normalizeSeed(seed, fallback = 1) {
  const n = Number(seed);
  if (!Number.isFinite(n)) return (fallback >>> 0) || 1;
  return (n >>> 0) || 1;
}

export function createRng(seed = 1) {
  let state = normalizeSeed(seed, 1);
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRunSeed() {
  const now = Date.now() >>> 0;
  const perf = typeof performance !== 'undefined'
    ? (Math.floor(performance.now() * 1000) >>> 0)
    : 0x9e3779b9;
  return normalizeSeed((now ^ (perf << 7) ^ (perf >>> 5)) >>> 0, 1);
}
