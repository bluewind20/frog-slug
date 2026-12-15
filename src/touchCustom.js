// 触屏自定义按键布局：localStorage frogslug_touch_layout_v1 = { opacity, stickScale, buttons: { fire: {dx,dy,scale}, ... } }
// 无存档 = 完全默认（不写任何 transform / 变量以外的样式）。仅 body.is-touch 使用。
const KEY = 'frogslug_touch_layout_v1';
const DEFAULT_OPACITY = 0.6;
const NAMES = { fire: '射', jump: '跳', bomb: '手雷', combo: '跳+射', slug: '载具', tongue: '舌', ram: '冲撞', croak: '呱', grass: '献草' };

let layout = defaultLayout();
let editing = false;

function defaultLayout() { return { opacity: DEFAULT_OPACITY, stickScale: 1, buttons: {} }; }
const clone = (o) => JSON.parse(JSON.stringify(o));
const num = (v, d, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

function load() {
  const out = defaultLayout();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return out;
    const j = JSON.parse(raw);
    out.opacity = num(j.opacity, DEFAULT_OPACITY, 0.3, 1);
    out.stickScale = num(j.stickScale, 1, 0.7, 1.5);
    for (const n of Object.keys(NAMES)) {
      const b = j.buttons && j.buttons[n];
      if (b) out.buttons[n] = { dx: num(b.dx, 0, -3000, 3000), dy: num(b.dy, 0, -3000, 3000), scale: num(b.scale, 1, 0.7, 1.6) };
    }
  } catch (e) { /* ignore */ }
  return out;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) { /* ignore */ } }

export function getStickScale() { return layout.stickScale; }

const btnEl = (n) => document.querySelector('#touch-controls .tbtn.' + n);

function applyOne(n) {
  const el = btnEl(n);
  if (!el) return;
  const b = layout.buttons[n];
  el.style.transform = b ? `translate(${b.dx}px, ${b.dy}px) scale(${b.scale})` : '';
}
function applyAll() {
  const tc = document.getElementById('touch-controls');
  if (tc) tc.style.setProperty('--tbtn-opacity', String(layout.opacity));
  document.documentElement.style.setProperty('--ss', String(layout.stickScale));
  for (const n of Object.keys(NAMES)) applyOne(n);
}

const isRotated = () => document.body.classList.contains('force-landscape');

// 把键钳在视口内（仅对有存档偏移的键；不可见键 rect 为 0 则跳过）
function clampOne(n) {
  const b = layout.buttons[n], el = btnEl(n);
  if (!b || !el) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  let ax = 0, ay = 0;
  if (isRotated()) {
    if (r.top < 0) ax = -r.top; else if (r.bottom > innerHeight) ax = innerHeight - r.bottom;
    if (r.right > innerWidth) ay = r.right - innerWidth; else if (r.left < 0) ay = r.left;
  } else {
    if (r.left < 0) ax = -r.left; else if (r.right > innerWidth) ax = innerWidth - r.right;
    if (r.top < 0) ay = -r.top; else if (r.bottom > innerHeight) ay = innerHeight - r.bottom;
  }
  if (ax || ay) { b.dx = Math.round((b.dx + ax) * 10) / 10; b.dy = Math.round((b.dy + ay) * 10) / 10; applyOne(n); }
}
function clampAll() { for (const n of Object.keys(layout.buttons)) clampOne(n); }

export function initTouchCustom() {
  layout = load();
  applyAll();
  clampAll();
  window.addEventListener('resize', () => { clampAll(); persistIfStored(); });
}
function persistIfStored() { if (!editing && localStorage.getItem(KEY)) persist(); }

function nameOf(el) { const k = Object.keys(NAMES).find((n) => el.classList.contains(n)); return k || null; }

// 进入编辑模式。onExit 在保存/取消后调用（用于恢复暂停）。
export function startLayoutEdit(onExit) {
  if (editing) return;
  editing = true;
  const snapshot = clone(layout);
  document.body.classList.add('touch-editing');
  const tc = document.getElementById('touch-controls');
  let sel = null;

  const bar = document.createElement('div');
  bar.id = 'touch-edit-bar';
  bar.innerHTML =
    '<div class="te-row"><span id="te-sel">选中：无</span>' +
    '<label>大小 <input id="te-size" type="range" min="70" max="160" value="100" disabled><b id="te-size-v">100%</b></label>' +
    '<label>透明度 <input id="te-opacity" type="range" min="30" max="100" value="60"><b id="te-opacity-v">60%</b></label></div>' +
    '<div class="te-row"><div id="te-stick-box"><div id="te-stick"><i></i></div></div>' +
    '<label>摇杆 <input id="te-stick-size" type="range" min="70" max="150" value="100"><b id="te-stick-v">100%</b></label>' +
    '<button type="button" id="te-reset">恢复默认</button><button type="button" id="te-cancel">取消</button><button type="button" id="te-save">保存</button></div>';
  document.body.appendChild(bar);
  const $ = (id) => bar.querySelector('#' + id);
  ['touchstart', 'mousedown', 'pointerdown', 'click'].forEach((t) => bar.addEventListener(t, (e) => e.stopPropagation()));

  const sync = () => {
    const b = sel && (layout.buttons[sel] || { scale: 1 });
    $('te-sel').textContent = '选中：' + (sel ? NAMES[sel] : '无');
    $('te-size').disabled = !sel;
    $('te-size').value = String(Math.round((b ? b.scale : 1) * 100));
    $('te-size-v').textContent = $('te-size').value + '%';
    $('te-opacity').value = String(Math.round(layout.opacity * 100));
    $('te-opacity-v').textContent = $('te-opacity').value + '%';
    $('te-stick-size').value = String(Math.round(layout.stickScale * 100));
    $('te-stick-v').textContent = $('te-stick-size').value + '%';
    $('te-stick').style.transform = `scale(${layout.stickScale})`;
    document.querySelectorAll('#touch-controls .tbtn').forEach((el) => el.classList.toggle('sel', !!sel && el.classList.contains(sel)));
  };
  const entry = (n) => (layout.buttons[n] || (layout.buttons[n] = { dx: 0, dy: 0, scale: 1 }));

  // 拖动 / 选中
  let drag = null;
  const onDown = (e) => {
    const el = e.target.closest && e.target.closest('.tbtn');
    const n = el && nameOf(el);
    if (!n) return;
    e.preventDefault(); e.stopPropagation();
    sel = n;
    const b = entry(n);
    drag = { id: e.pointerId, n, sx: e.clientX, sy: e.clientY, dx: b.dx, dy: b.dy };
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    sync();
  };
  const onMove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const b = entry(drag.n);
    const dcx = e.clientX - drag.sx;
    const dcy = e.clientY - drag.sy;
    b.dx = drag.dx + (isRotated() ? dcy : dcx);
    b.dy = drag.dy + (isRotated() ? -dcx : dcy);
    applyOne(drag.n);
    clampOne(drag.n);
  };
  const onUp = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
  tc.addEventListener('pointerdown', onDown);
  tc.addEventListener('pointermove', onMove);
  tc.addEventListener('pointerup', onUp);
  tc.addEventListener('pointercancel', onUp);

  $('te-size').addEventListener('input', () => {
    if (!sel) return;
    entry(sel).scale = Number($('te-size').value) / 100;
    applyOne(sel); clampOne(sel); sync();
  });
  $('te-opacity').addEventListener('input', () => { layout.opacity = Number($('te-opacity').value) / 100; applyAll(); sync(); });
  $('te-stick-size').addEventListener('input', () => { layout.stickScale = Number($('te-stick-size').value) / 100; applyAll(); sync(); });

  const finish = () => {
    editing = false;
    tc.removeEventListener('pointerdown', onDown);
    tc.removeEventListener('pointermove', onMove);
    tc.removeEventListener('pointerup', onUp);
    tc.removeEventListener('pointercancel', onUp);
    bar.remove();
    document.body.classList.remove('touch-editing');
    document.querySelectorAll('#touch-controls .tbtn.sel').forEach((el) => el.classList.remove('sel'));
    if (onExit) onExit();
  };
  $('te-reset').addEventListener('click', () => { layout = defaultLayout(); sel = null; applyAll(); sync(); });
  $('te-cancel').addEventListener('click', () => { layout = snapshot; applyAll(); finish(); });
  $('te-save').addEventListener('click', () => { persist(); finish(); });
  sync();
}
