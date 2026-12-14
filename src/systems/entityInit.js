// Shared runtime-entity hydration (used by Game.loadStage and routes.js entity swap) so both stay in sync.
export function hydrateProp(p) {
  if (p.kind === 'dirt_wall') { // W6-M7 S4b: keeps its authored size, remembers max hp for the crack sprite
    return { ...p, w: p.w || 56, h: p.h || 150, maxHp: p.hp, flash: 0, alive: true };
  }
  return {
    ...p,
    w: p.kind === 'secret_wall' ? (p.w || 42) : (p.kind === 'watchtower' ? (p.w || 76) : (p.kind === 'crate' ? 54 : (p.kind === 'engine_core' ? 70 : 38))),
    h: p.kind === 'secret_wall' ? (p.h || 110) : (p.kind === 'watchtower' ? (p.h || 150) : (p.kind === 'crate' ? 54 : (p.kind === 'engine_core' ? 96 : 52))),
    flash: 0,
    alive: true,
  };
}

export function hydratePow(p) {
  return {
    ...p,
    state: 'tied',
    timer: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    animTime: 0,
    dustCd: 0,
    jumpedOff: false,
  };
}
