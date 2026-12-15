// Unified streamlined keyboard, mouse-aim, and touch arcade input manager
import { getStickScale } from './touchCustom.js';
import { VIEW_WIDTH, VIEW_HEIGHT } from './constants.js';

const TOUCH_STICK_ZONE_RATIO = 0.46; // 触屏左半区浮摇杆响应宽度占比（原 0.40）

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();
    this.mouseDownLeft = false;
    this.mouseDownMiddle = false;
    this.mouseDownRight = false;
    this.mouseJustLeft = false;
    this.mouseJustMiddle = false;
    this.mouseJustRight = false;
    this.clickCanvasX = -1;
    this.clickCanvasY = -1;
    this.mouseX = -1;
    this.mouseY = -1;
    this.usingMouseAim = false;
    this._lastMouseAt = 0;
    this._lastTouchDown = 0;
    this.keyScheme = 'classic'; // 'classic' | 'simple'

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'F1', 'F2', 'F3', 'F4', 'Backspace'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.down.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.down.add(e.code);
      // Movement keys (WASD/Arrows) coexist with mouse aim; pure-keyboard fire (J/Z) while LMB isn't held reverts to keyboard aim
      if (['KeyJ', 'KeyZ'].includes(e.code) && !this.mouseDownLeft) {
        this.usingMouseAim = false;
      }
    };

    this._onKeyUp = (e) => {
      if (this.down.has(e.code)) {
        this.justReleased.add(e.code);
      }
      this.down.delete(e.code);
    };

    this._onBlur = () => {
      // Touch devices (especially iPadOS Chrome/Safari) can emit spurious window.blur while still visible;
      // keep held virtual stick/buttons intact until actual backgrounding (visibilitychange -> hidden).
      if (this.touchMode && document.visibilityState === 'visible') return;
      this.down.clear();
      if (this._touchHeld) this._touchHeld.clear();
      this.mouseDownLeft = false;
      this.mouseDownMiddle = false;
      this.mouseDownRight = false;
    };

    const isRotatedLandscape = () => document.body.classList.contains('force-landscape');
    const toCanvasCoords = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (isRotatedLandscape()) {
        return {
          x: ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_WIDTH,
          y: ((rect.right - e.clientX) / Math.max(1, rect.width)) * VIEW_HEIGHT,
        };
      }
      return {
        // logical 960x540 coordinates (canvas backing store may be hi-DPI scaled)
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_WIDTH,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_HEIGHT,
      };
    };

    const isTouchCompat = (e) =>
      (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) ||
      (this._lastTouchDown && performance.now() - this._lastTouchDown < 800);

    this._onMouseMove = (e) => {
      const pt = toCanvasCoords(e);
      if (!isTouchCompat(e) && this.inBattle && this.mouseX >= 0 && Math.hypot(pt.x - this.mouseX, pt.y - this.mouseY) >= 4) {
        this.usingMouseAim = true;
        this._lastMouseAt = performance.now();
      }
      this.mouseX = pt.x;
      this.mouseY = pt.y;
    };

    this._onMouseLeave = () => {
      if (!this.mouseDownLeft) this.usingMouseAim = false;
    };

    this._onMouseDown = (e) => {
      const pt = toCanvasCoords(e);
      this.mouseX = pt.x;
      this.mouseY = pt.y;
      if (e.button === 0) {
        if (!this.mouseDownLeft) {
          this.mouseJustLeft = true;
          this.clickCanvasX = pt.x;
          this.clickCanvasY = pt.y;
        }
        this.mouseDownLeft = true;
        // #1: compat mouse events synthesized from a touch must not switch to mouse aim
        if (!isTouchCompat(e)) {
          this.usingMouseAim = true;
          this._lastMouseAt = performance.now();
        }
      } else if (e.button === 1) {
        e.preventDefault();
        if (!this.mouseDownMiddle) this.mouseJustMiddle = true;
        this.mouseDownMiddle = true;
      } else if (e.button === 2) {
        if (!this.mouseDownRight) this.mouseJustRight = true;
        this.mouseDownRight = true;
      }
    };

    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 1) this.mouseDownMiddle = false;
      if (e.button === 2) this.mouseDownRight = false;
    };

    this._onContextMenu = (e) => e.preventDefault();
    this._onAuxClick = (e) => { if (e.button === 1) e.preventDefault(); };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mouseleave', this._onMouseLeave);
    canvas.addEventListener('mousedown', this._onMouseDown);
    canvas.addEventListener('auxclick', this._onAuxClick);
    window.addEventListener('mouseup', this._onMouseUp);
    canvas.addEventListener('contextmenu', this._onContextMenu);

    this._toCanvas = toCanvasCoords;
    this.inBattle = false; // set by Game each frame: true while state === 'playing' (tap-confirm disabled)
    this._initTouchControls();
  }

  // P3c: true when the touch layout is active (body.is-touch)
  get touchMode() { return document.body.classList.contains('is-touch'); }

  // PWA P3b: floating left stick + right-hand action buttons, all via pointer events (multi-touch by pointerId).
  _initTouchControls() {
    const TOUCH_BTN_SLIP_MARGIN_PX = 22; // 触屏按钮指尖滑出边界滞回容错环(px)
    const STICK_DEAD_ENTER = 0.30;       // 浮摇杆离开死区进入阈值
    const STICK_DEAD_EXIT = 0.20;        // 浮摇杆回落死区退出阈值（施密特滞回）
    const STICK_DIR_ENTER = 0.383;       // 浮摇杆 8 向进入阈值 (sin 22.5°)
    const STICK_DIR_EXIT = 0.26;         // 浮摇杆 8 向退出阈值（施密特滞回）
    const stickR = () => 50 * getStickScale();
    this._touchHeld = new Set();
    const btnPtrs = new Map(); // pointerId -> { code, rect }
    let stick = null;          // { id, cx, cy, dirs:Set, active:boolean }
    const base = document.createElement('div');
    base.id = 'touch-stick-base';
    const knob = document.createElement('div');
    knob.id = 'touch-stick-knob';
    base.appendChild(knob);
    document.body.appendChild(base);

    const sync = () => {
      const want = new Set();
      for (const v of btnPtrs.values()) for (const c of v.code.split(' ')) want.add(c);
      if (stick) for (const d of stick.dirs) want.add(d);
      for (const c of [...this._touchHeld]) {
        if (!want.has(c)) {
          this._touchHeld.delete(c);
          if (this.down.has(c)) this.justReleased.add(c);
          this.down.delete(c);
        }
      }
      for (const c of want) {
        if (!this._touchHeld.has(c)) {
          this._touchHeld.add(c);
          if (!this.down.has(c)) this.justPressed.add(c);
          this.down.add(c);
          if (c === 'KeyJ' || c.startsWith('Arrow')) this.usingMouseAim = false;
        }
      }
    };
    const btnAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      const b = el && el.closest ? el.closest('#touch-controls [data-key]') : null;
      return b ? { code: b.getAttribute('data-key'), rect: b.getBoundingClientRect() } : null;
    };
    const isTouchMode = () => document.body.classList.contains('is-touch');
    const isRotated = () => document.body.classList.contains('force-landscape');
    const toLocalPt = (clientX, clientY) => (isRotated()
      ? { x: clientY, y: window.innerWidth - clientX }
      : { x: clientX, y: clientY });
    const localViewportWidth = () => (isRotated() ? window.innerHeight : window.innerWidth);
    const showStick = (on) => { base.style.opacity = on ? '1' : '0'; };
    const placeStick = (x, y, kx, ky) => {
      base.style.left = x + 'px';
      base.style.top = y + 'px';
      knob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
    };
    const updateStick = (x, y) => {
      let dx = x - stick.cx, dy = y - stick.cy;
      const len = Math.hypot(dx, dy);
      stick.moved = Math.max(stick.moved, len);
      const r = stickR();
      const clamp = Math.min(len, r);
      const kx = len > 0 ? dx / len * clamp : 0, ky = len > 0 ? dy / len * clamp : 0;
      placeStick(stick.cx, stick.cy, kx, ky);
      const dirs = new Set();
      const norm = r > 0 ? len / r : 0;
      const active = stick.active ? norm >= STICK_DEAD_EXIT : norm >= STICK_DEAD_ENTER;
      stick.active = active;
      if (active && len > 0) {
        const ux = dx / len, uy = dy / len;
        const prev = stick.dirs;
        if (ux < -(prev.has('ArrowLeft') ? STICK_DIR_EXIT : STICK_DIR_ENTER)) dirs.add('ArrowLeft');
        if (ux > (prev.has('ArrowRight') ? STICK_DIR_EXIT : STICK_DIR_ENTER)) dirs.add('ArrowRight');
        if (uy < -(prev.has('ArrowUp') ? STICK_DIR_EXIT : STICK_DIR_ENTER)) dirs.add('ArrowUp');
        if (uy > (prev.has('ArrowDown') ? STICK_DIR_EXIT : STICK_DIR_ENTER)) dirs.add('ArrowDown');
      }
      stick.dirs = dirs;
    };

    const onDown = (e) => {
      if (document.body.classList.contains('touch-editing')) {
        // 按键布局编辑中：不触发任何游戏输入、不出摇杆；工具条以外的触摸吞掉兼容鼠标事件
        if (!(e.target && e.target.closest && e.target.closest('#touch-edit-bar, #touch-controls'))) e.preventDefault();
        return;
      }
      if (e.pointerType === 'touch' || e.pointerType === 'pen') this._lastTouchDown = performance.now();
      const hit = btnAt(e.clientX, e.clientY);
      if (hit) {
        e.preventDefault();
        btnPtrs.set(e.pointerId, hit);
        sync();
        return;
      }
      if (!isTouchMode() || stick || e.pointerType === 'mouse') return;
      const lp = toLocalPt(e.clientX, e.clientY);
      if (lp.x > localViewportWidth() * TOUCH_STICK_ZONE_RATIO) return;
      if (e.target && e.target.closest && e.target.closest('#touch-gear, #touch-menu, #touch-menu-backdrop')) return;
      e.preventDefault();
      stick = { id: e.pointerId, cx: lp.x, cy: lp.y, dirs: new Set(), active: false, t0: performance.now(), moved: 0 };
      showStick(true);
      updateStick(lp.x, lp.y);
      sync();
    };
    const onMove = (e) => {
      if (btnPtrs.has(e.pointerId)) {
        const hit = btnAt(e.clientX, e.clientY);
        if (hit) {
          btnPtrs.set(e.pointerId, hit);
        } else {
          const cur = btnPtrs.get(e.pointerId);
          const r = cur && cur.rect;
          const outX = r ? Math.max(r.left - e.clientX, e.clientX - r.right, 0) : Infinity;
          const outY = r ? Math.max(r.top - e.clientY, e.clientY - r.bottom, 0) : Infinity;
          if (Math.hypot(outX, outY) > TOUCH_BTN_SLIP_MARGIN_PX) btnPtrs.delete(e.pointerId);
        }
        sync();
      }
      if (stick && stick.id === e.pointerId) {
        const lp = toLocalPt(e.clientX, e.clientY);
        updateStick(lp.x, lp.y);
        sync();
      }
    };
    const onUp = (e) => {
      let changed = false;
      if (btnPtrs.delete(e.pointerId)) changed = true;
      if (stick && stick.id === e.pointerId) {
        // P3c: the stick zone swallows the compat mouse events, so a short still tap outside battle
        // is turned into a canvas click (= confirm / menu tap) here.
        if (e.type === 'pointerup' && !this.inBattle && stick.moved < 14 && performance.now() - stick.t0 < 450) {
          const pt = this._toCanvas(e);
          this.mouseJustLeft = true;
          this.clickCanvasX = pt.x;
          this.clickCanvasY = pt.y;
        }
        stick = null;
        showStick(false);
        changed = true;
      }
      if (changed) sync();
    };
    document.addEventListener('pointerdown', onDown, { capture: true, passive: false });
    document.addEventListener('pointermove', onMove, { capture: true });
    document.addEventListener('pointerup', onUp, { capture: true });
    document.addEventListener('pointercancel', onUp, { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden') return;
      btnPtrs.clear();
      if (stick) { stick = null; showStick(false); }
      this.down.clear();
      this._touchHeld.clear();
      this.mouseDownLeft = false;
      this.mouseDownMiddle = false;
      this.mouseDownRight = false;
    });
  }

  anyDown(codes) {
    for (const c of codes) if (this.down.has(c)) return true;
    return false;
  }

  anyPressed(codes) {
    for (const c of codes) if (this.justPressed.has(c)) return true;
    return false;
  }

  get left() { return this.anyDown(['KeyA', 'ArrowLeft']); }
  get right() { return this.anyDown(['KeyD', 'ArrowRight']); }
  get leftPressed() { return this.anyPressed(['KeyA', 'ArrowLeft']); }
  get rightPressed() { return this.anyPressed(['KeyD', 'ArrowRight']); }
  get up() { return this.anyDown(['KeyW', 'ArrowUp']); }
  get downKey() { return this.anyDown(['KeyS', 'ArrowDown']); }
  get downPressed() { return this.anyPressed(['KeyS', 'ArrowDown']); }

  get fireHeld() { return this.anyDown(['KeyJ', 'KeyZ']) || this.mouseDownLeft; }
  get firePressed() { return this.anyPressed(['KeyJ', 'KeyZ']) || this.mouseJustLeft; }

  // classic: only Space / K / X jump (W / Up aim upward); simple: W / Up Arrow also jump
  get jumpKeys() {
    return this.keyScheme === 'simple' ? ['KeyW', 'ArrowUp', 'Space', 'KeyK', 'KeyX'] : ['Space', 'KeyK', 'KeyX'];
  }
  get jumpHeld() { return this.anyDown(this.jumpKeys); }
  get jumpPressed() { return this.anyPressed(this.jumpKeys); }

  get bombPressed() { return this.anyPressed(['KeyL', 'KeyC', 'ShiftLeft', 'ShiftRight']) || this.mouseJustRight; }
  get tonguePressed() { return this.anyPressed(['KeyU', 'KeyQ']) || this.mouseJustMiddle; }
  get tongueHeld() { return this.anyDown(['KeyU', 'KeyQ']) || this.mouseDownMiddle; }
  get croakPressed() { return this.anyPressed(['KeyI']); }
  get slugTogglePressed() { return this.anyPressed(['KeyE']); }
  get vehicleRamPressed() { return this.anyPressed(['KeyF']); }
  get startPressed() { return this.anyPressed(['Enter', 'Space', 'KeyJ', 'KeyZ']); }
  get pausePressed() { return this.anyPressed(['KeyP', 'Escape']); }
  get restartPressed() { return this.anyPressed(['KeyR']); }
  get mutePressed() { return this.anyPressed(['KeyM']); }

  get digitPressed() {
    for (let i = 1; i <= 8; i++) {
      if (this.justPressed.has(`Digit${i}`) || this.justPressed.has(`Numpad${i}`)) return i;
    }
    return 0;
  }

  endFrame() {
    this.justPressed.clear();
    this.justReleased.clear();
    this.mouseJustLeft = false;
    this.mouseJustMiddle = false;
    this.mouseJustRight = false;
    this.clickCanvasX = -1;
    this.clickCanvasY = -1;
  }
}
