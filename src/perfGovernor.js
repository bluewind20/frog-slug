// 画质治理器：只在触屏设备上生效。采样帧间隔，连续一个窗口平均 fps < 阈值就把渲染倍率上限降一档。
// 不自动升档（避免抖动）；tryRaise() 在换关/回标题时尝试升一档。
// 仅在已处于最低档(0.75)且完整测完一个窗口仍不达标时，才写 localStorage 标记，下次加载 useMobileAssets() 改用 @m 背景。
export const PERF_TIERS = [2.0, 1.5, 1.0, 0.75];
export const LOWPERF_KEY = 'frogslug.lowperf';
const WINDOW_MS = 6000;
const FPS_THRESHOLD = 50;
const WARMUP_MS = 1500;

export function createPerfGovernor({ enabled, getNaturalScale, onChange, storage } = {}) {
  const store = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
  let idx = 0;
  let winStart = 0;
  let winFrames = 0;
  let startedAt = 0;
  let lastTs = 0;
  let initialLowPerf = false;
  try { initialLowPerf = store?.getItem(LOWPERF_KEY) === '1'; } catch (_) { /* ignore */ }
  const stats = { enabled: !!enabled, tier: PERF_TIERS[0], tierIndex: 0, avgFps: 0, drops: 0, lowPerfFlag: initialLowPerf };

  function resetWindow(ts) { winStart = ts; winFrames = 0; }
  function setIdx(i) {
    const clamped = Math.max(0, Math.min(PERF_TIERS.length - 1, i));
    idx = clamped;
    stats.tierIndex = clamped;
    stats.tier = PERF_TIERS[clamped];
    if (onChange) onChange(stats.tier);
  }
  function clearLowPerfFlag() {
    stats.lowPerfFlag = false;
    try { store?.removeItem(LOWPERF_KEY); } catch (_) { /* ignore */ }
  }

  return {
    stats,
    get cap() { return stats.enabled ? PERF_TIERS[idx] : Infinity; },
    // ts: rAF 时间戳（毫秒），未被钳制的原始值
    sample(ts) {
      if (!stats.enabled) return;
      if (!startedAt) { startedAt = ts; lastTs = ts; resetWindow(ts); return; }
      const gap = ts - lastTs;
      lastTs = ts;
      // 页面被隐藏/切后台造成的大间隔，丢弃当前窗口
      if (gap > 500) { resetWindow(ts); return; }
      if (ts - startedAt < WARMUP_MS) { resetWindow(ts); return; }
      winFrames += 1;
      const el = ts - winStart;
      if (el < WINDOW_MS) return;
      const fps = (winFrames * 1000) / el;
      stats.avgFps = Math.round(fps * 10) / 10;
      resetWindow(ts); // 降档后的下一个窗口同时充当冷却
      if (fps >= FPS_THRESHOLD) return;
      const natural = getNaturalScale ? getNaturalScale() : Infinity;
      let n = idx + 1;
      // 跳过不会产生实际效果的档位（自然倍率本来就低于该档）
      while (n < PERF_TIERS.length - 1 && PERF_TIERS[n] >= natural - 0.01) n += 1;
      if (n >= PERF_TIERS.length) {
        // 已在最低档完整跑完一个窗口仍不达标：标记低性能设备
        if (!stats.lowPerfFlag) {
          stats.lowPerfFlag = true;
          try { store?.setItem(LOWPERF_KEY, '1'); } catch (_) { /* ignore */ }
        }
        return;
      }
      stats.drops += 1;
      setIdx(n);
    },
    // 换关/回标题时调用：尝试升一档（不超过最高档）
    tryRaise() {
      if (!stats.enabled || idx === 0) return false;
      setIdx(idx - 1);
      resetWindow(lastTs);
      return true;
    },
    // 手动切换画质档位（设为最高档时同步清除低性能标记）
    setTier(targetIdx) {
      if (!stats.enabled) return;
      setIdx(targetIdx);
      if (idx === 0) clearLowPerfFlag();
      resetWindow(lastTs);
    },
    // 手动恢复原画质并清除永久 lowperf 标记
    resetQuality() {
      clearLowPerfFlag();
      stats.drops = 0;
      if (stats.enabled) setIdx(0);
      resetWindow(lastTs);
    },
  };
}
