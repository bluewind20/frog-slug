// Unified Stage Mechanics & Segment Registry (T7.1 ~ T7.8)
// Each stage mechanic module exports: onInit(game), onUpdate(game, dt), onRenderBg(game, ctx), onRenderFg(game, ctx)
// Optional hooks: onTongueTip(game, tipX, tipY), getTongueTargets(game), getCameraTransform(game)

import { getRouteIsolation, getRouteTongueTargets, onRouteTongueTip } from '../systems/routes.js';

const REGISTRY = Object.create(null);

export function registerStageMechanic(stageId, handler) {
  REGISTRY[stageId] = handler;
}

export function getStageMechanic(stageId) {
  return REGISTRY[stageId] || null;
}

export function initStageMechanic(game) {
  game.mechanic = null;
  game.disperseStampede = null;
  game.disperseInk = null;
  game.waterLevelY = null;
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.onInit === 'function') {
    handler.onInit(game);
  }
}

export function updateStageMechanic(game, dt) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.onUpdate === 'function') {
    handler.onUpdate(game, dt);
  }
}

export function renderStageMechanicHorizonBg(game, ctx) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.renderHorizonBg === 'function') {
    handler.renderHorizonBg(game, ctx);
  }
}

export function renderStageMechanicBg(game, ctx) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.onRenderBg === 'function') {
    handler.onRenderBg(game, ctx);
  }
}

export function renderStageMechanicFg(game, ctx) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.onRenderFg === 'function') {
    handler.onRenderFg(game, ctx);
  }
}

export function renderStageMechanicHud(game, ctx) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.renderHudBadge === 'function') {
    handler.renderHudBadge(game, ctx);
  }
}

export function checkMechanicTongueHit(game, tipX, tipY) {
  if (onRouteTongueTip(game, tipX, tipY)) return true;
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.onTongueTip === 'function') {
    return Boolean(handler.onTongueTip(game, tipX, tipY));
  }
  return false;
}

export function getMechanicTongueTargets(game) {
  const handler = REGISTRY[game.stage?.id];
  const routeT = getRouteTongueTargets(game);
  if (handler && typeof handler.getTongueTargets === 'function') {
    const own = handler.getTongueTargets(game) || [];
    return routeT.length ? own.concat(routeT) : own;
  }
  return routeT;
}

// W6-M6: route fork/merge notification -> handler.onRouteChange(game, key, def, phase)
export function notifyMechanicRoute(game, key, def, phase) {
  const handler = REGISTRY[game?.stage?.id];
  if (handler && typeof handler.onRouteChange === 'function') {
    handler.onRouteChange(game, key, def, phase || (def ? 'fork' : 'merge'));
  }
}

export function getMechanicCameraTransform(game) {
  const handler = REGISTRY[game.stage?.id];
  if (handler && typeof handler.getCameraTransform === 'function') {
    return handler.getCameraTransform(game) || null;
  }
  return null;
}

/**
 * W1.0: Spatial Isolation Contract for segments (worm belly, sky freefall, rotating station)
 * and dedicated extra-mode arenas (endless village defense).
 * Mechanics may implement optional `getIsolation(game)` returning partial flags:
 *   - hideStagePlatforms: suppress stage platform collision & rendering
 *   - hideStagePows: hide & disable rescue of normal stage POWs
 *   - hideStageProps: hide & disable normal stage props
 *   - hideStageHazards: hide & disable normal stage hazards
 *   - hideStageGround: hide normal ground band rendering
 *   - customPlatforms: optional array of { x, y, w, style } active during segment
 */
export function getMechanicIsolation(game) {
  const base = {
    hideStagePlatforms: false,
    hideStagePows: false,
    hideStageProps: false,
    hideStageHazards: false,
    hideStageGround: false,
    hideStageMidBg: false,
    hideStageAnchors: false,
    customPlatforms: null,
  };
  if (game?.mode?.type === 'endless') {
    base.hideStagePows = true;
    base.hideStageProps = true;
    base.hideStageHazards = true;
    return base;
  }
  const handler = REGISTRY[game?.stage?.id];
  let out = base;
  if (handler && typeof handler.getIsolation === 'function') {
    const custom = handler.getIsolation(game);
    if (custom) out = { ...base, ...custom };
  }
  const routeIso = getRouteIsolation(game);
  if (routeIso) out = { ...out, ...routeIso };
  return out;
}

export function getActivePlatforms(game) {
  const iso = getMechanicIsolation(game);
  if (Array.isArray(iso.customPlatforms)) return iso.customPlatforms;
  if (iso.hideStagePlatforms) return [];
  return game?.platforms || [];
}
