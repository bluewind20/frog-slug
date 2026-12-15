// W6-M4 S4: idle skits ("闲时小剧场") - goats caught doing something silly before they notice the player.
// Data: stage.idleSkits = [{ id, x, kind }]. Props live in game.skitProps (drawn before enemies by worldRenderer),
// goats are normal enemies tagged with e.skit = kind (AI frozen in game.js enemy loop until interrupted).
import { VIEW_WIDTH, GROUND_Y } from '../level.js';

const SPAWN_AHEAD = 240;
const NEAR_DIST = 340; // 玩家靠近惊醒闲时小剧场距离(px)（原 520，须 >300 兼容 verify_W6_M4_skits）
const BLAST_DIST = 120;

export const SKIT_KINDS = ['campfire', 'chess', 'sleep', 'mirror', 'graze'];

export function initIdleSkits(game, defs) {
  game.idleSkitDefs = (defs || []).map((d) => ({ ...d, spawned: false }));
  game.skits = [];
  game.skitProps = [];
}

function layout(kind, x) {
  switch (kind) {
    case 'campfire':
      return {
        props: [{ x, key: 'm4_campfire_0', anim: ['m4_campfire_0', 'm4_campfire_1'] }],
        goats: [{ x: x - 66, facing: 1 }, { x: x + 66, facing: -1 }],
      };
    case 'chess':
      return {
        props: [
          { x: x - 118, key: 'm4_stool' },
          { x: x + 118, key: 'm4_stool' },
          { x, key: 'm4_chess_table' },
        ],
        goats: [{ x: x - 62, facing: 1 }, { x: x + 62, facing: -1 }],
      };
    case 'sleep':
      return { props: [], goats: [{ x, facing: -1 }] };
    case 'mirror':
      return { props: [{ x: x - 56, key: 'm4_mirror_stand' }], goats: [{ x: x + 10, facing: -1 }] };
    case 'graze':
      return { props: [], goats: [{ x, facing: -1 }] };
    default:
      return null;
  }
}

export function spawnSkit(game, kind, x, y = GROUND_Y, id = null) {
  const lay = layout(kind, x);
  if (!lay) return null;
  const skit = { id: id || `skit_${kind}_${Math.round(x)}`, kind, x, y, goats: [], props: [] };
  for (const p of lay.props) {
    const prop = { ...p, y, group: skit.id, kind };
    game.skitProps.push(prop);
    skit.props.push(prop);
  }
  for (const g of lay.goats) {
    const before = game.enemies.length;
    game._spawnEnemy({ type: 'rifle', x: g.x, y, exactPos: true, discovered: false });
    const e = game.enemies[game.enemies.length - 1];
    if (game.enemies.length === before || !e) continue;
    e.skit = kind;
    e.skitGroup = skit.id;
    e.facing = g.facing;
    e.enterTimer = 0; // no hop-in entry
    e.enterDash = false;
    e._skitHp = e.hp;
    skit.goats.push(e);
  }
  game.skits.push(skit);
  return skit;
}

// Interrupt every goat of the skit that `e` belongs to. `dying`: e was just killed, so it skips the startle.
export function interruptSkit(game, e, dying = false) {
  if (!e || !e.skit) return;
  const group = e.skitGroup;
  const kind = e.skit;
  const dur = kind === 'sleep' ? 0.8 : 0.4;
  for (const o of game.enemies.concat(dying ? [e] : [])) {
    if (!o.skit || o.skitGroup !== group) continue;
    o.skit = null;
    o.discovered = true;
    if (o === e && dying) continue;
    game._goatStartle(o, dur);
  }
}

// Called by _detonateExplosion: any skit goat within BLAST_DIST of the blast wakes its whole group.
export function skitExplosion(game, x, y) {
  for (const e of game.enemies.slice()) {
    if (!e.skit) continue;
    if (Math.abs(e.x - x) < BLAST_DIST && Math.abs((e.y - 40) - y) < 160) interruptSkit(game, e);
  }
}

export function updateIdleSkits(game, dt) {
  // spawn on approach
  for (const d of game.idleSkitDefs || []) {
    if (d.spawned) continue;
    if (game.activeLockEncounter) break; // never add skit goats while a lock arena is being fought
    if (d.x < game.camX + VIEW_WIDTH + SPAWN_AHEAD) {
      d.spawned = true;
      if (d.x < game.camX - 150) continue; // already passed (debug jump / teleport)
      spawnSkit(game, d.kind, d.x, GROUND_Y, d.id);
    }
  }
  const p = game.player;
  for (const e of game.enemies.slice()) {
    if (!e.skit) continue;
    if (e.x < game.camX - 150) { // left behind: drop it so it never blocks autofire / clears
      const i = game.enemies.indexOf(e);
      if (i !== -1) game.enemies.splice(i, 1);
      continue;
    }
    const inView = e.x >= game.camX && e.x <= game.camX + VIEW_WIDTH;
    const blockedByWall = (game.setPieces || []).some((sp) => {
      if (sp.type !== 'wall_burst' || sp.state !== 'idle' || typeof sp.wallX !== 'number') return false;
      const lo = Math.min(p.x, e.x);
      const hi = Math.max(p.x, e.x);
      return sp.wallX > lo && sp.wallX < hi;
    });
    if ((inView && !blockedByWall && Math.abs(p.x - e.x) < NEAR_DIST) || e.hp < e._skitHp) interruptSkit(game, e);
  }
}

// Convenience for tests / render: current frame key of a skit goat (null if not in a skit).
export function skitGoatKey(e, time) {
  switch (e.skit) {
    case 'campfire': return 'm4_goat_warm';
    case 'chess': return 'm4_goat_chess';
    case 'mirror': return 'm4_goat_mirror';
    case 'sleep': return Math.floor(time / 0.8) % 2 === 0 ? 'm4_goat_sleep_0' : 'm4_goat_sleep_1';
    case 'graze': return 'goatEat';
    default: return null;
  }
}
