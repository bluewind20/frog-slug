// Pure World Renderer extracted from src/game.js (W0.3 M4)
// Strictly rendering only — zero gameplay state mutations.

import { renderBossIntroBg, renderBossIntroFg, beginBossIntroClip } from '../bosses/bossIntro.js';
import { isTouchFont } from './fontScale.js';
import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../level.js';
import { renderTitleScreen, renderHud, renderOverlayScreen } from '../hud.js';
import { renderAnchors, renderTongue } from '../systems/tongue.js';
import { pickVehicleFrame, HOP_BAR_SHOW_T, HOP_TAP_T } from '../systems/vehicles.js';
import { renderSetPieces, drawParaSkin } from '../systems/setPieces.js';
import { renderRouteWorld, renderRouteOverlay } from '../systems/routes.js';
import { renderHiddenZoneWorld, renderHiddenZoneOverlay } from '../systems/hiddenZones.js';
import { renderBoss5to8FarBg } from '../bosses/boss5to8.js';
import { getPartWorldBox, getPartAnchorWorld, BOSS_PART_CFG } from '../bosses/bossParts.js';
import { getGoatSpriteKey, renderGoatOverlays } from '../systems/goatBrain.js';
import { skitGoatKey } from '../systems/idleSkits.js';
import { renderFrogFaceOverlay } from '../systems/juice.js';
import { renderFusionEffects, findFusionRecipe } from '../systems/fusion.js';
import { getAbilitySpriteKey, renderFrogAbilityOverlays } from '../systems/frogAbilities.js';
import {
  getBossPhaseSpriteKey,
  getBossWindupAnchor,
  BOSS_CFG,
  renderBossControllerBg,
  renderBossControllerFg,
} from '../bosses/bossController.js';
import {
  renderStageMechanicHorizonBg,
  renderStageMechanicBg,
  renderStageMechanicFg,
  renderStageMechanicHud,
  getMechanicCameraTransform,
  getMechanicIsolation,
} from '../mechanics/index.js';
import {
  renderVillage,
  renderFrogCosmetics,
  getVehiclePaintFilter,
} from '../systems/village.js';
import { getSelectedCharacter, resolveCharacterSpriteKey } from '../systems/characters.js';
import { renderExtraModeBg, renderExtraModeHud } from '../systems/modes.js';
import { renderStageCollectible, renderCodexOverlay } from '../systems/codex.js';
import { canOfferGrassToEmperor, renderComicCutscene } from '../systems/narrative.js';
import { renderEnvNarrativeBg } from '../systems/envNarrative.js';
import { renderForm, renderFormSources } from '../systems/frogForms.js';
import {
  renderWeaponAttachmentVfx,
  renderBulletTrail,
  renderEnemyTelegraphVfx,
  renderWatchtower,
  renderBouncePad,
  renderMudPool,
  renderLivingWorldBg,
  renderLivingWorldFg,
  renderSecretWallCue,
  renderShootReticle,
  renderBoardCue,
} from './gamefeelVfx.js';
import {
  renderHoverThrusterVfx,
  renderQuicksandVfx,
  renderGeyserVfx,
  renderLaserGateVfx,
  renderPickupGlowVfx,
  renderOverdriveAuraVfx,
  renderDevourSuctionVfx,
  renderEnergyShieldVfx,
  renderMidBossAuraVfx,
  renderBossChargeTelegraphVfx,
  renderBossLaserTelegraphVfx,
  renderDropHazardTelegraphVfx,
  renderWaterBackVfx,
  renderWaterFrontVfx,
  getWaterPaletteName,
  drawStarFlare,
} from './vfxRenderer.js';

const BOSS_PART_FLASH_ALPHA = 0.52; // Boss 部件受击白闪叠加强度

const PLATFORM_PALETTES = {
  wood: { strut: '#59361a', deck: '#a8672b', hi: '#d69049', line: '#3a2310' },
  stone: { strut: '#4f4e48', deck: '#8c8a7d', hi: '#bab7a4', line: '#3b3a34' },
  sandstone: { strut: '#8c5d2a', deck: '#d49d4a', hi: '#f2cb7c', line: '#6e471c' },
  jade: { strut: '#286454', deck: '#3fa182', hi: '#82e6be', line: '#194236' },
  crystal: { strut: '#3c2b66', deck: '#5b4294', hi: '#88e8ff', line: '#261847' },
  steel: { strut: '#414c59', deck: '#708094', hi: '#a7b9cc', line: '#29323d' },
  coral: { strut: '#306675', deck: '#4aa3b0', hi: '#94f2f0', line: '#1f4452' },
  skydeck: { strut: '#6e5c3b', deck: '#a38d5e', hi: '#e8d49c', line: '#4a3d24' },
  space: { strut: '#2b3252', deck: '#49568a', hi: '#6ef2ff', line: '#1c2038' },
};

export function renderGameWorld(game) {
  const ctx = game.ctx;
  ctx.save();

  if (game.state === 'title') {
    renderTitleScreen(ctx, game.assets, game.time, game.highScore, game.selectedStage, game);
    renderCodexOverlay(ctx, game);
    ctx.restore();
    return;
  }

  if (game.state === 'village') {
    renderVillage(ctx, game);
    renderCodexOverlay(ctx, game);
    ctx.restore();
    return;
  }

  if (game.state === 'comic') {
    renderComicCutscene(ctx, game);
    ctx.restore();
    return;
  }

  if (game.camZoom && Math.abs(game.camZoom - 1.0) > 0.002) {
    const fx = (game.juice && game.juice.zoomFocusX !== null) ? game.juice.zoomFocusX : VIEW_WIDTH / 2;
    const fy = (game.juice && game.juice.zoomFocusY !== null) ? game.juice.zoomFocusY : VIEW_HEIGHT / 2;
    ctx.translate(fx, fy);
    ctx.scale(game.camZoom, game.camZoom);
    ctx.translate(-fx, -fy);
  }

  if (game.shake > 0.2) {
    ctx.translate((game.nextFxRandom() - 0.5) * game.shake * 1.4, (game.nextFxRandom() - 0.5) * game.shake * 1.4);
  }

  const mechCam = getMechanicCameraTransform(game);
  // W6-ART W9: include hidden-zone isolation (room far bg + hideStageMidBg)
  const iso = typeof game.getStageIsolation === 'function' ? game.getStageIsolation() : getMechanicIsolation(game);

  if (mechCam && mechCam.angle && mechCam.deckOnly) {
    // Keep sky, distant ocean horizon & open sea strictly level (0 deg)!
    _renderBackground(game, ctx, iso);
    renderStageMechanicHorizonBg(game, ctx);
    // Only tilt foreground ship deck & entities gently around the waterline pivot
    ctx.save();
    const py = mechCam.pivotY ?? GROUND_Y;
    ctx.translate(VIEW_WIDTH / 2, py);
    ctx.rotate(mechCam.angle);
    ctx.translate(-VIEW_WIDTH / 2, -py);
  } else {
    if (mechCam && mechCam.angle) {
      // Full-frame camera shake/roll (e.g. whale roll): slight overscan prevents corner black bars
      const overscan = 1 + Math.min(0.18, Math.abs(mechCam.angle) * 1.45);
      ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
      ctx.rotate(mechCam.angle);
      ctx.scale(overscan, overscan);
      ctx.translate(-VIEW_WIDTH / 2, -VIEW_HEIGHT / 2);
    }
    _renderBackground(game, ctx, iso);
    renderStageMechanicHorizonBg(game, ctx);
  }

  renderExtraModeBg(ctx, game);
  renderStageMechanicBg(game, ctx);
  renderBoss5to8FarBg(game, ctx); // W6-ART A21: deepsea boss whale behind platforms
  const _hasWater = typeof game.waterLevelY === 'number' && game.waterLevelY < GROUND_Y + 12 && !(game.stage && game.stage.swimMode);
  const _waterPalName = getWaterPaletteName(game);
  if (_hasWater) renderWaterBackVfx(ctx, game.waterLevelY, game.time || 0, _waterPalName);
  if (!iso.hideStageGround) _renderLivingWorldProps(game, ctx, 'bg');
  _renderPlatforms(game, ctx, iso);
  if (!iso.hideStageAnchors) renderAnchors(ctx, game);
  if (!iso.hideStageHazards) _renderStageHazards(game, ctx);
  if (!iso.hideStageProps) renderEnvNarrativeBg(ctx, game);
  if (!iso.hideStageHazards) _renderTerrainFeatures(game, ctx);
  if (!iso.hideStageProps) _renderWatchtowers(game, ctx);
  if (!iso.hideStageProps) _renderProps(game, ctx);
  if (!iso.hideStageProps) renderRouteWorld(game, ctx);
  renderHiddenZoneWorld(game, ctx);
  renderSetPieces(game, ctx);
  if (!iso.hideStagePows) _renderPows(game, ctx);
  _renderPickups(game, ctx);
  renderStageCollectible(ctx, game);
  _renderToadSlug(game, ctx, iso);
  _renderBoss(game, ctx);
  _renderDroppedProps(game, ctx);
  _renderSkitProps(game, ctx);
  _renderEnemies(game, ctx, iso);
  renderGoatOverlays(ctx, game);
  _renderKoGoats(game, ctx);
  renderTongue(ctx, game);
  _renderPlayer(game, ctx, iso);
  _renderPlayerProjectiles(game, ctx);
  game.particles.render(ctx, game.camX, game.assets.images);
  if (_hasWater) renderWaterFrontVfx(ctx, game, game.waterLevelY, game.time || 0, _waterPalName);
  _renderEnvOverlay(game, ctx, iso);
  _renderEnemyProjectiles(game, ctx);
  _renderBossHazards(game, ctx);
  _renderAimReticle(game, ctx);
  renderStageMechanicFg(game, ctx);
  if (!iso.hideStageGround) _renderLivingWorldProps(game, ctx, 'fg');

  if (mechCam && mechCam.angle && mechCam.deckOnly) {
    ctx.restore();
  }

  if (game.juice && game.juice.screenFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, game.juice.screenFlash * 5)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  ctx.restore();

  renderRouteOverlay(game, ctx);
  renderHiddenZoneOverlay(game, ctx);
  renderHud(ctx, game);
  renderExtraModeHud(ctx, game);
  renderStageMechanicHud(game, ctx);

  if (canOfferGrassToEmperor(game)) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 42, 22, 0.85)';
    ctx.strokeStyle = '#b8ff6b';
    ctx.lineWidth = 2;
    ctx.fillRect(VIEW_WIDTH / 2 - 190, 92, 380, 28);
    ctx.strokeRect(VIEW_WIDTH / 2 - 190, 92, 380, 28);
    ctx.fillStyle = '#b8ff6b';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isTouchFont() ? '银河大帝饿坏了！点【献草】请它吃草触发隐藏和平结局！' : '银河大帝饿坏了！按 [G] 请它吃草触发隐藏和平结局！', VIEW_WIDTH / 2, 111);
    ctx.restore();
  }

  if (game.state === 'paused' || game.state === 'victory' || game.state === 'gameover' || game.state === 'arcade_continue' || game.state === 'arcade_over' || game.state === 'arcade_final' || game.state === 'arcade_initials' || game.state === 'arcade_board') {
    renderOverlayScreen(ctx, game.state, game);
  }
}

function _renderBackground(game, ctx, iso = {}) {
  const sky = game.assets.images[(iso.routeTheme && iso.routeTheme.bg) || game.stage.farBgKey];
  const mid = iso.hideStageMidBg ? null : game.assets.images[game.stage.midBgKey];

  if (sky) {
    const tileW = VIEW_WIDTH;
    const scroll = game.camX * 0.18;
    const startTile = Math.floor(scroll / tileW);
    for (let t = startTile; t <= startTile + 2; t++) {
      const dx = Math.floor(t * tileW - scroll);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      if (Math.abs(t) % 2 === 1) {
        ctx.translate(dx + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sky, 0, 0, tileW, VIEW_HEIGHT);
      } else {
        ctx.drawImage(sky, dx, 0, tileW, VIEW_HEIGHT);
      }
      ctx.restore();
    }
  }

  if (mid) {
    const tileW = VIEW_WIDTH;
    const startTile = Math.floor(game.camX / tileW);
    for (let t = startTile; t <= startTile + 2; t++) {
      const dx = Math.floor(t * tileW - game.camX);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      if (Math.abs(t) % 2 === 1) {
        ctx.translate(dx + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(mid, 0, 0, tileW, VIEW_HEIGHT);
      } else {
        ctx.drawImage(mid, dx, 0, tileW, VIEW_HEIGHT);
      }
      ctx.restore();
    }
  }

  if (iso.routeTheme && iso.routeTheme.dark > 0) {
    ctx.fillStyle = `rgba(4, 6, 14, ${iso.routeTheme.dark})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (!iso.hideStageGround) {
    const grad = ctx.createLinearGradient(0, GROUND_Y - 14, 0, GROUND_Y + 8);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, GROUND_Y - 14, VIEW_WIDTH, 22);
  }
}

function _renderEnvOverlay(game, ctx, iso = {}) {
  if (game.stage.ambientTint) {
    ctx.fillStyle = game.stage.ambientTint;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  const eff = game.stage.envEffect;
  if (eff === 'none') return;
  // Suppress horizontal sky wind bars during vertical freefall so slipstream direction stays 100% consistent
  if (eff === 'sky_clouds' && iso.hideStageGround) return;

  ctx.save();
  for (const ep of game.envParticles) {
    if (eff === 'sandstorm') {
      ctx.fillStyle = 'rgba(255, 220, 145, 0.36)';
      ctx.fillRect(ep.x, ep.y, 18 + ep.r * 5, 2);
    } else if (eff === 'underwater_bubbles') {
      ctx.strokeStyle = 'rgba(170, 245, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, ep.r + 1.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (eff === 'cave_spores') {
      ctx.fillStyle = ep.phase > 3 ? 'rgba(120, 245, 255, 0.55)' : 'rgba(195, 130, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (eff === 'oasis_petals') {
      ctx.fillStyle = 'rgba(165, 255, 190, 0.45)';
      ctx.fillRect(ep.x, ep.y, 5, 3);
    } else if (eff === 'ocean_spray' || eff === 'sky_clouds') {
      ctx.fillStyle = 'rgba(235, 248, 255, 0.38)';
      ctx.fillRect(ep.x, ep.y, 22 + ep.r * 4, 2.5);
    } else if (eff === 'space_stars') {
      const tw = 0.4 + Math.sin(game.time * 5 + ep.phase) * 0.4;
      ctx.fillStyle = `rgba(215, 240, 255, ${tw})`;
      ctx.fillRect(ep.x, ep.y, ep.r * 0.9, ep.r * 0.9);
    }
  }
  ctx.restore();
}

const PLATFORM_SPRITE_MAP = {
  wood: { deck: 'platWoodDeck', strut: 'platWoodStrut', deckH: 26, strutW: 20, hover: false },
  stone: { deck: 'platStoneDeck', strut: 'platStoneStrut', deckH: 28, strutW: 22, hover: false },
  stone_float: { deck: 'platStoneDeck', strut: null, deckH: 30, strutW: 0, hover: true, noThruster: true },
  sandstone: { deck: 'platStoneDeck', strut: 'platStoneStrut', deckH: 28, strutW: 22, hover: false },
  jade: { deck: 'platStoneDeck', strut: 'platStoneStrut', deckH: 28, strutW: 22, hover: false },
  crystal: { deck: 'platCrystalDeck', strut: 'platWoodStrut', deckH: 30, strutW: 20, hover: false },
  ice: { deck: 'art3_plat_ice_deck', strut: 'art3_plat_ice_strut', deckH: 28, strutW: 22, hover: false },
  steel: { deck: 'platSteelDeck', strut: 'platSteelStrut', deckH: 30, strutW: 22, hover: false },
  coral: { deck: 'platCrystalDeck', strut: 'platStoneStrut', deckH: 28, strutW: 20, hover: false },
  skydeck: { deck: 'platSteelDeck', strut: 'platSteelStrut', deckH: 28, strutW: 20, hover: false },
  space: { deck: 'platSpaceDeck', strut: null, deckH: 38, strutW: 0, hover: true },
};

function _drawTiledVerticalStrut(ctx, img, x, topY, w, totalH) {
  if (!img || totalH <= 4) return;
  const segH = Math.max(36, Math.round((img.height / img.width) * w));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, topY, w, totalH);
  ctx.clip();
  for (let y = topY; y < topY + totalH; y += segH - 2) {
    ctx.drawImage(img, x, y, w, segH);
  }
  ctx.restore();
}

function _drawTiledHorizontalDeck(ctx, img, x, y, totalW, h) {
  if (!img || totalW <= 4) return;
  const natW = Math.round((img.width / img.height) * h);
  if (totalW <= natW * 1.45) {
    ctx.drawImage(img, x, y, totalW, h);
    return;
  }
  const tiles = Math.max(2, Math.round(totalW / natW));
  const tileW = totalW / tiles;
  for (let i = 0; i < tiles; i++) {
    ctx.drawImage(img, x + i * tileW - 1, y, tileW + 2, h);
  }
}

function _renderPlatforms(game, ctx, iso = {}) {
  const list = Array.isArray(iso.customPlatforms)
    ? iso.customPlatforms
    : (iso.hideStagePlatforms ? [] : game.platforms);
  const imgs = game.assets?.images || {};
  for (const plat of list) {
    if (plat.noDraw) continue;
    const sx = Math.floor(plat.x - game.camX);
    if (sx + plat.w < -48 || sx > VIEW_WIDTH + 48) continue;
    const pal = PLATFORM_PALETTES[plat.style] || PLATFORM_PALETTES.wood;

    ctx.save();
    if (plat.style === 'bone') {
      // Organic floating rib/bone platform (e.g. inside sandworm belly) — uses sprite with ribcage hanging below top deck
      const boneImg = imgs.propBonePlatform;
      if (boneImg) {
        const bw = plat.w + 16;
        const bh = Math.min(82, Math.round(bw * 0.42));
        ctx.drawImage(boneImg, sx - 8, plat.y - 6, bw, bh);
      } else {
        ctx.fillStyle = '#e8dec6';
        ctx.strokeStyle = '#4a261e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(sx, plat.y, plat.w, 16, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff9eb';
        ctx.fillRect(sx + 8, plat.y + 3, plat.w - 16, 4);
      }
      ctx.restore();
      continue;
    }

    const spec = PLATFORM_SPRITE_MAP[plat.style] || PLATFORM_SPRITE_MAP.wood;
    const deckImg = imgs[spec.deck];
    const strutImg = spec.strut ? imgs[spec.strut] : null;
    const strutH = Math.max(0, GROUND_Y - plat.y);

    if (deckImg) {
      // 1) Sturdy tiled pixel support pillars underneath (omitted on sci-fi hover platforms!)
      if (!spec.hover && strutImg && strutH > 12) {
        const sw = spec.strutW || 20;
        const inset = Math.min(20, Math.max(8, Math.round(plat.w * 0.08)));
        const topY = plat.y + Math.round(spec.deckH * 0.55);
        const colH = Math.max(0, GROUND_Y - topY + 2);
        _drawTiledVerticalStrut(ctx, strutImg, sx + inset, topY, sw, colH);
        _drawTiledVerticalStrut(ctx, strutImg, sx + plat.w - inset - sw, topY, sw, colH);
        // Add center pillar for very wide platforms (> 260px)
        if (plat.w > 260) {
          _drawTiledVerticalStrut(ctx, strutImg, sx + Math.round(plat.w / 2 - sw / 2), topY, sw, colH);
        }
      }

      // 2) Glowing plasma hover thrusters for sci-fi space platforms
      if (spec.hover && !spec.noThruster) {
        renderHoverThrusterVfx(ctx, sx, plat.y, plat.w, spec.deckH, game.time || 0, plat.x * 0.03);
      }

      // 3) Pixel-art platform deck aligned cleanly to top collision surface (plat.y)
      _drawTiledHorizontalDeck(ctx, deckImg, sx - 4, plat.y - 3, plat.w + 8, spec.deckH);
      ctx.restore();
      continue;
    }

    // Fallback procedural deck if sprites are absent
    ctx.fillStyle = pal.strut;
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = 2;
    ctx.fillRect(sx + 12, plat.y + 12, 10, strutH - 10);
    ctx.strokeRect(sx + 12, plat.y + 12, 10, strutH - 10);
    ctx.fillRect(sx + plat.w - 22, plat.y + 12, 10, strutH - 10);
    ctx.strokeRect(sx + plat.w - 22, plat.y + 12, 10, strutH - 10);

    ctx.fillStyle = pal.deck;
    ctx.fillRect(sx, plat.y, plat.w, 16);
    ctx.fillStyle = pal.hi;
    ctx.fillRect(sx + 2, plat.y + 2, plat.w - 4, 5);
    ctx.strokeStyle = '#1a120b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx, plat.y, plat.w, 16);

    ctx.fillStyle = pal.line;
    for (let px = sx + 22; px < sx + plat.w - 16; px += 26) {
      ctx.fillRect(px, plat.y + 2, 2, 12);
    }
    ctx.restore();
  }
}

function _drawGroundShadow(ctx, sx, y, rx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(sx, y + 2, rx, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function _renderStageHazards(game, ctx) {
  for (const h of game.hazards) {
    if (h.kind === 'quicksand') {
      const sx = h.x - game.camX;
      if (sx + h.w < -40 || sx > VIEW_WIDTH + 40) continue;
      renderQuicksandVfx(ctx, sx, h.w, GROUND_Y, game.time || 0, game.assets?.images);
    } else if (h.kind === 'thorn') {
      const sx = h.x - game.camX;
      const tw = h.w || 60;
      if (sx + tw < -40 || sx > VIEW_WIDTH + 40) continue;
      const tImg = game.assets?.images?.art3_cave_thorn;
      ctx.save();
      if (tImg) {
        ctx.drawImage(tImg, sx - 4, h.y - 6, tw + 8, 56);
      } else {
        ctx.fillStyle = '#4a236b';
        ctx.strokeStyle = '#180a26';
        ctx.lineWidth = 2;
        for (let tx = sx; tx < sx + tw; tx += 15) {
          ctx.beginPath();
          ctx.moveTo(tx, h.y);
          ctx.lineTo(tx + 7.5, h.y + 38);
          ctx.lineTo(tx + 15, h.y);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();
    } else if (h.kind === 'geyser') {
      const sx = h.x - game.camX;
      if (sx + h.w < -50 || sx > VIEW_WIDTH + 50) continue;
      renderGeyserVfx(ctx, h, sx, game.time || 0, typeof game.waterLevelY === 'number' && game.waterLevelY < GROUND_Y ? game.waterLevelY : GROUND_Y, game.assets?.images);
    } else if (h.kind === 'stalactite_trap' && h.alive) {
      const sx = h.x - game.camX;
      if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
      const stImg = game.assets?.images?.propStalactite;
      ctx.save();
      if (stImg) {
        ctx.save();
        ctx.translate(sx, h.y);
        ctx.scale(1, -1);
        ctx.drawImage(stImg, -22, -44, 44, 88);
        ctx.restore();
      } else {
        ctx.fillStyle = '#5f4999';
        ctx.strokeStyle = '#18102b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx - 20, h.y - 38); ctx.lineTo(sx + 20, h.y - 38); ctx.lineTo(sx, h.y + 30);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8ef4ff';
        ctx.beginPath();
        ctx.moveTo(sx - 7, h.y - 26); ctx.lineTo(sx + 7, h.y - 26); ctx.lineTo(sx, h.y + 12);
        ctx.closePath();
        ctx.fill();
      }
      if (!h.falling) renderShootReticle(ctx, sx, h.y + 40, game.time || 0);
      ctx.restore();
    } else if (h.kind === 'mine' && h.alive) {
      const sx = h.x - game.camX;
      if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
      const my = h.y + Math.sin(h.bob) * 18;
      const mineImg = game.assets?.images?.propSeaMine;
      ctx.save();
      // Anchor chain down to seabed
      ctx.strokeStyle = '#334857';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(sx, my + 20); ctx.lineTo(sx, GROUND_Y); ctx.stroke();
      ctx.setLineDash([]);
      if (mineImg) {
        const th = 58;
        const tw = (mineImg.width / mineImg.height) * th;
        ctx.drawImage(mineImg, sx - tw / 2, my - th / 2, tw, th);
      } else {
        // Spiked naval mine sphere
        ctx.fillStyle = '#394652'; ctx.strokeStyle = '#10151c'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(sx, my, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * 18, my + Math.sin(ang) * 18);
          ctx.lineTo(sx + Math.cos(ang) * 27, my + Math.sin(ang) * 27);
          ctx.stroke();
        }
        ctx.fillStyle = Math.floor(game.time * 4) % 2 === 0 ? '#ff3b30' : '#ffaa33';
        ctx.beginPath(); ctx.arc(sx, my, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (h.kind === 'laser_gate') {
      const sx = h.x - game.camX;
      if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
      renderLaserGateVfx(ctx, h, sx, game.time || 0, game.assets?.images);
    }
  }
}

// W4-M4.3: living-world environment layer (zero state writes)
function _renderLivingWorldProps(game, ctx, layer) {
  if (game.state !== 'playing' && game.state !== 'paused' && game.state !== 'victory_seq') return;
  if (layer === 'bg') renderLivingWorldBg(ctx, game);
  else renderLivingWorldFg(ctx, game);
}

function _renderTerrainFeatures(game, ctx) {
  for (const h of game.hazards) {
    if (h.kind !== 'bounce_pad' && h.kind !== 'mud_pool') continue;
    const sx = Math.floor(h.x - game.camX);
    if (sx < -160 || sx > VIEW_WIDTH + 40) continue;
    if (h.kind === 'bounce_pad') renderBouncePad(ctx, h, sx, game.time || 0, game.assets && game.assets.images);
    else renderMudPool(ctx, h, sx, game.time || 0, game.assets && game.assets.images);
  }
}

function _renderWatchtowers(game, ctx) {
  const imgs = game.assets?.images || {};
  for (const t of game.props) {
    if (t.kind !== 'watchtower') continue;
    const sx = Math.floor(t.x - game.camX);
    if (sx < -260 || sx > VIEW_WIDTH + 260) continue;
    if (!t.state || t.state === 'standing') _drawGroundShadow(ctx, sx, t.y, 54);
    renderWatchtower(ctx, t, sx, imgs, game.time || 0);
  }
}

function _renderProps(game, ctx) {
  for (const prop of game.props) {
    if (!prop.alive || prop.kind === 'watchtower') continue;
    const sx = Math.floor(prop.x - game.camX);
    if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
    if (prop.kind !== 'keel_charge' && prop.kind !== 'engine_core') _drawGroundShadow(ctx, sx, prop.y, 26);

    if (prop.kind === 'engine_core') {
      // W6-M6 S8 / W6-ART3: glowing airship engine core in a steel cradle
      const t = game.time || 0;
      const by = prop.y;
      const ecKey = Math.floor(t * 6 + prop.x * 0.01) % 2 === 0 ? 'art3_engine_core_0' : 'art3_engine_core_1';
      const ecImg = prop.flash > 0 ? game.assets?.flash?.[ecKey] : game.assets?.images?.[ecKey];
      ctx.save();
      ctx.translate(sx, 0);
      if (ecImg) {
        ctx.drawImage(ecImg, -44, by - 96, 88, 96);
      } else {
        if (prop.flash > 0) ctx.filter = 'brightness(1.8)';
        ctx.fillStyle = '#2a323c';
        ctx.strokeStyle = '#11161c';
        ctx.lineWidth = 3;
        ctx.fillRect(-34, by - 14, 68, 14);
        ctx.strokeRect(-34, by - 14, 68, 14);
        ctx.fillRect(-26, by - 24, 52, 10);
        ctx.strokeRect(-26, by - 24, 52, 10);
        const pulse = 0.65 + 0.35 * Math.sin(t * 6 + prop.x);
        const dmgK = 1 - Math.max(0, prop.hp) / 14;
        const grad = ctx.createRadialGradient(0, by - 62, 4, 0, by - 62, 40);
        grad.addColorStop(0, `rgba(255,250,200,${0.9})`);
        grad.addColorStop(0.45, `rgba(255,${Math.round(150 - dmgK * 90)},60,${0.55 + pulse * 0.35})`);
        grad.addColorStop(1, 'rgba(255,90,30,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, by - 62, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#56606c';
        ctx.beginPath();
        ctx.arc(0, by - 62, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(255,${Math.round(210 - dmgK * 120)},90,${0.7 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(0, by - 62, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#11161c';
        ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          const a = t * 1.5 + (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, by - 62 + Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a) * 24, by - 62 + Math.sin(a) * 24);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (prop.kind === 'keel_charge') {
      // W6-M6 S7 / W6-ART3: spiked depth charge hanging from the hull on a chain
      const cy = prop.y - 20;
      const kcImg = prop.flash > 0 ? game.assets?.flash?.art3_keel_charge : game.assets?.images?.art3_keel_charge;
      ctx.save();
      ctx.strokeStyle = '#3a4654';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, cy - 18);
      ctx.stroke();
      ctx.translate(sx, cy + Math.sin((game.time || 0) * 2 + prop.x) * 2);
      if (kcImg) {
        ctx.drawImage(kcImg, -28, -28, 56, 56);
      } else {
        if (prop.flash > 0) ctx.filter = 'brightness(1.8)';
        ctx.fillStyle = '#4b5663';
        ctx.strokeStyle = '#1b222b';
        ctx.lineWidth = 3;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
          ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const blink = Math.sin((game.time || 0) * 7 + prop.x) > 0;
        ctx.fillStyle = blink ? '#ff4d3a' : '#7a2a24';
        ctx.beginPath();
        ctx.arc(0, -2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (prop.kind === 'bubble_rock') {
      const brImg = prop.flash > 0 ? game.assets?.flash?.art3_bubble_rock : game.assets?.images?.art3_bubble_rock;
      if (brImg) {
        const h = 64;
        const w = (brImg.width / brImg.height) * h;
        ctx.drawImage(brImg, sx - w / 2, prop.y - h + 4, w, h);
      } else {
        ctx.fillStyle = '#4c7a82';
        ctx.fillRect(sx - 24, prop.y - 48, 48, 48);
      }
    } else if (prop.kind === 'baby_cage') {
      const bcImg = prop.flash > 0 ? game.assets?.flash?.art3_baby_cage : game.assets?.images?.art3_baby_cage;
      if (bcImg) {
        const h = 72;
        const w = (bcImg.width / bcImg.height) * h;
        ctx.drawImage(bcImg, sx - w / 2, prop.y - h + 4, w, h);
      } else {
        ctx.fillStyle = '#6c5238';
        ctx.fillRect(sx - 24, prop.y - 56, 48, 56);
      }
    } else if (prop.kind === 'crate') {
      const img = prop.flash > 0 ? game.assets.flash.crate : game.assets.images.crate;
      if (img) {
        const h = 58;
        const w = (img.width / img.height) * h;
        ctx.drawImage(img, sx - w / 2, prop.y - h + 2, w, h);
      }
    } else if (prop.kind === 'barrel') {
      const bImg = prop.flash > 0 ? game.assets?.flash?.propBarrel : game.assets?.images?.propBarrel;
      ctx.save();
      if (bImg) {
        const h = 56;
        const w = (bImg.width / bImg.height) * h;
        // W4-M3.3: violent hiss shake while the fuse burns
        const cx = sx + (prop.igniteTimer > 0 ? Math.sin((game.time || 0) * 90) * 2.5 : 0);
        const cy = prop.y - h / 2 + 2;
        if (prop.igniteTimer > 0) ctx.filter = 'brightness(1.35) saturate(1.4)';
        if (Math.abs(prop.vx || 0) > 10) {
          ctx.translate(cx, cy);
          ctx.rotate((prop.x || 0) * 0.045);
          ctx.drawImage(bImg, -w / 2, -h / 2, w, h);
        } else {
          ctx.drawImage(bImg, cx - w / 2, prop.y - h + 2, w, h);
        }
      } else {
        const bx = sx - 18, by = prop.y - 52;
        ctx.fillStyle = prop.flash > 0 ? '#ffffff' : '#c92a22';
        ctx.strokeStyle = '#1d0b0a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, 36, 52, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(bx + 2, by + 16, 32, 18);
        ctx.fillStyle = '#1d0b0a';
        ctx.font = '900 12px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TNT', sx, by + 29);
        ctx.fillStyle = '#5c6670';
        ctx.fillRect(bx - 1, by + 5, 38, 5);
        ctx.fillRect(bx - 1, by + 40, 38, 5);
      }
      ctx.restore();
    } else if (prop.kind === 'secret_wall') {
      const w = prop.w || 42;
      const h = prop.h || 110;
      const wx = sx - w / 2;
      const wy = prop.y - h;
      const wallImg = prop.flash > 0 ? game.assets?.flash?.propSecretWall : game.assets?.images?.propSecretWall;
      ctx.save();
      if (wallImg) {
        ctx.drawImage(wallImg, wx - 6, wy - 4, w + 12, h + 6);
      } else {
        ctx.fillStyle = prop.flash > 0 ? '#ffffff' : '#6c5a4c';
        ctx.strokeStyle = '#1b1410';
        ctx.lineWidth = 2.5;
        ctx.fillRect(wx, wy, w, h);
        ctx.strokeRect(wx, wy, w, h);
        // Distinct glowing crack lines signaling destructible secret entrance
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + w * 0.25, wy + 12);
        ctx.lineTo(wx + w * 0.6, wy + h * 0.36);
        ctx.lineTo(wx + w * 0.35, wy + h * 0.62);
        ctx.lineTo(wx + w * 0.72, wy + h - 14);
        ctx.stroke();
      }
      renderSecretWallCue(ctx, wx, wy, w, h, game.time || 0, (prop.x || 0) * 0.01);
      ctx.restore();
    } else if (prop.kind === 'dirt_wall') {
      // W6-M7 S4b: full sprite above 50% hp, cracked below; bottom edge on prop.y
      const w = prop.w || 56;
      const h = prop.h || 150;
      const frac = prop.hp / (prop.maxHp || prop.hp || 1);
      const img = game.assets?.images?.[frac > 0.5 ? 'm7_prop_dirt_wall_full' : 'm7_prop_dirt_wall_cracked'];
      ctx.save();
      if (img) {
        ctx.drawImage(img, sx - w / 2 - 4, prop.y - h, w + 8, h);
        if (prop.flash > 0) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff'; ctx.fillRect(sx - w / 2, prop.y - h, w, h); }
      } else {
        ctx.fillStyle = prop.flash > 0 ? '#ffffff' : '#b58a52';
        ctx.fillRect(sx - w / 2, prop.y - h, w, h);
      }
      ctx.restore();
    } else if (prop.kind === 'cover_wall') {
      const w = prop.w || 46;
      const h = prop.h || 58;
      const wx = sx - w / 2;
      const wy = prop.y - h;
      const covImg = prop.flash > 0 ? game.assets?.flash?.propCoverWall : game.assets?.images?.propCoverWall;
      ctx.save();
      if (covImg) {
        const dw = Math.max(w + 18, (covImg.width / covImg.height) * (h + 4));
        ctx.drawImage(covImg, sx - dw / 2, prop.y - (h + 4) + 2, dw, h + 4);
      } else {
        ctx.fillStyle = prop.flash > 0 ? '#ffffff' : (prop.style === 'stone' ? '#6d7580' : '#9c8359');
        ctx.strokeStyle = '#1b1410';
        ctx.lineWidth = 2.5;
        const rows = 3;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          ctx.beginPath();
          ctx.roundRect(wx + (r % 2 === 0 ? 0 : 3), wy + r * rh, w - (r % 2 === 0 ? 0 : 6), rh - 1, 6);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

function _selectPowSprite(game, pow) {
  const imgs = game.assets?.images || {};
  if (pow.state === 'tied') {
    const wiggle = Math.floor((game.time || 0) * 3.2 + pow.x * 0.01) % 2 === 1;
    if (wiggle && imgs.powTied2) return { img: imgs.powTied2, native: true };
    return { img: imgs.powTied1 || imgs.powFrog, native: Boolean(imgs.powTied1) };
  }
  if (pow.state === 'untying') {
    if (imgs.powUntie) return { img: imgs.powUntie, native: true };
    return { img: imgs.powFrog, native: false };
  }
  if (pow.state === 'giving') {
    if (imgs.powSalute) return { img: imgs.powSalute, native: true };
    return { img: imgs.powFrog, native: false };
  }
  if (pow.state === 'fleeing') {
    const stride = Math.floor((pow.animTime || 0) * 11) % 2;
    const runImg = stride === 0 ? imgs.powRun1 : (imgs.powRun2 || imgs.powRun1);
    if (runImg) return { img: runImg, native: true };
    return { img: imgs.powFrog, native: false };
  }
  return { img: imgs.powFrog, native: false };
}

function _renderPows(game, ctx) {
  for (const pow of game.pows) {
    if (pow.state === 'gone') continue;
    const sx = Math.floor(pow.x - game.camX);
    if (sx < -90 || sx > VIEW_WIDTH + 90) continue;
    const { img, native } = _selectPowSprite(game, pow);
    if (!img) continue;

    // Ground shadow scales slightly smaller when jumping off elevated platforms
    const shadowScale = pow.onGround ? 1 : 0.72;
    _drawGroundShadow(ctx, sx, pow.y, Math.round(24 * shadowScale));

    const t = game.time || 0;
    const at = pow.animTime || 0;
    let bob = 0;
    let rot = 0;
    let scaleX = 1;
    let scaleY = 1;

    if (pow.state === 'tied') {
      bob = Math.sin(t * 5 + pow.x * 0.02) * 1.6;
      if (!native) rot = Math.sin(t * 4.5 + pow.x * 0.03) * 0.05;
    } else if (pow.state === 'untying') {
      // Energetic untie pop
      scaleX = 0.94 + Math.sin(at * 22) * 0.08;
      scaleY = 1.06 - Math.sin(at * 22) * 0.06;
      if (!native) rot = Math.sin(at * 26) * 0.14;
    } else if (pow.state === 'giving') {
      // Proud upright stance & salute bob
      bob = Math.abs(Math.sin(at * 8)) * 3;
      scaleX = pow.facing || 1;
    } else if (pow.state === 'fleeing') {
      // Real sprint stride bounce & forward lean (flips to face LEFT when fleeing left)
      const strideWave = Math.abs(Math.sin(at * 15));
      bob = pow.onGround ? strideWave * (native ? 6 : 11) : 0;
      rot = pow.onGround ? (native ? -0.05 : -0.14 + Math.sin(at * 15) * 0.08) : Math.max(-0.22, Math.min(0.22, (pow.vy || 0) * 0.0005));
      scaleX = -1;
      if (!native) {
        scaleY = 0.95 + strideWave * 0.09;
      }
    }

    const h = pow.state === 'tied' ? 64 : 68;
    const w = (img.width / img.height) * h;
    ctx.save();
    ctx.translate(sx, pow.y - bob);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(img, -w / 2, -h + 4, w, h);
    ctx.restore();

    if (pow.state === 'tied') {
      ctx.save();
      ctx.font = '900 11px Consolas, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText('HELP!', sx, pow.y - h - 4 + Math.sin(t * 7) * 3);
      ctx.fillStyle = '#fff176';
      ctx.fillText('HELP!', sx, pow.y - h - 4 + Math.sin(t * 7) * 3);
      ctx.restore();
    } else if (pow.state === 'giving') {
      ctx.save();
      ctx.font = '900 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText('敬礼! 拿好补给!', sx, pow.y - h - 6);
      ctx.fillStyle = '#b8ff6b';
      ctx.fillText('敬礼! 拿好补给!', sx, pow.y - h - 6);
      ctx.restore();
    }
  }
}

function _renderPickups(game, ctx) {
  const imgMap = {
    H: 'badgeH', S: 'badgeS', R: 'badgeR', L: 'badgeL', F: 'badgeF', C: 'badgeC', G: 'badgeG',
    MEDKIT: 'medkit', SHIELD: 'equipShield', JETPACK: 'equipJetpack', OVERDRIVE: 'equipOverdrive',
    COIN: 'coinTadpole', BOMB: 'propBombPickup', grow_bug: 'itemGrowBug',
  };
  renderFormSources(game, ctx);
  for (const pk of game.pickups) {
    const sx = Math.floor(pk.x - game.camX);
    if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
    const hover = Math.sin(pk.bob) * (pk.kind === 'COIN' ? 3.5 : 5);
    const py = pk.y - (pk.kind === 'COIN' ? 20 : 30) + hover;

    ctx.save();
    renderPickupGlowVfx(ctx, sx, py, pk.kind, game.time || 0);
    const fusionReady = Boolean(findFusionRecipe(game.player?.weapon, pk.kind));
    if (fusionReady) {
      const t = game.time || 0;
      const pulse = 0.5 + 0.5 * Math.sin(t * 8);
      const hue = (t * 180) % 360;
      ctx.save();
      ctx.strokeStyle = `hsl(${hue}, 95%, 68%)`;
      ctx.lineWidth = 2.5 + pulse * 1.5;
      ctx.beginPath();
      ctx.arc(sx, py, 23 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `hsla(${(hue + 140) % 360}, 95%, 72%, 0.7)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, py, 28 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const key = imgMap[pk.kind];
    const img = key ? game.assets.images[key] : null;
    if (img) {
      const h = pk.kind === 'COIN' ? 28 : 44;
      const w = (img.width / img.height) * h;
      ctx.drawImage(img, sx - w / 2, py - h / 2, w, h);
    } else {
      ctx.fillStyle = '#e08b1b';
      ctx.strokeStyle = '#1b1106';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(sx - 18, py - 18, 36, 36, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8c4';
      ctx.font = '900 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOMB', sx, py + 5);
    }
    if (fusionReady) {
      const touch = !!game.input?.touchMode;
      ctx.font = touch ? '900 15px "Microsoft YaHei", sans-serif' : '900 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000';
      ctx.strokeText('⚡融合!', sx, py - 28);
      ctx.fillStyle = '#fff57a';
      ctx.fillText('⚡融合!', sx, py - 28);
    }
    ctx.restore();
  }
}

function _renderToadSlug(game, ctx, iso = {}) {
  const s = game.slug;
  if (!s.active) return;
  const sx = Math.floor(s.x - game.camX);
  if (sx < -160 || sx > VIEW_WIDTH + 160) return;

  if (!iso.hideStageGround && s.y > GROUND_Y - 120) _drawGroundShadow(ctx, sx, GROUND_Y, 56);

  const fr = pickVehicleFrame(game, s);
  const key = fr.key;
  const img = s.flash > 0 ? game.assets.flash[key] : game.assets.images[key];
  if (!img) return;

  const h = fr.h;
  const w = (img.width / img.height) * h;
  const bounceY = Math.sin(game.time * 10) * (s.occupied ? 2.2 : 1.5) + s.bounce;

  const bu = s.bu;
  const burrowed = !!(bu && bu.burrowed);
  if (burrowed) {
    // W6-M7 S4: only a moving mound of sand shows while the beetle is underground
    const mimg = game.assets.images[Math.floor((game.time || 0) * 8) % 2 ? 'm7_fx_mound_1' : 'm7_fx_mound_0'];
    if (mimg) {
      ctx.save();
      ctx.translate(sx, s.y + 6);
      ctx.scale(s.facing, 1);
      { const mk = h / 100; ctx.drawImage(mimg, -56 * mk, -34 * mk, 112 * mk, 40 * mk); }
      ctx.restore();
    }
  } else {
    ctx.save();
    const vFilter = getVehiclePaintFilter(game.save);
    if (vFilter && vFilter !== 'none') ctx.filter = vFilter;
    ctx.translate(sx, s.y + bounceY * 0.5);
    ctx.scale(s.facing, 1);
    ctx.drawImage(img, -w / 2, -h + 8, w, h);
    ctx.restore();
  }

  // W6-M7 S5: dragonfly dive wind streaks above the body
  if (s.df && s.df.state === 'dive') {
    const wimg = game.assets.images[Math.floor((game.time || 0) * 16) % 2 ? 'm7_fx_dive_1' : 'm7_fx_dive_0'];
    if (wimg) {
      const ww = 64 * h / 100, wh = (wimg.height / wimg.width) * ww;
      ctx.drawImage(wimg, sx - ww / 2, s.y - h - wh + 14, ww, wh);
    }
  }

  // W6-M7 S4: beetle heat bar + sand burst (3 frames over 0.45s, used for both dive-in and emerge)
  if (bu && s.occupied) {
    if (burrowed || bu.heat < 3.99) {
      const bw = 64, bx = sx - bw / 2, by = s.y - (burrowed ? 48 : h - 6) - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 9);
      ctx.fillStyle = bu.heat < 1.5 ? '#ff8a4d' : '#e8c15a'; ctx.fillRect(bx, by, bw * Math.max(0, bu.heat / 4), 5);
    }
  }
  if (bu && bu.fx) {
    const fi = Math.min(2, Math.floor((1 - bu.fx.t / 0.45) * 3));
    const bimg = game.assets.images[`m7_fx_sandburst_${fi}`];
    if (bimg) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bu.fx.t / 0.15 + 0.3);
      ctx.drawImage(bimg, Math.floor(bu.fx.x - game.camX) - 100, bu.fx.y - 190 + 8, 200, 200);
      ctx.restore();
    }
  }

  // W6-M7 S2: grasshopper charge bar + landing quake fx (Plan A: show progress early from 0.04s)
  const hop = s.sp;
  if (hop && s.occupied) {
    if (hop.charging || (hop.holding && hop.t >= HOP_BAR_SHOW_T)) {
      const bw = 64, bx = sx - bw / 2, by = s.y - h - 14;
      const frac = hop.charging ? Math.max(0.12, hop.k) : 0.12 * Math.min(1, hop.t / HOP_TAP_T);
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 9);
      ctx.fillStyle = hop.k >= 1 ? '#ffe14d' : (hop.charging ? '#9dff6b' : '#d8ff9e');
      ctx.fillRect(bx, by, bw * frac, 5);
    }
    if (hop.quake > 0) {
      const qimg = game.assets.images[hop.quake > 0.25 ? 'm7_fx_quake_0' : 'm7_fx_quake_1'];
      if (qimg) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, hop.quake / 0.25);
        ctx.drawImage(qimg, Math.floor(hop.quakeX - game.camX) - 128, GROUND_Y - 52, 256, 64);
        ctx.restore();
      }
    }
  }

  // W6-M7 S3: strider tail-splash water fan (3 frames over 0.45s)
  const tl = s.tail;
  if (tl && tl.fxT > 0) {
    const fi = Math.min(2, Math.floor((1 - tl.fxT / 0.45) * 3));
    const fimg = game.assets.images[`m7_fx_splash_${fi}`];
    if (fimg) {
      const fw = Math.max(120, tl.fxRange * 0.9), fh = fw * 0.6;
      ctx.save();
      ctx.globalAlpha = Math.min(1, tl.fxT / 0.15 + 0.2);
      ctx.translate(Math.floor(tl.fxX - game.camX) + tl.fxDir * 20, tl.fxY + 6);
      ctx.scale(tl.fxDir, 1);
      ctx.drawImage(fimg, 0, -fh, fw, fh);
      ctx.restore();
    }
  }

  // W6-M7 S1b: supply-drop parachute
  if (game.vehicleRam?.drop?.chute) {
    const cimg = game.assets.images[Math.floor((game.time || 0) * 4) % 2 ? 'art2_parachute_1' : 'art2_parachute_0'];
    if (cimg) ctx.drawImage(cimg, sx - 60, s.y - h - 100, 120, 120);
  }

  if (!s.occupied && Math.abs(game.player.x - s.x) < 165) {
    renderBoardCue(ctx, sx, s.y - h - 6, game.time || 0, Boolean(game.input?.touchMode));
  }
}

// W6-M4 S1: protagonist animation frames. Source frames are 130x128 with the foot baseline on row 124.
// Scale: frogIdle's opaque body is 128px tall drawn at 92px; the new run frames' opaque body is 107px (rows 18..124),
// so 92/107 = 0.86 keeps the on-screen body height identical.
const PLAYER_FA_W = 130;
const PLAYER_FA_H = 128;
const PLAYER_FA_FOOT = 125;
const PLAYER_FA_SCALE = 0.86;
const PLAYER_FA_CHAR = { green: 'classic', red: 'red', bull: 'bull', tree: 'tree' };
const LAND_ANIM_MAX_VX = 80;       // 落地水平速度低于此值才播静止缓冲蹲姿，跑跳落地直接迈腿防滑冰
const MUZZLE_ALIGN_MIN_DOT = -0.15; // 未开火时枪口朝向与角色面向点积低于此值不画背面枪口附件
// P3: 主角跑跳开火动态姿态参数（只读渲染，绝不修改物理）
const RUN_SHOOT_TILT_UP = -0.14;    // 跑动仰射最大上仰倾角(rad)
const RUN_SHOOT_TILT_DIAG = 0.08;   // 跑动斜射微倾角(rad)
const AIR_RISE_VY_THRESH = -120;    // 空中上升拉伸阈值(px/s)
const AIR_FALL_VY_THRESH = 120;     // 空中下落拉伸阈值(px/s)

function _frameReady(img) {
  return Boolean(img) && (img.naturalWidth || img.width) > 0;
}

function _pickPlayerAnimFrame(game, p, ch) {
  const c = PLAYER_FA_CHAR[ch.id] || 'classic';
  const f = (anim, i) => `fa_${c}_${anim}${i}`;
  const prog = (t, total, n) => Math.min(n - 1, Math.max(0, Math.floor((1 - t / total) * n)));
  if (game.state === 'gameover' || game.state === 'arcade_continue' || game.state === 'arcade_over') return { key: f('death', Math.min(5, Math.floor((p.deathAnim || 0) / 0.12))), bob: 0 };
  if (p.hurtAnim > 0) return { key: f('hurt', p.hurtAnim > 0.18 ? 0 : 1), bob: 0 };
  if (p.throwAnim > 0) return { key: f('throw', prog(p.throwAnim, 0.24, 4)), bob: 0 };
  if (!p.onGround) {
    if (p.aimY > 0.5) return { key: f('shootdown', (p.fireAnim > 0 || p.kickVisual > 0) ? 1 : 0), bob: 0 };
    return null;
  }
  if (p.crouching) return null;
  if (p.landAnim > 0 && Math.abs(p.vx) < LAND_ANIM_MAX_VX) return { key: f('land', p.landAnim > 0.06 ? 0 : 1), bob: 0 };
  if (Math.abs(p.vx) > 10) {
    const i = Math.floor(p.runTimer) % 8;
    return { key: f('run', i), bob: -2.5 * (0.5 - 0.5 * Math.cos(i * Math.PI / 2)) };
  }
  if (p.kickVisual > 0 || p.fireAnim > 0) {
    const i = prog(p.fireAnim > 0 ? p.fireAnim : 0.01, 0.28, 3);
    return p.aimY < -0.5 ? { key: f('shootup', i), bob: 0 } : { key: f('shoot', i), bob: 0 };
  }
  return null;
}

function _renderPlayer(game, ctx, iso = {}) {
  const p = game.player;
  if (p.inSlug) return;
  if (p.invuln > 0 && Math.floor(game.time * 20) % 2 === 0) return;

  const sx = Math.floor(p.x - game.camX);
  if (!iso.hideStageGround && p.y > GROUND_Y - 140) _drawGroundShadow(ctx, sx, GROUND_Y, 24);

  // Golden Overdrive Aura!
  if (p.overdrive > 0) {
    renderOverdriveAuraVfx(ctx, sx, p.y, game.time || 0);
  }

  if (p.tongueAnim > 0) {
    ctx.save();
    const tipX = sx + p.tongueDir * 96;
    const tipY = p.y - 46;
    ctx.strokeStyle = '#5c0c2a';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + p.tongueDir * 14, p.y - 52);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = '#ff5e9c';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#ffc2dc';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (p.form && renderForm(game, ctx, sx)) {
    if (p.shield > 0) renderEnergyShieldVfx(ctx, sx, p.y - 46, 46, game.time || 0, game.assets?.images);
    return;
  }

  let key = 'frogIdle';
  const abKey = getAbilitySpriteKey(game);
  const imgs = game.assets.images;
  let hiPri = true;
  if (game.state === 'victory_seq' || game.state === 'victory') key = 'frogVictory';
  else if (abKey) key = abKey;
  else if (p.swinging && imgs.frogSwing) key = 'frogSwing';
  else if (game.tongue && game.tongue.spitAnim > 0 && imgs.frogSpit) key = 'frogSpit';
  else if (game.tongue && (game.tongue.state === 'extending' || game.tongue.state === 'pulling' || game.tongue.state === 'retracting') && imgs.frogTongue) key = 'frogTongue';
  else if (p.mouth && imgs.frogCheeks) key = 'frogCheeks';
  else hiPri = false;

  // W6-M4 S1: generated protagonist animation frames (fall back to the legacy sprites when not loaded)
  const ch = getSelectedCharacter(game);
  let faBob = 0;
  let faKey = null;
  if (!hiPri) {
    const pick = _pickPlayerAnimFrame(game, p, ch);
    if (pick && _frameReady(imgs[pick.key])) { faKey = pick.key; faBob = pick.bob; }
  }
  if (!hiPri && !faKey) {
    if (p.throwAnim > 0) key = 'frogThrow';
    else if (!p.onGround) key = 'frogJump';
    else if (p.crouching) key = 'frogCrouch';
    else if (Math.abs(p.vx) > 10) {
      const frames = ['frogRun1', 'frogRun2', 'frogRun3', 'frogRun2'];
      key = frames[Math.floor(p.runTimer) % frames.length];
    }
  }

  let img;
  let usedCharSprite = false;
  let targetH;
  let w;
  let scaleMod = 1.0;
  if (faKey) {
    key = faKey;
    img = imgs[faKey];
  } else {
    const resolvedKey = resolveCharacterSpriteKey(game, key);
    usedCharSprite = resolvedKey !== key && Boolean(imgs[resolvedKey]);
    img = imgs[resolvedKey] || imgs[key];
    scaleMod = !usedCharSprite && ch.id === 'bull' ? 1.12 : (!usedCharSprite && ch.id === 'tree' ? 0.92 : 1.0);
    targetH = (key === 'frogCrouch' ? 76 : 92) * scaleMod;
    w = img ? (img.width / img.height) * targetH : 0;
  }
  game._playerSpriteKey = faKey || (img ? key : null);
  if (!img) return;

  ctx.save();
  if (!faKey && !usedCharSprite && ch.id === 'red') ctx.filter = 'hue-rotate(-115deg) saturate(1.5)';
  else if (!faKey && !usedCharSprite && ch.id === 'bull') ctx.filter = 'hue-rotate(-45deg) saturate(0.85) brightness(0.95)';
  else if (!faKey && !usedCharSprite && ch.id === 'tree') ctx.filter = 'hue-rotate(24deg) saturate(1.35)';
  if (p.camouflaged) ctx.globalAlpha = 0.45;
  ctx.translate(sx, p.y + 4);
  // P3: 空中三态动态拉伸（只读局部乘子，不改 p.squashX/Y）
  let airSX = 1, airSY = 1, airRot = 0;
  if (game.state === 'playing' && !p.onGround && !p.swinging && !p.form && !(p.hurtAnim > 0)) {
    if (p.vy < AIR_RISE_VY_THRESH) { airSX = 0.92; airSY = 1.12; airRot = 0.06; }
    else if (p.vy > AIR_FALL_VY_THRESH) { airSX = 0.95; airSY = 1.08; airRot = -0.05; }
    else { airSX = 1.06; airSY = 0.94; airRot = 0; } // 顶点团身悬停
  }
  // W4-M1: read-only squash & stretch (anchored at feet) + weapon kick offset
  ctx.scale(p.facing * (p.squashX || 1) * airSX, (p.squashY || 1) * airSY);
  const kickPx = (p.kickVisual || 0) * 6;
  // P3: 后坐沿反瞄准方向回缩
  const kickX = kickPx * Math.max(0.35, Math.abs(p.aimX ?? 1));
  const kickY = -kickPx * (p.aimY || 0) * 0.55;
  if (kickPx > 0.2) ctx.translate(-kickX, kickY);
  // P3: 跑动仰/斜射微倾角
  let bodyRot = airRot;
  if (game.state === 'playing' && faKey && p.onGround && !(p.hurtAnim > 0) && !(p.throwAnim > 0) && Math.abs(p.vx) > 10 && (p.fireAnim > 0 || game.input.fireHeld)) {
    if (p.aimY < -0.65) bodyRot += RUN_SHOOT_TILT_UP;
    else if (p.aimY < -0.25) bodyRot -= RUN_SHOOT_TILT_DIAG;
    else if (p.aimY > 0.35) bodyRot += RUN_SHOOT_TILT_DIAG;
  }
  if (Math.abs(bodyRot) > 0.005) ctx.rotate(bodyRot);
  if (faKey) {
    // frames are 130x128 with the foot baseline at row 124 (bottom edge 125); no rotation for generated frames
    ctx.drawImage(img, -(PLAYER_FA_W * PLAYER_FA_SCALE) / 2, -PLAYER_FA_FOOT * PLAYER_FA_SCALE + faBob,
      PLAYER_FA_W * PLAYER_FA_SCALE, PLAYER_FA_H * PLAYER_FA_SCALE);
  } else {
    if (p.aimY < -0.5) ctx.rotate(-0.18);
    else if (p.aimY > 0.5) ctx.rotate(0.22);
    ctx.drawImage(img, -w / 2, -targetH, w, targetH);
  }
  ctx.restore();

  // W4-M1.3: weapon signature muzzle VFX (hide rear attachment when cursor is behind while not firing)
  const muzzleForward = (p.aimX * p.facing >= MUZZLE_ALIGN_MIN_DOT) || p.fireAnim > 0 || game.input.fireHeld;
  if (!p.swinging && game.state === 'playing' && muzzleForward) {
    const baseH = p.crouching ? 30 : 48;
    const mxs = sx + p.aimX * 42 - p.facing * kickPx;
    const mys = p.y - baseH + p.aimY * 26;
    renderWeaponAttachmentVfx(ctx, mxs, mys, p.aimX, p.aimY, p.facing, p.weapon, game.time || 0, p.kickVisual || 0, game.assets?.images);
  }

  // P3: 开火瞬间青蛙正面 1 帧极淡暖光（激光/电弧武器用青色；阈值 0.24 覆盖步枪 P 0.35 / 激光 L 0.40）
  if ((p.kickVisual || 0) > 0.24 && game.state === 'playing' && !p.swinging) {
    const coolGun = p.weapon === 'L' || p.weapon === 'LC' || p.weapon === 'C' || p.weapon === 'HC';
    const fx = sx + p.facing * 12;
    const fy = p.y - (p.crouching ? 34 : 52);
    const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 26);
    fg.addColorStop(0, coolGun ? 'rgba(110, 245, 255, 0.24)' : 'rgba(255, 224, 130, 0.24)');
    fg.addColorStop(1, coolGun ? 'rgba(110, 245, 255, 0)' : 'rgba(255, 224, 130, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderFrogAbilityOverlays(game, ctx, sx);
  renderFrogFaceOverlay(ctx, game, sx);

  // W2-M3: Bullfrog Wide Devour Stance suction arc visual
  if (p.devourStanceTimer > 0) {
    renderDevourSuctionVfx(ctx, sx + p.facing * 18, p.y - 46, p.facing, game.time || 0);
  }

  // Energy Shield Hex Bubble around Frog!
  if (p.shield > 0) {
    renderEnergyShieldVfx(ctx, sx, p.y - 46, 46, game.time || 0, game.assets?.images);
  }
}

function _renderEnemies(game, ctx, iso = {}) {
  const newSpriteMap = {
    shield: 'enemyShield', pyro: 'enemyPyro', turret: 'enemyTurret', bunker: 'enemyTurret',
    diver: 'enemyDiver', jet: 'enemyJet', astro: 'enemyAstro', ufo: 'enemyUfo', mech: 'enemyMech',
  };

  for (const e of game.enemies) {
    const sx = Math.floor(e.x - game.camX);
    if (sx < -100 || sx > VIEW_WIDTH + 100) continue;

    if (!iso.hideStageGround && !e.parachute && e.y > GROUND_Y - 120) {
      _drawGroundShadow(ctx, sx, GROUND_Y, 26);
    } else if (e.parachute && e.paraSkin && drawParaSkin(ctx, e.paraSkin, sx, e.y, game.time || 0)) {
      // skinned descent drawn by setPieces.js
    } else if (e.parachute) {
      const paraImg = game.assets?.images?.propParachute;
      ctx.save();
      if (paraImg) {
        const ph = 78;
        const pw = (paraImg.width / paraImg.height) * ph;
        ctx.drawImage(paraImg, sx - pw / 2, e.y - 144, pw, ph);
      } else {
        ctx.strokeStyle = '#d9d2c3';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - 12, e.y - 75); ctx.lineTo(sx - 28, e.y - 118);
        ctx.moveTo(sx + 12, e.y - 75); ctx.lineTo(sx + 28, e.y - 118);
        ctx.stroke();
        ctx.fillStyle = '#e8dec5';
        ctx.strokeStyle = '#241f18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, e.y - 116, 30, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    const animState = (e.hitAnim > 0 || e.flash > 0)
      ? 'hit'
      : (e.shootAnim > 0)
        ? 'attack'
        : (Math.abs(e.vx) > 5)
          ? 'move'
          : 'idle';
    e._lastAnimState = animState;

    let key = getGoatSpriteKey(e);
    let usedFallbackAnim = false;
    if (!key && newSpriteMap[e.type]) {
      const baseKey = newSpriteMap[e.type];
      const hasAnimSet = Boolean(game.assets.images[`${baseKey}1`]);
      if (hasAnimSet) {
        if (animState === 'hit') key = `${baseKey}4`;
        else if (animState === 'attack') key = `${baseKey}3`;
        else if (animState === 'move') key = `${baseKey}2`;
        else key = Math.floor(game.time / 0.4) % 2 === 0 ? baseKey : `${baseKey}1`;
      } else {
        key = baseKey;
        usedFallbackAnim = true;
      }
    }
    if (!key) {
      if (e.type === 'charger') key = Math.floor(e.animTimer * 1.6) % 2 === 0 ? 'goatCharge1' : 'goatCharge2';
      else if (e.type === 'bazooka') key = 'goatBazooka';
      else if (e.shootAnim > 0) key = 'goatShoot';
      else if (Math.abs(e.vx) > 5) key = Math.floor(e.animTimer) % 2 === 0 ? 'goatWalk1' : 'goatWalk2';
      else key = 'goatIdle';
    }
    // W6-ART-W3: wizard goat uses whole-sprite art (_1 while casting/winding up, else _0); falls back to recolored goat
    let wizardArt = false;
    if (e.type === 'wizard') {
      const wk = (e.windupTimer > 0 || e.aiState === 'windup' || e.shootAnim > 0) ? 'art2_wizard_goat_1' : 'art2_wizard_goat_0';
      const wi = game.assets.images[wk];
      if (wi && wi.complete && wi.naturalWidth) { key = wk; wizardArt = true; }
    }
    // W6-M4 S3: startle art for plain goats during the discovery reaction
    if (e.alertT > 0 && e._startleArt && !wizardArt && game.assets.images.m4_goat_startle) key = 'm4_goat_startle';
    if (e.skit) {
      const sk = skitGoatKey(e, game.time || 0);
      if (sk && game.assets.images[sk]) key = sk;
    }
    e._lastFrame = key;

    const img = e.flash > 0 ? game.assets.getFlash(key) : game.assets.images[key];
    if (!img) continue;

    let targetH = e.type === 'bunker' ? 114 : e.type === 'mech' ? 104 : e.type === 'ufo' ? 76 : e.type === 'turret' ? 84 : e.type === 'charger' ? 84 : 92;
    if (e.isMidBoss) targetH = Math.round(targetH * 1.38);
    const w = (img.width / img.height) * targetH;
    const bob = usedFallbackAnim && animState === 'idle'
      ? Math.sin(game.time * 5 + e.phase) * 2
      : ((e.type === 'shield' || e.type === 'pyro' || e.type === 'astro' || e.type === 'mech') && Math.abs(e.vx) > 5
        ? Math.abs(Math.sin(e.animTimer * 1.4)) * 4 : 0);

    // Elite Mid-Boss pulsing ground aura & sparks
    if (e.isMidBoss) {
      renderMidBossAuraVfx(ctx, sx, e.y, targetH, game.time || 0);
    }

    // W4-M2: hop-in entry (visual only, derived from read-only enterTimer)
    let hopY = (e.enterTimer > 0 && !e.enterDash) ? -Math.sin((1 - e.enterTimer / 0.35) * Math.PI) * 34 : 0;
    if (e.alertT > 0) hopY -= Math.sin((1 - e.alertT / (e.alertDur || 0.4)) * Math.PI) * 14; // W6-M4 S3: startle hop (visual only)
    ctx.save();
    ctx.translate(sx, e.y + 4 - bob + hopY);
    const flipX = e.facing === 1 ? -1 : 1;
    // W4-M1: cartoon hit squash (read-only hitSquash timer)
    const hs = Math.max(0, Math.min(1, (e.hitSquash || 0) / 0.14));
    const hsX = 1 - hs * 0.22;
    const hsY = 1 + hs * 0.18;
    if (usedFallbackAnim) {
      if (animState === 'move') ctx.rotate(Math.sin(game.time * 10 + e.phase) * 0.07);
      const sqX = animState === 'attack' ? 0.9 : 1.0;
      const sqY = animState === 'attack' ? 1.08 : 1.0;
      ctx.scale(flipX * sqX * hsX, sqY * hsY);
    } else {
      ctx.scale(flipX * hsX, hsY);
    }
    // W6-M8: wizard purple robe / frost goat icy tint / frozen ice-shell desaturation (code-only art)
    if (e.frozenT > 0) ctx.filter = 'saturate(0.3) brightness(1.2)';
    else if (e.type === 'wizard' && !wizardArt) ctx.filter = 'hue-rotate(250deg) saturate(1.3) brightness(1.05)';
    else if (e.cryo) ctx.filter = 'hue-rotate(160deg) saturate(1.1)';
    ctx.drawImage(img, -w / 2, -targetH, w, targetH);
    ctx.restore();
    const iceImg = game.assets && game.assets.images && game.assets.images.art2_ice_shell;
    if (e.frozenT > 0 && iceImg && iceImg.complete && iceImg.naturalWidth) {
      // W6-ART W7: ice shell sprite over the enemy bounding box
      const a = Math.min(1, e.frozenT / 0.4);
      ctx.save();
      ctx.globalAlpha = 0.85 * a;
      ctx.drawImage(iceImg, sx - w / 2 - 6, e.y - targetH - 6, w + 12, targetH + 12);
      ctx.restore();
    } else if (e.frozenT > 0) {
      const a = Math.min(1, e.frozenT / 0.4);
      ctx.save();
      ctx.globalAlpha = 0.55 * a;
      ctx.fillStyle = '#9fdcff';
      ctx.strokeStyle = '#eafaff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - w / 2 - 2, e.y - targetH - 2, w + 4, targetH + 6, 8);
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.6 * a;
      ctx.beginPath();
      ctx.moveTo(sx - w / 2 + 8, e.y - targetH + 10); ctx.lineTo(sx - w / 2 + 22, e.y - targetH + 30);
      ctx.moveTo(sx + w / 4, e.y - targetH + 6); ctx.lineTo(sx + w / 4 - 10, e.y - targetH + 24);
      ctx.stroke();
      ctx.restore();
    }

    // W6-M4 S4: floating "z z z" above a sleeping skit goat (code-drawn text)
    if (e.skit === 'sleep') {
      ctx.save();
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1b2a48';
      for (let k = 0; k < 3; k++) {
        const ph = (((game.time || 0) * 0.5 + k / 3) % 1);
        ctx.globalAlpha = Math.sin(ph * Math.PI);
        ctx.font = `bold ${14 + ph * 12}px sans-serif`;
        const zx = sx + 22 + ph * 20 + Math.sin(ph * 9) * 4;
        const zy = e.y - 52 - ph * 46;
        ctx.strokeText('z', zx, zy);
        ctx.fillStyle = '#eaf4ff';
        ctx.fillText('z', zx, zy);
      }
      ctx.restore();
    }

    // W6-M4 S3: "!" over the head (pop 0.4 -> 1.2 -> 1.0 in the first 0.1s)
    if (e.alertT > 0) {
      const t = (e.alertDur || 0.4) - e.alertT;
      const sc = t < 0.1 ? (t < 0.05 ? 0.4 + (0.8 / 0.05) * t : 1.2 - 0.2 * ((t - 0.05) / 0.05)) : 1.0;
      ctx.save();
      ctx.translate(sx, e.y - targetH - 14 + hopY);
      ctx.scale(sc, sc);
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#000';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#ffd400';
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }

    // W4-M2: windup telegraph star at the muzzle — "this goat is about to shoot!"
    if (e.windupTimer > 0 && e.windupMax > 0) {
      const prog = 1 - e.windupTimer / e.windupMax;
      const heavy = e.type === 'bazooka' || e.type === 'mech' || e.type === 'bunker';
      const airborne = e.type === 'ufo' || e.type === 'jet';
      const mx = sx + (airborne ? 0 : e.facing * (heavy ? 40 : 34));
      const my = e.y - (e.type === 'ufo' ? 14 : e.type === 'jet' ? 35 : heavy ? 54 : 46) + hopY;
      renderEnemyTelegraphVfx(ctx, mx, my, prog, heavy, game.time || 0);
    }

    // W2.0: Slime slow visual puddle & green-purple droplets
    if (e.slimeTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(150, 255, 74, 0.55)';
      ctx.strokeStyle = '#9c4dff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, e.y + 1, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Overhead HP bar for Bunkers & Mid-Bosses so player prioritizes breaking them!
    if (e.type === 'bunker' || e.isMidBoss) {
      const bw = e.isMidBoss ? 92 : 68;
      const bx = sx - bw / 2;
      const by = e.y - targetH - 16;
      ctx.save();
      ctx.fillStyle = '#1b1014';
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = e.isMidBoss ? '#ffae2b' : '#ff4738';
      ctx.fillRect(bx + 1, by + 1, Math.max(0, Math.round((bw - 2) * (e.hp / e.maxHp))), 6);
      ctx.strokeStyle = '#fff0b3';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, bw, 8);
      ctx.restore();
    }
  }
}

// W6-M4 S4: idle-skit props (campfire / chess table + stools / mirror), natural size, feet on the ground
function _renderSkitProps(game, ctx) {
  for (const p of game.skitProps || []) {
    const sx = Math.floor(p.x - game.camX);
    if (sx < -120 || sx > VIEW_WIDTH + 120) continue;
    const key = p.anim ? p.anim[Math.floor((game.time || 0) / 0.2) % p.anim.length] : p.key;
    const img = game.assets.images[key];
    if (!img || !img.naturalWidth) continue;
    ctx.drawImage(img, sx - img.width / 2, p.y - img.height + 2);
  }
}

function _renderDroppedProps(game, ctx) {
  for (const m of game.droppedProps || []) {
    const img = game.assets.images[m.key];
    if (!img || !img.naturalWidth) continue;
    const sx = Math.floor(m.x - game.camX);
    if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
    const h = 26;
    const w = (img.width / img.height) * h;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (m.life - m.age) / 0.4));
    ctx.translate(sx, m.y);
    ctx.rotate(m.rot);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

function _renderKoGoats(game, ctx) {
  for (const k of game.koGoats) {
    // P2: 躺地闪烁淡出（经典街机，仅作用于新物理山羊）
    if (k.grounded && Math.floor((k.blinkT || 0) * 20) % 2 === 1) continue;
    // P2: 金属碎片未就绪时不回退为肉身 goatKO
    if (k.style === 'metal_shard' && !game.assets.images[k.spriteKey]) continue;
    // P2: 受惊停顿帧 — 纯白剪影贴图
    const preFrozen = k.preFreeze > 0;
    const img = (preFrozen ? (game.assets.flash[k.spriteKey || 'goatKO'] || null) : null)
      || game.assets.images[k.spriteKey || 'goatKO'] || game.assets.images.goatKO;
    if (!img) continue;
    const sx = Math.floor(k.x - game.camX) + (k.kind === 'electric' ? (game.nextFxRandom() - 0.5) * 8 : 0) + (k.jx || 0);
    const h = k.h || 88;
    let w = (img.width / img.height) * h;
    let alpha = Math.min(1, k.life * 2);
    let flip = k.preDeath ? (k.flip || 1) : 1;
    let drawH = h;
    if (k.style === 'burp') {
      // W6-M4 S2b: bigger, opaque for the first 0.6s, then grow + fade
      const maxLife = k.maxLife || 1;
      const s = k.age < 0.6 ? 1 : 1 + Math.min(1, (k.age - 0.6) / Math.max(0.01, maxLife - 0.6)) * 0.8;
      alpha = k.age < 0.6 ? 1 : 1 - Math.min(1, (k.age - 0.6) / Math.max(0.01, maxLife - 0.6));
      w *= s; drawH = h * s;
      if (Math.max(w, drawH) < 28) { const m = 28 / Math.max(w, drawH); w *= m; drawH *= m; }
      k._drawW = w; k._drawH = drawH; k._drawAlpha = alpha;
    } else if (k.style === 'shotgun') {
      flip = k.slideDir > 0 ? -1 : 1;
    } else if (k.style === 'disintegrate') {
      alpha = 1;
    } else if (k.style === 'bubbled') {
      alpha = 1;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    if (k.style === 'disintegrate') {
      // row-by-row top-down wipe via source-rect crop + scan line + rising square pixels
      const prog = k.prog || 0;
      const top = 26 - h;
      if (prog < 1) {
        const srcY = Math.floor(img.height * prog);
        const srcH = img.height - srcY;
        const dstY = top + h * prog;
        ctx.translate(sx, k.y);
        if (flip < 0) ctx.scale(-1, 1);
        if (srcH > 0) ctx.drawImage(img, 0, srcY, img.width, srcH, -w / 2, dstY, w, h * (srcH / img.height));
        if (flip < 0) ctx.scale(-1, 1);
        ctx.fillStyle = '#d8ffff';
        ctx.fillRect(-w / 2, dstY - 1, w, 2);
        ctx.fillStyle = 'rgba(120, 255, 255, 0.35)';
        ctx.fillRect(-w / 2, dstY - 4, w, 3);
        ctx.translate(-sx, -k.y);
      }
      for (const q of (k.px || [])) {
        ctx.globalAlpha = Math.max(0, 1 - q.t / 0.45);
        ctx.fillStyle = (Math.floor(q.t * 30) % 2) ? '#ffffff' : '#7ff6ff';
        ctx.fillRect(Math.floor(q.x - game.camX), Math.floor(q.y), q.s, q.s);
      }
      ctx.restore();
      continue;
    }
    ctx.translate(sx, k.y + (k.jy || 0));
    ctx.rotate(k.rot);
    if (flip < 0) ctx.scale(-1, 1);
    if (preFrozen) ctx.scale(0.86, 1.16); // P2: 受惊后仰拉伸
    if (k.preDeath) {
      ctx.drawImage(img, -w / 2, 26 - h, w, h);
    } else {
      ctx.drawImage(img, -w / 2, -drawH / 2, w, drawH);
    }
    if (k.style === 'bubbled') {
      const bi = game.assets.images[k.bubbleKey];
      if (bi) {
        const bh = 120;
        const bw = (bi.width / bi.height) * bh;
        ctx.globalAlpha = 0.55;
        ctx.drawImage(bi, -bw / 2, -bh / 2, bw, bh);
      }
    }
    ctx.restore();
  }
}

// W6-M9 S7: entrance props behind (walls) / in front of (dust, splashes, chunks) the boss; rise-from-ground intros clip below the ground line.
function _renderBoss(game, ctx) {
  if (!game.boss.active) return;
  renderBossIntroBg(game, ctx);
  const clipped = beginBossIntroClip(game, ctx);
  _renderBossBody(game, ctx);
  if (clipped) ctx.restore();
  renderBossIntroFg(game, ctx);
}

function _renderBossBody(game, ctx) {
  const b = game.boss;
  if (!b.active) return;
  const sx = Math.floor(b.x - game.camX);
  const bc = game.stage.boss;

  renderBossControllerBg(game, ctx);
  _drawGroundShadow(ctx, sx, GROUND_Y, 128);

  let key = b.dead ? bc.wreckKey : getBossPhaseSpriteKey(game);

  const useFlash = b.flash > 0 && (!b.dead || game.state === 'victory_seq') && game.assets.flash[key];
  const img = useFlash ? game.assets.flash[key] : game.assets.images[key];
  if (!img) return;

  const targetH = bc.targetH || 240;
  const w = (img.width / img.height) * targetH;
  const rumble = b.dead ? 0 : Math.sin(game.time * 24) * 1.8;

  ctx.save();
  ctx.translate(sx, b.y + 8 + rumble);
  if (b.dead && bc.wreckKey === bc.spriteKey) {
    ctx.filter = 'brightness(0.45) saturate(0.4)';
  }
  ctx.drawImage(img, -w / 2, -targetH, w, targetH);
  ctx.restore();

  // B9: Brief additive white flash + star flare on damaged Boss parts (zero permanent boxes)
  if (!b.dead && Array.isArray(b.parts)) {
    for (const p of b.parts) {
      if (p.broken || !(p.hitFlash > 0)) continue;
      const r = getPartWorldBox(game, p, 0);
      const a = getPartAnchorWorld(game, p);
      const frac = Math.min(1, p.hitFlash / 0.1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = BOSS_PART_FLASH_ALPHA * frac;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(r.x0 - game.camX, r.y0, r.x1 - r.x0, r.y1 - r.y0, 8);
      ctx.fill();
      ctx.restore();
      drawStarFlare(ctx, a.x - game.camX, a.y, 18 * frac + 6, 4, '#ffffff', '#ffe994', 0.85 * frac, (game.time || 0) * 10);
    }
  }

  renderBossControllerFg(game, ctx);
  renderFrogFaceOverlay(ctx, game, sx);
  _renderBossDebris(game, ctx);
  _renderBossFinaleOrb(game, ctx, sx);
  if (game._showBossParts) _renderBossPartsDebug(game, ctx);

  if (b.state === 'charge_windup') {
    renderBossChargeTelegraphVfx(ctx, sx, game.time || 0);
  } else if (b.state === 'laser_windup') {
    renderBossLaserTelegraphVfx(ctx, b, sx, game.camX, game.time || 0);
  } else if (b.state === 'attack_windup' || (b.state === 'bomb_run' && (b._bombWindup || 0) > 0)) {
    const wa = getBossWindupAnchor(game);
    const maxT = b.state === 'bomb_run' ? BOSS_CFG.BOMB_RUN_WINDUP_SEC : (b._windupMax || BOSS_CFG.ATTACK_WINDUP_SEC);
    const remT = b.state === 'bomb_run' ? (b._bombWindup || 0) : Math.max(0, b.stateTimer || 0);
    const prog = 1 - Math.max(0, Math.min(1, remT / Math.max(0.05, maxT)));
    ctx.save();
    ctx.translate(wa.x - game.camX, wa.y);
    ctx.scale(1.5, 1.5);
    renderEnemyTelegraphVfx(ctx, 0, 0, prog, true, game.time || 0);
    ctx.restore();
  }
}

// P1: Boss 终结第二幕——核心聚能白球（半径 95px 向心收缩到 22px + 6 条汇聚光线）
function _renderBossFinaleOrb(game, ctx, sx) {
  const b = game.boss;
  if (game.state !== 'victory_seq' || !(b._finaleImplode > 0)) return;
  const t = Math.min(1, b._finaleImplode);
  const e = t * t; // ease-in：越到后面收缩越快
  const r = 95 - (95 - 22) * e;
  const cy = b.y - 95;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(sx, cy, 0, sx, cy, r);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.55, 'rgba(255,238,150,0.7)');
  g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  // 向内汇聚的光线
  ctx.strokeStyle = '#fff6c4';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5 + 0.4 * t;
  const spin = (game.time || 0) * 3;
  for (let i = 0; i < 6; i++) {
    const a = spin + (i * Math.PI * 2) / 6;
    const r0 = r + 70 * (1 - t) + 18;
    const r1 = r * 0.7;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(sx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

// W6-M9 S3: shards of destroyed parts. m9_debris_* art when loaded, otherwise the existing FX debris sprites.
function _renderBossDebris(game, ctx) {
  const ds = game.boss.debris;
  if (!Array.isArray(ds) || !ds.length || (game.boss.dead && game.state !== 'victory_seq')) return;
  const imgs = game.assets.images;
  for (const d of ds) {
    const own = imgs[d.key];
    const im = own || imgs[d.fallback];
    if (!im) continue;
    const h = own ? d.h : d.h * 0.55;
    const w = (im.width / im.height) * h;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, d.life / 0.6));
    ctx.translate(d.x - game.camX, d.y);
    ctx.rotate(d.rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

// ?debug=1 only (dbg.showBossParts): part boxes, hit-pad boxes and anchors. Debug overlay, not game art.
function _renderBossPartsDebug(game, ctx) {
  const ps = game.boss.parts;
  if (!Array.isArray(ps)) return;
  ctx.save();
  ctx.font = '12px monospace';
  ctx.lineWidth = 1.5;
  for (const p of ps) {
    const r = getPartWorldBox(game, p, 0);
    const rp = getPartWorldBox(game, p, BOSS_PART_CFG.HIT_PAD);
    const col = p.broken ? '#ff4040' : '#40ff70';
    ctx.strokeStyle = col;
    ctx.setLineDash(p.broken ? [4, 4] : []);
    ctx.strokeRect(r.x0 - game.camX, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    ctx.globalAlpha = 0.4;
    ctx.strokeRect(rp.x0 - game.camX, rp.y0, rp.x1 - rp.x0, rp.y1 - rp.y0);
    ctx.globalAlpha = 1;
    const a = getPartAnchorWorld(game, p);
    const ax = a.x - game.camX;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ax - 6, a.y); ctx.lineTo(ax + 6, a.y);
    ctx.moveTo(ax, a.y - 6); ctx.lineTo(ax, a.y + 6);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(`${p.id} ${p.hp}/${p.maxHp}`, r.x0 - game.camX + 2, r.y0 - 3);
  }
  ctx.restore();
}

function _renderBossHazards(game, ctx) {
  for (const hz of game.bossHazards) {
    const sx = hz.x - game.camX;
    if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
    renderDropHazardTelegraphVfx(ctx, hz, sx, game.time || 0);
  }
}

function _renderAimReticle(game, ctx) {
  if (game.state !== 'playing') return;
  // Crisp subtle auto-aim lock diamond on target enemy/boss
  if (game.aimLockTarget && !game.input.usingMouseAim) {
    const sx = game.aimLockTarget.x - game.camX;
    const sy = game.aimLockTarget.y;
    // W4-M3.1: snap-in shrink when a new target locks
    const lockIn = Math.max(0, (game.aimLockAnim || 0) / 0.12);
    const pulse = (13 + Math.sin(game.time * 16) * 2.5) * (1 + lockIn * 0.9);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = 'rgba(138, 255, 118, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -pulse); ctx.lineTo(pulse, 0); ctx.lineTo(0, pulse); ctx.lineTo(-pulse, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  } else if (game.input.usingMouseAim && game.input.mouseX >= 0) {
    // Clean mouse aim reticle
    const mx = game.input.mouseX;
    const my = game.input.mouseY;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 240, 112, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.moveTo(mx - 15, my); ctx.lineTo(mx - 6, my);
    ctx.moveTo(mx + 6, my); ctx.lineTo(mx + 15, my);
    ctx.moveTo(mx, my - 15); ctx.lineTo(mx, my - 6);
    ctx.moveTo(mx, my + 6); ctx.lineTo(mx, my + 15);
    ctx.stroke();
    ctx.restore();
  }
}

function _renderPlayerProjectiles(game, ctx) {
  renderFusionEffects(game, ctx, game.assets?.images);
  const imgs = game.assets?.images || {};
  ctx.save();
  for (const b of game.playerBullets) {
    const sx = b.x - game.camX;
    const ang = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(sx, b.y);
    ctx.rotate(ang);
    renderBulletTrail(ctx, b);
    if (b.kind === 'R' || b.kind === 'G' || b.kind === 'GR_MAIN' || b.kind === 'GR_MINI') {
      const isHive = b.kind === 'GR_MAIN' || b.kind === 'GR_MINI';
      const scale = b.kind === 'GR_MINI' ? 0.72 : (b.kind === 'GR_MAIN' ? 1.24 : 1.0);
      ctx.scale(scale, scale);
      const rImg = imgs.projRocketPlayer;
      if (rImg) {
        if (b.kind === 'G') ctx.filter = 'hue-rotate(210deg) saturate(1.35)';
        else if (isHive) ctx.filter = 'hue-rotate(-25deg) saturate(1.4) brightness(1.12)';
        const rh = 22;
        const rw = (rImg.width / rImg.height) * rh;
        ctx.drawImage(rImg, -rw * 0.56, -rh / 2, rw, rh);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = isHive ? '#ffd24d' : (b.kind === 'G' ? '#d67bff' : '#ff6b1a');
        ctx.beginPath(); ctx.arc(-11, 0, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isHive ? '#6e4c14' : (b.kind === 'G' ? '#5e2e8a' : '#3b4a3e');
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-9, -4.5, 20, 9, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isHive ? '#ff6b1a' : (b.kind === 'G' ? '#ffe04d' : '#e83b2c');
        ctx.fillRect(6, -3.5, 5, 7);
      }
    } else if (b.kind === 'F' || b.kind === 'FS') {
      ctx.fillStyle = b.kind === 'FS' ? 'rgba(255, 72, 16, 0.86)' : 'rgba(255, 96, 24, 0.78)';
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff394';
      ctx.beginPath(); ctx.arc(3, 0, b.r * 0.55, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'HC') {
      ctx.fillStyle = '#5cf2ff';
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(2, 0, 11, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'C') {
      ctx.fillStyle = '#5cf2ff';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'PLASMA' || b.kind === 'AQUA') {
      ctx.fillStyle = b.kind === 'PLASMA' ? '#5cf2ff' : '#4df2b8';
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(2, 0, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const len = b.kind === 'H' ? 22 : 15;
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath(); ctx.ellipse(0, 0, len * 0.6, b.r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath(); ctx.ellipse(2, 0, len * 0.42, b.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (b.slimeCoated) {
      ctx.fillStyle = 'rgba(157, 255, 74, 0.45)';
      ctx.strokeStyle = '#a855ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, (b.r || 6) + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const g of game.grenades) {
    const sx = g.x - game.camX;
    ctx.save();
    ctx.translate(sx, g.y);
    if (g.kind === 'goat_cannon' || g.isGoatCannon) {
      ctx.rotate(game.time * 14);
      const gbImg = imgs.projGoatBall;
      if (gbImg) {
        const gh = 40;
        const gw = (gbImg.width / gbImg.height) * gh;
        ctx.drawImage(gbImg, -gw / 2, -gh / 2, gw, gh);
      } else {
        ctx.fillStyle = '#f5f0e0';
        ctx.strokeStyle = '#1c1610'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (g.kind === 'cannon') {
      ctx.rotate(Math.atan2(g.vy || 0, g.vx || 1));
      const cImg = imgs.projCannonShell;
      if (cImg) {
        const ch = 22;
        const cw = (cImg.width / cImg.height) * ch;
        ctx.drawImage(cImg, -cw / 2, -ch / 2, cw, ch);
      } else {
        ctx.fillStyle = '#ff7b1a';
        ctx.strokeStyle = '#1a0a00'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff7ad';
        ctx.beginPath(); ctx.arc(-2, -2, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.rotate(game.time * 11);
      const grImg = imgs.projGrenade;
      if (grImg) {
        const gh = 30;
        const gw = (grImg.width / grImg.height) * gh;
        ctx.drawImage(grImg, -gw / 2, -gh / 2, gw, gh);
      } else {
        ctx.fillStyle = '#477a32';
        ctx.strokeStyle = '#111a0e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe55c';
        ctx.fillRect(-3, -12, 6, 4);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function _renderEnemyProjectiles(game, ctx) {
  const imgs = game.assets?.images || {};
  ctx.save();
  for (const b of game.enemyBullets) {
    const sx = b.x - game.camX;
    ctx.save();
    ctx.translate(sx, b.y);
    const vis = game.enemyBulletVisScale || 1;
    if (vis !== 1) ctx.scale(vis, vis);
    // 统一深色描边底：所有敌弹先垫一层，和玩家子弹拉开区分
    {
      const k = b.kind;
      let padR;
      if (k === 'rocket') padR = 12;
      else if (k === 'mortar') padR = 13;
      else if (k === 'harpoon') padR = 11;
      else if (k === 'stinger') padR = 17;
      else if (k === 'stalactite') padR = 14;
      else if (k === 'plasma' || k === 'flame') padR = (b.r || 6) * 1.25;
      else padR = (b.r || 6) * 1.25;
      ctx.fillStyle = 'rgba(22, 4, 10, 0.85)';
      ctx.beginPath(); ctx.arc(0, 0, padR + 3, 0, Math.PI * 2); ctx.fill();
    }
    const flick = Math.floor(game.time * 20) % 2;
    const coreCol = flick ? '#ffe14d' : '#ffffff';
    if (b.kind === 'rocket') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const erImg = imgs.projRocketEnemy;
      if (erImg) {
        const rh = 24;
        const rw = (erImg.width / erImg.height) * rh;
        ctx.drawImage(erImg, -rw * 0.55, -rh / 2, rw, rh);
      } else {
        ctx.fillStyle = '#ff4b2b'; ctx.strokeStyle = '#140808'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-12, -5, 22, 10, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff27a';
        ctx.beginPath(); ctx.arc(-13, 0, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.kind === 'mortar') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const mImg = imgs.projMortarBomb;
      if (mImg) {
        const mh = 26;
        const mw = (mImg.width / mImg.height) * mh;
        ctx.drawImage(mImg, -mw / 2, -mh / 2, mw, mh);
      } else {
        ctx.fillStyle = '#ff5514';
        ctx.beginPath(); ctx.arc(0, 0, (b.r || 10) * 1.15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.kind === 'harpoon') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const hImg = imgs.projHarpoon;
      if (hImg) {
        const hh = 22;
        const hw = (hImg.width / hImg.height) * hh;
        ctx.drawImage(hImg, -hw / 2, -hh / 2, hw, hh);
      } else {
        ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke();
        ctx.fillStyle = '#ffe55c';
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(6, -5); ctx.lineTo(6, 5); ctx.closePath(); ctx.fill();
      }
    } else if (b.kind === 'stinger') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const stgImg = imgs.projVenomStinger;
      if (stgImg) {
        const sh = 34;
        const sw = (stgImg.width / stgImg.height) * sh;
        ctx.drawImage(stgImg, -sw / 2, -sh / 2, sw, sh);
      } else {
        ctx.fillStyle = '#b8ff4d';
        ctx.beginPath(); ctx.arc(0, 0, (b.r || 10) * 1.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.kind === 'stalactite') {
      const stImg = imgs.propStalactite;
      if (stImg) {
        ctx.scale(1, -1);
        const sh = 46;
        const sw = (stImg.width / stImg.height) * sh;
        ctx.drawImage(stImg, -sw / 2, -sh / 2, sw, sh);
      } else {
        ctx.fillStyle = '#7058a8'; ctx.strokeStyle = '#1c1230'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(12, -16); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8ef2ff';
        ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(4, -12); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
      }
    } else if (b.kind === 'ice') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const iImg = imgs.itemIceShard;
      if (iImg) {
        const ih = 26;
        const iw = (iImg.width / iImg.height) * ih;
        ctx.drawImage(iImg, -iw / 2, -ih / 2, iw, ih);
      } else {
        ctx.fillStyle = '#bfefff'; ctx.strokeStyle = '#2a6f9e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (b.kind === 'regress') {
      // W6-M8: purple-green spiral orb - two counter-rotating ellipse pairs + trail
      const sp = (b.spin || 0) + game.time * 6;
      ctx.fillStyle = 'rgba(160,90,220,0.9)'; ctx.strokeStyle = '#16040a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, b.r * 1.2, b.r * 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b6ff8a'; ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.85, b.r * 0.4, sp * (i ? -1 : 1) + i * 1.57, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(182,255,138,0.35)';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath(); ctx.ellipse(-b.vx * 0.02 * i, -b.vy * 0.02 * i, b.r * (1 - i * 0.2), b.r * (1 - i * 0.2), 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.kind === 'plasma') {
      const col = b.color || '#4df2ff';
      ctx.fillStyle = col; ctx.strokeStyle = '#16040a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = coreCol;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.55, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = b.kind === 'flame' ? '#ff5514' : '#ff2a5a';
      ctx.strokeStyle = '#16040a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = coreCol;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
