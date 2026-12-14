// Wave6-S2: three-tier heart system (independent from difficulty.js).
export const HP_TIERS = Object.freeze({
  casual: Object.freeze({ id: 'casual', label: '休闲', hearts: 5, autoAim: true, enemyBulletVisScale: 1 }),
  standard: Object.freeze({ id: 'standard', label: '标准', hearts: 3, autoAim: false, enemyBulletVisScale: 1 }),
  arcade: Object.freeze({ id: 'arcade', label: '街机', hearts: 1, autoAim: false, enemyBulletVisScale: 1.2 }),
});

export function getHpTierId(game) {
  const o = game?.hpTierOverride;
  if (o && HP_TIERS[o]) return o;
  const v = game?.save?.settings?.hpTier;
  return v && HP_TIERS[v] ? v : 'standard';
}

export function getHpTier(game) {
  return HP_TIERS[getHpTierId(game)];
}

export function heartUnit(game, p) {
  return ((p && p.maxHp) || 100) / getHpTier(game).hearts;
}

// Heal by whole hearts for non-casual tiers; casual keeps raw amount.
export function healPlayer(game, p, amount) {
  const tier = getHpTier(game);
  if (tier.id === 'casual') {
    p.hp = Math.min(p.maxHp, p.hp + amount);
    return;
  }
  const unit = heartUnit(game, p);
  const n = Math.max(1, Math.round(amount / 20));
  p.hp = Math.min(p.maxHp, Math.ceil(p.hp / unit - 1e-6) * unit + n * unit);
}

export function applyHpTier(game, { fromUserToggle = false } = {}) {
  const tier = getHpTier(game);
  game.enemyBulletVisScale = tier.enemyBulletVisScale;
  if (fromUserToggle || game.hpTierOverride) {
    game.autoAim = tier.autoAim;
    const btn = typeof document !== 'undefined' ? document.getElementById('btn-autoaim') : null;
    if (btn) btn.textContent = game.autoAim ? '自瞄: 开' : '自瞄: 关';
    if (fromUserToggle && game.saveSystem) game.saveSystem.setSetting('autoAim', game.autoAim);
  }
  const p = game.player;
  if (fromUserToggle && p && game.state === 'playing' && p.hp > 0) {
    const unit = heartUnit(game, p);
    p.hp = Math.max(unit, Math.floor(p.hp / unit + 1e-6) * unit);
  }
}
