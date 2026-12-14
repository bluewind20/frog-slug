// Single source of truth for "is this a touch (phone/tablet) device?".
// (hover:none)+(pointer:coarse) alone is NOT enough: several Android ROMs / in-app WebViews
// report hover:hover or pointer:fine, which left phones stuck on the desktop layout.
// Overrides: ?touch=1 forces touch, ?touch=0 forces desktop.
const q = typeof location !== 'undefined' ? location.search : '';
const mm = (s) => !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia(s).matches);
const nav = typeof navigator !== 'undefined' ? navigator : {};
const ua = nav.userAgent || '';

const forcedOn = /[?&]touch=1(&|$)/.test(q);
const forcedOff = /[?&]touch=0(&|$)/.test(q);
const hasTouch = (nav.maxTouchPoints || 0) > 0 || (typeof window !== 'undefined' && 'ontouchstart' in window) || mm('(any-pointer: coarse)');
const mobileUA = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony/i.test(ua) || !!(nav.userAgentData && nav.userAgentData.mobile);
const iPadOS = /Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1;
// Android "request desktop site" sends a Linux/X11 UA; desktop Linux with a touchscreen is rare.
const desktopModeAndroid = /Linux|X11/.test(ua) && !/CrOS/.test(ua) && (nav.maxTouchPoints || 0) > 1;

export const IS_TOUCH_DEV = !forcedOff && (
  forcedOn ||
  mm('(hover: none) and (pointer: coarse)') ||
  (hasTouch && (mobileUA || iPadOS || desktopModeAndroid))
);
