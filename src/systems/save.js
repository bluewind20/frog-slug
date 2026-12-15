// T3: Persistent Save System v3 (migration from v2, corruption backup, Stage 2 schema ready)

export const SAVE_KEY_V3 = 'frog_slug_save_v3';
export const SAVE_KEY_BROKEN = 'frog_slug_save_v3_broken';
export const LEGACY_KEY_V2 = 'frog_slug_high_score_v2';

const RANK_ORDER = { C: 1, B: 2, A: 3, S: 4 };

// W6-M6 S9: stages that have A/B branch routes
export const ROUTE_STAGE_IDS = ['valley', 'cave', 'ocean', 'sky'];

function normalizeRoutes(r) {
  return { A: { cleared: Boolean(r?.A?.cleared) }, B: { cleared: Boolean(r?.B?.cleared) } };
}

function mergeStages(rawStages) {
  const out = { ...rawStages };
  for (const id of ROUTE_STAGE_IDS) {
    if (out[id] && typeof out[id] === 'object') out[id] = { ...out[id], routes: normalizeRoutes(out[id].routes) };
  }
  return out;
}

export function cleanArcadeEntry(e) {
  if (!e || typeof e !== 'object') return null;
  const name = String(e.name ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'A');
  return {
    name,
    score: Math.max(0, Math.floor(Number(e.score) || 0)),
    continues: Math.max(0, Math.floor(Number(e.continues) || 0)),
    stage: Math.min(8, Math.max(1, Math.floor(Number(e.stage) || 1))),
    cleared: Boolean(e.cleared),
    date: typeof e.date === 'string' ? e.date.slice(0, 10) : '',
  };
}

function sortArcadeBoard(list) {
  return list.sort((a, b) => b.score - a.score || a.continues - b.continues);
}

function cleanArcadeBoard(raw) {
  if (!Array.isArray(raw)) return [];
  return sortArcadeBoard(raw.map(cleanArcadeEntry).filter(Boolean)).slice(0, 10);
}

export function createDefaultSave() {
  return {
    version: 3,
    highScore: 12000,
    coins: 0,
    stages: {},
    unlocks: { abilities: [], characters: ['green'] },
    selectedCharacter: 'green',
    village: { buildings: {}, weaponUpgrades: {}, cosmetics: {}, ownedCosmetics: [], charUpgrades: {}, startBuff: null, ownedStartBuffs: [] },
    codex: { fusions: [], enemies: [], enemyKills: {}, collectibles: [], sisterNotes: [] },
    records: { bossRushBestTime: null, endlessBestWave: 0, dailyCompleted: [], dailyBestScores: {}, arcadeBoard: [] },
    ending: null,
    stats: { totalPowsRescued: 0, spared: 0, goatsSwallowed: 0, bulletsReturned: 0, screensSmashed: 0 },
    tutorials: {},
    settings: { autoAim: false, hpTier: 'standard', autoFire: false, crt: false, crtDefaultOff: true, mute: false, difficulty: 'normal', keyScheme: 'classic', landscapeMode: false },
  };
}

function mergeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    version: 3,
    highScore: Number(raw.highScore) || base.highScore,
    coins: Number(raw.coins) || 0,
    stages: raw.stages && typeof raw.stages === 'object' ? mergeStages(raw.stages) : {},
    unlocks: { ...base.unlocks, ...(raw.unlocks || {}) },
    selectedCharacter: raw.selectedCharacter || 'green',
    village: {
      ...base.village,
      ...(raw.village || {}),
      buildings: { ...(raw.village?.buildings || {}) },
      weaponUpgrades: { ...(raw.village?.weaponUpgrades || {}) },
      cosmetics: { ...(raw.village?.cosmetics || {}) },
      ownedCosmetics: Array.isArray(raw.village?.ownedCosmetics) ? [...raw.village.ownedCosmetics] : [],
      charUpgrades: { ...(raw.village?.charUpgrades || {}) },
      ownedStartBuffs: (() => {
        const list = Array.isArray(raw.village?.ownedStartBuffs) ? [...raw.village.ownedStartBuffs] : [];
        if (raw.village?.startBuff && !list.includes(raw.village.startBuff)) list.push(raw.village.startBuff);
        return list;
      })(),
    },
    codex: {
      ...base.codex,
      ...(raw.codex || {}),
      enemyKills: { ...(raw.codex?.enemyKills || {}) },
      collectibles: Array.isArray(raw.codex?.collectibles) ? [...raw.codex.collectibles] : [],
      sisterNotes: Array.isArray(raw.codex?.sisterNotes) ? [...raw.codex.sisterNotes] : [],
    },
    records: {
      ...base.records,
      ...(raw.records || {}),
      dailyCompleted: Array.isArray(raw.records?.dailyCompleted) ? [...raw.records.dailyCompleted] : [],
      dailyBestScores: raw.records?.dailyBestScores && typeof raw.records.dailyBestScores === 'object'
        ? { ...raw.records.dailyBestScores }
        : {},
      arcadeBoard: cleanArcadeBoard(raw.records?.arcadeBoard),
    },
    ending: raw.ending || null,
    stats: { ...base.stats, ...(raw.stats || {}) },
    tutorials: { ...base.tutorials, ...(raw.tutorials || {}) },
    settings: (() => {
      const s = { ...base.settings, ...(raw.settings || {}) };
      if (raw.settings?.autoAim === undefined) s.autoAim = true;
      if (!['casual', 'standard', 'arcade'].includes(raw.settings?.hpTier)) s.hpTier = 'casual';
      if (s.keyScheme !== 'classic' && s.keyScheme !== 'simple') s.keyScheme = 'classic';
      return s;
    })(),
  };
}

export class SaveManager {
  constructor() {
    this.data = this.load();
    this._dirty = false;
    this._flushTimer = null;
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => this.flush());
      window.addEventListener('beforeunload', () => this.flush());
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flush();
      });
    }
  }

  load() {
    let rawStr = null;
    try {
      rawStr = localStorage.getItem(SAVE_KEY_V3);
    } catch {
      return createDefaultSave();
    }

    if (rawStr !== null) {
      try {
        const parsed = JSON.parse(rawStr);
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid save root');
        return mergeSave(parsed);
      } catch {
        try {
          localStorage.setItem(SAVE_KEY_BROKEN, rawStr);
        } catch {}
        const fresh = createDefaultSave();
        this._writeRaw(fresh);
        return fresh;
      }
    }

    // First run on v3: migrate highScore from legacy v2 key if present
    const fresh = createDefaultSave();
    try {
      const oldHi = localStorage.getItem(LEGACY_KEY_V2);
      if (oldHi !== null && Number.isFinite(Number(oldHi)) && Number(oldHi) > 0) {
        fresh.highScore = Number(oldHi);
      }
    } catch {}
    this._writeRaw(fresh);
    return fresh;
  }

  _writeRaw(obj) {
    try {
      localStorage.setItem(SAVE_KEY_V3, JSON.stringify(obj));
    } catch {}
  }

  persist() {
    this._dirty = false;
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    this._writeRaw(this.data);
  }

  persistDeferred(delayMs = 800) {
    this._dirty = true;
    if (this._flushTimer) return;
    this._flushTimer = setTimeout(() => {
      this._flushTimer = null;
      if (this._dirty) this.persist();
    }, delayMs);
  }

  flush() {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    if (this._dirty) {
      this._dirty = false;
      this._writeRaw(this.data);
    }
  }

  setSetting(key, value) {
    if (!this.data.settings || typeof this.data.settings !== 'object') {
      this.data.settings = createDefaultSave().settings;
    }
    this.data.settings[key] = value;
    this.persist();
  }

  setHighScore(score) {
    if (score > this.data.highScore) {
      this.data.highScore = score;
      this.persistDeferred();
    }
  }

  qualifiesArcadeBoard(score) {
    const b = this.data.records?.arcadeBoard;
    if (!Array.isArray(b) || b.length < 10) return true;
    return Number(score) > b[b.length - 1].score;
  }

  addArcadeEntry(entry) {
    if (!this.data.records) this.data.records = createDefaultSave().records;
    if (!Array.isArray(this.data.records.arcadeBoard)) this.data.records.arcadeBoard = [];
    const e = cleanArcadeEntry(entry);
    const b = this.data.records.arcadeBoard;
    b.push(e);
    sortArcadeBoard(b); // stable: equal score+continues keeps insertion order
    if (b.length > 10) b.length = 10;
    this.persist();
    return b.indexOf(e);
  }

  incStat(key, delta = 1) {
    this.data.stats[key] = (this.data.stats[key] || 0) + delta;
    this.persistDeferred();
  }

  getStageRecord(stageId) {
    if (!this.data.stages[stageId]) {
      this.data.stages[stageId] = {
        cleared: false,
        bestRank: null,
        bestTime: null,
        bestScore: 0,
        medals: [],
        hardCleared: false,
        hardBestRank: null,
        hidden: {},
      };
      if (ROUTE_STAGE_IDS.includes(stageId)) this.data.stages[stageId].routes = normalizeRoutes(null);
    } else if (ROUTE_STAGE_IDS.includes(stageId) && !this.data.stages[stageId].routes) {
      this.data.stages[stageId].routes = normalizeRoutes(null);
    }
    if (!this.data.stages[stageId].hidden) this.data.stages[stageId].hidden = {};
    return this.data.stages[stageId];
  }

  getRoutesDone(stageId) {
    const r = this.data.stages[stageId]?.routes;
    return (r?.A?.cleared ? 1 : 0) + (r?.B?.cleared ? 1 : 0);
  }

  isStageUnlocked(stageIndex, stages, unlockAll = false) {
    if (unlockAll || stageIndex <= 0) return true;
    const prevStage = stages[stageIndex - 1];
    if (!prevStage) return false;
    const rec = this.data.stages[prevStage.id];
    return Boolean(rec && rec.cleared);
  }

  recordStageClear(stageId, summary) {
    const rec = this.getStageRecord(stageId);
    const prevMedals = new Set(rec.medals || []);
    const newMedals = summary.medals.filter((m) => !prevMedals.has(m));
    for (const m of summary.medals) prevMedals.add(m);

    rec.cleared = true;
    if ((summary.route === 'A' || summary.route === 'B') && rec.routes) rec.routes[summary.route].cleared = true;
    rec.medals = Array.from(prevMedals);
    if (summary.stageScore > (rec.bestScore || 0)) rec.bestScore = summary.stageScore;
    if (rec.bestTime === null || summary.elapsed < rec.bestTime) {
      rec.bestTime = Math.round(summary.elapsed * 10) / 10;
    }
    if (!rec.bestRank || (RANK_ORDER[summary.rank] || 0) > (RANK_ORDER[rec.bestRank] || 0)) {
      rec.bestRank = summary.rank;
    }
    if (summary.isHard) {
      rec.hardCleared = true;
      if (!rec.hardBestRank || (RANK_ORDER[summary.rank] || 0) > (RANK_ORDER[rec.hardBestRank] || 0)) {
        rec.hardBestRank = summary.rank;
      }
    }

    const coinMult = Number(summary.coinMult) > 0 ? Number(summary.coinMult) : 1.0;
    const coinsEarned = Math.round((summary.baseCoins + newMedals.length * 30) * coinMult);
    this.data.coins = (this.data.coins || 0) + coinsEarned;
    this.data.stats.totalPowsRescued = (this.data.stats.totalPowsRescued || 0) + (summary.powCount || 0);
    this.persist();

    return { newMedals, coinsEarned };
  }
}
