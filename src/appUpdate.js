// 设置菜单里的「更新游戏」：强制拿到最新发布版本（手机上 PWA 离线缓存经常让新版刷不出来）。
// 做法：注销 Service Worker + 删除全部 Cache Storage → 用 cache:'reload' 重新拉一遍代码文件（绕过
// GitHub Pages 的 10 分钟 HTTP 缓存）→ 带随机参数重新打开页面。存档在 localStorage，不受影响。

const CODE_EXT = /\.(js|mjs|css|html|json|webmanifest)$/;

async function refreshCodeFiles() {
  // sw.js 里列着全部预缓存文件；只重拉代码类文件（图片/音频交给新 SW 安装时用 cache:'reload' 拉）
  let urls = ['./', './index.html'];
  try {
    const txt = await (await fetch('./sw.js', { cache: 'no-store' })).text();
    urls = urls.concat((txt.match(/"\.\/[^"]+"/g) || []).map((s) => s.slice(1, -1)).filter((u) => CODE_EXT.test(u)));
  } catch (e) { /* 离线或源码模式：只刷首页 */ }
  await Promise.all([...new Set(urls)].map((u) => fetch(u, { cache: 'reload' }).catch(() => null)));
}

export async function forceUpdate(btn) {
  if (!navigator.onLine) { alert('当前没有网络，联网后再更新。'); return; }
  if (!confirm('重新下载最新版游戏？\n会清除离线缓存后重新载入，存档不受影响。')) return;
  if (btn) { btn.disabled = true; btn.textContent = '更新中…'; }
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    await refreshCodeFiles();
  } catch (e) { /* 尽力而为，照样重载 */ }
  const u = new URL(location.href);
  u.searchParams.set('v', Date.now().toString(36));
  location.replace(u.toString());
}

// 读当前离线缓存版本号（frog-slug-<12位hash>-m/-d），没有则返回 ''
export async function currentCacheVersion() {
  try {
    if (!window.caches) return '';
    const k = (await caches.keys()).find((x) => x.startsWith('frog-slug-'));
    return k ? k.replace(/^frog-slug-/, '').replace(/-[md]$/, '').slice(0, 6) : '';
  } catch (e) { return ''; }
}

// 在 panel 里加「更新游戏」按钮；检测到后台已下好新版本时提示「有新版本」
export function installUpdateButton(panel, beforeClick) {
  if (!panel) return null;
  const b = document.createElement('button');
  b.id = 'btn-update'; b.type = 'button'; b.className = 'mini-btn';
  const base = '更新游戏';
  b.textContent = base;
  currentCacheVersion().then((v) => { if (v && !b.dataset.fresh) b.textContent = `${base} · ${v}`; });
  b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (beforeClick) beforeClick();
    forceUpdate(b);
  });
  const markFresh = () => { b.dataset.fresh = '1'; b.textContent = '有新版本·点此更新'; b.classList.add('has-update'); };
  if ('serviceWorker' in navigator) {
    // 页面已被旧 SW 控制，又装好了新 SW → 新版本已在后台就绪
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      // 新版本已在后台装好：停在标题页时直接刷新（不打断战斗），否则高亮按钮提示
      const g = window.__FROG_SLUG__;
      if (g && g.state === 'title' && !document.getElementById('touch-menu')?.classList.contains('open')) location.reload();
      else markFresh();
    });
  }
  panel.appendChild(b);
  return b;
}

// 桌面端顶部栏「更新」按钮 + 后台新 SW 就绪自动刷新（避免桌面端一直停留在旧缓存）
export function installDesktopUpdate(btn) {
  if (btn) {
    btn.addEventListener('click', () => {
      forceUpdate(btn);
      btn.blur();
    });
  }
  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      const g = window.__FROG_SLUG__;
      if (g && g.state === 'title') location.reload();
      else if (btn) {
        btn.textContent = '有新版·更新';
        btn.classList.add('has-update');
      }
    });
  }
}
