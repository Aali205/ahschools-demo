// The school's own two colours, spread over the whole system. The hue stays the school's;
// lightness is nudged only when text on it would be hard to read. Used by the app and the portal.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const lum = h => rgb(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const until = (c, toward, against, min) => { let o = c; for (let t = 0.05; contrast(o, against) < min && t <= 1; t += 0.05) o = mix(c, toward, t); return o; };

export const DEFAULT = { primary: '#13203b', accent: '#e3a624' };
export const PRESETS = [
  ['Navy and gold', 'كحلي وذهبي', '#13203b', '#e3a624'], ['Green and sand', 'أخضر ورملي', '#0f3d33', '#d9b36c'], ['Burgundy and rose', 'خمري ووردي', '#4a1226', '#e79aa5'],
  ['Blue and sky', 'أزرق وسماوي', '#0f2f5c', '#58b4e5'], ['Purple and orange', 'بنفسجي وبرتقالي', '#2f1b52', '#f39a3d'], ['Charcoal and mint', 'فحمي ونعناعي', '#22292f', '#62c9a5'],
];
export function palette(b) {
  const dark = until(b.primary, '#000000', '#ffffff', 9), accent = b.accent;
  const white = contrast(accent, '#ffffff') >= 4.5, on = white ? '#ffffff' : dark, solid = white ? accent : until(accent, '#ffffff', dark, 4.5);
  const step = t => until(mix(accent, '#ffffff', t), '#ffffff', dark, 4.8);
  return { dark, d950: mix(dark, '#000000', 0.4), d800: mix(dark, '#ffffff', 0.08), d700: mix(dark, '#ffffff', 0.18), solid, on, lit: until(accent, '#ffffff', dark, 5),
    s200: step(0.66), s300: step(0.42), s400: step(0.2), s500: step(0), deep: until(accent, '#000000', '#fbf6ec', 5), wash: mix(accent, '#ffffff', 0.84), soft: mix(accent, '#ffffff', 0.68), paper: mix(accent, '#ffffff', 0.93), paper2: mix(accent, '#ffffff', 0.87), line: mix(mix(accent, '#ffffff', 0.72), '#d8d5cf', 0.35) };
}
const same = b => !b?.primary || !b?.accent || (b.primary === DEFAULT.primary && b.accent === DEFAULT.accent);
const PORTAL = p => ({ '--navy-950': p.d950, '--navy-900': p.dark, '--navy-800': p.d800, '--navy-700': p.d700, '--gold-200': p.s200, '--gold-300': p.lit, '--gold-400': mix(p.solid, '#ffffff', 0.14), '--gold-500': p.solid, '--gold-700': p.deep, '--on-gold': p.on,
  '--step-1': p.s200, '--step-2': p.s300, '--step-3': p.s400, '--step-4': p.s500 });
const PORTAL_LIGHT = p => ({ '--bg': p.paper, '--panel-2': mix(p.paper, '#ffffff', 0.5), '--fg': p.dark, '--line': p.line, '--line-2': mix(p.line, '#ffffff', 0.35), '--tint': p.wash });
const APP = p => ({ '--navy': p.dark, '--navy-2': p.d700, '--ink': p.dark, '--gold': p.solid, '--gold-deep': p.deep, '--gold-soft': p.soft, '--gold-wash': p.wash, '--gold-lit': p.lit, '--on-gold': p.on, '--paper': p.paper, '--paper-2': p.paper2, '--card': mix(p.paper, '#ffffff', 0.8), '--line': p.line,
  '--step-1': p.s200, '--step-2': p.s300, '--step-3': p.s400, '--step-4': p.s500 });
// where: 'portal' or 'app'. No colours, or the original pair, leaves the original design untouched.
export function applyBrand(b, where) {
  let el = document.getElementById('brand');
  if (same(b)) { el?.remove(); return; }
  if (!el) { el = document.createElement('style'); el.id = 'brand'; document.head.append(el); }
  const css = o => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';'), p = palette(b);
  el.textContent = where === 'app' ? `:root{${css(APP(p))}}` : `:root{${css(PORTAL(p))}}:root:not([data-theme="dark"]){${css(PORTAL_LIGHT(p))}}`;
}
