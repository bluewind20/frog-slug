// 触屏字号放大：非触屏原样返回（桌面像素级不变）；触屏时把画布字号抬到 max(n, 15)，
// HUD 关键数值用 fontPx(n, 16)。画布 CSS 缩放 k≈0.72，15px*0.72≈10.8 CSS px。
// 安装 installFontScale() 后，所有 ctx.font = '... Npx ...' 赋值在触屏下自动套用下限，
// 因此各处无需逐个改写；fontPx/font 供需要显式指定下限（如 16）的地方使用。
let touch = false;
let floorPx = 15;

function refresh() {
  touch = typeof document !== 'undefined' && !!document.body && document.body.classList.contains('is-touch');
}

export function isTouchFont() { return touch; }
export function fontPx(n, min = floorPx) { return touch ? Math.max(n, min) : n; }
export function font(n, weight = 700, family = '"Microsoft YaHei", sans-serif', min = floorPx) {
  return `${weight} ${fontPx(n, min)}px ${family}`;
}

const PX_RE = /(\d+(?:\.\d+)?)px/;
export function scaleFontString(v) {
  if (!touch || typeof v !== 'string') return v;
  return v.replace(PX_RE, (m, n) => {
    const x = parseFloat(n);
    return x >= floorPx ? m : `${floorPx}px`;
  });
}

let installed = false;
export function installFontScale() {
  if (installed || typeof CanvasRenderingContext2D === 'undefined') return;
  installed = true;
  const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', {
    configurable: true, enumerable: d.enumerable, get: d.get,
    set(v) { d.set.call(this, scaleFontString(v)); },
  });
  const sync = () => refresh();
  sync();
  if (document.body) new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
