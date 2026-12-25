// App core: server connection, session token, language, formatting, icons and small UI pieces.
import { applyBrand } from './brand.js';
import { postersHtml, bindPosters } from './posters.js';

/* ------------------------------------------------------------ server */
// In a browser at /app the API is on the same server. The packaged app has no server next to its
// files: it uses the address in config.js, or the school the person chose on the first start.
export const native = Boolean(window.Capacitor?.isNativePlatform?.());
export const platform = window.Capacitor?.getPlatform?.() || 'web';
const TOKEN_KEY = 'ahs-app-token';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
export let API_BASE = window.AHS_API || (native ? store.get('ahs-server') || '' : '');
export const canChangeSchool = native && !window.AHS_API;
export const needsSchool = () => native && !API_BASE;
// Accepts "school.example.com" or a full address. Only encrypted addresses, except in the test build.
export async function chooseSchool(text) {
  let s = String(text || '').trim().replace(/\/+$/, ''), url;
  if (!/^https?:\/\//i.test(s)) s = (/^(\d+\.){3}\d+/.test(s) ? 'http://' : 'https://') + s;
  try { url = new URL(s); } catch { throw new ApiError(0, 'address'); }
  if (url.protocol === 'http:' && !url.port) url.port = '5601';
  if (url.protocol !== 'https:' && location.protocol !== 'http:') throw new ApiError(0, 'not_secure');
  let d; try { d = await (await fetch(`${url.origin}/api/public/school`)).json(); } catch { throw new ApiError(0, 'not_found'); }
  if (d.app !== 'AHSCHOOLS') throw new ApiError(0, 'not_found');
  API_BASE = url.origin; store.set('ahs-server', API_BASE);
}
export function forgetSchool() { applyBrand(null, 'app'); store.set('ahs-server', null); store.set('ahs-school', null); token.set(null); for (const k of Object.keys(school)) delete school[k]; API_BASE = ''; }
// Prints or saves as PDF. Android's app window has no print of its own, so the app adds one.
export const canPrint = platform !== 'ios';
export const printPage = () => (platform === 'android' ? window.Capacitor.Plugins.Print.print({ name: document.title }) : print());
export const token = { get: () => store.get(TOKEN_KEY), set: v => store.set(TOKEN_KEY, v) };

export class ApiError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const t = token.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try { res = await fetch(API_BASE + '/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError(0, 'offline'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && t) { token.set(null); location.hash = '#/login'; }
  if (!res.ok) throw new ApiError(res.status, data.error || 'error');
  return data;
}

// Sends a photo or file (multipart) with the session token; the server stores it and returns { url }.
export async function upload(file, path = '/api/upload') {
  const fd = new FormData(); fd.append('file', file);
  const t = token.get();
  let res;
  try { res = await fetch(API_BASE + path, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd }); }
  catch { throw new ApiError(0, 'offline'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'error');
  return data;
}

// The school's own name, seal and phone come from its settings, and are remembered for the next start.
export const school = JSON.parse(store.get('ahs-school') || '{}');
applyBrand(school.brand, 'app'); // the last known colours at once, before the server answers
export async function loadSchool() {
  try { const d = await api('/public/school'); Object.assign(school, { name_en: d.school?.name_en, name_ar: d.school?.name_ar, logo: d.school?.logo, phone: d.contact?.phones?.[0] || '', brand: d.brand || null }); applyBrand(school.brand, 'app'); store.set('ahs-school', JSON.stringify(school)); } catch { /* offline: use what is remembered */ }
  document.title = tt(school.name_en, school.name_ar) || 'AHSCHOOLS';
}
export const logo = () => (school.logo ? API_BASE + school.logo : 'assets/mark.svg');

/* ------------------------------------------------------------ language */
const LANG_KEY = 'ahs-app-lang';
export const lang = () => store.get(LANG_KEY) || 'ar';
export function setLang(l) {
  store.set(LANG_KEY, l);
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
}
export const tt = (en, ar) => (lang() === 'ar' ? ar : en);
export const pick = (o, base) => (o ? (lang() === 'ar' ? o[`${base}_ar`] || o[`${base}_en`] : o[`${base}_en`] || o[`${base}_ar`]) : '');

/* ------------------------------------------------------------ formatting (Latin digits in both languages) */
const locale = () => (lang() === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB');
export const num = v => (v == null ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }));
// Wrapped in a left-to-right isolate so "80%" keeps its sign on the right inside Arabic text.
export const pct = v => (v == null ? '–' : `\u2066${num(v)}%\u2069`);
export const money = (v, cur = 'SYP') => (v == null ? '–' : `${Number(v).toLocaleString('en-US')} ${lang() === 'ar' && cur === 'SYP' ? 'ل.س' : cur}`);
export const date = (d, o = { day: 'numeric', month: 'long' }) => (d ? new Date(String(d).length <= 10 ? d + 'T12:00' : d.replace(' ', 'T')).toLocaleDateString(locale(), o) : '');
export const time = d => (d ? new Date(d.replace(' ', 'T') + (d.includes('T') || d.endsWith('Z') ? '' : 'Z')).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }) : '');
// The school's date (Damascus), whatever time zone the device is set to.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' });
export function ago(d) {
  const t = new Date(d.replace(' ', 'T') + (d.includes('Z') ? '' : 'Z')).getTime();
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return tt('now', 'الآن');
  if (m < 60) return tt(`${m} min ago`, `قبل ${m} د`);
  const h = Math.round(m / 60);
  if (h < 24) return tt(`${h} h ago`, `قبل ${h} س`);
  return date(d, { day: 'numeric', month: 'short' });
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const first = s => String(s || '').trim().split(/\s+/)[0];
export const initial = s => (String(s || '?').trim()[0] || '?').toUpperCase();

/* ------------------------------------------------------------ icons (24px stroke set, same family as the deck) */
const P = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M16 15h2"/><path d="M6 6V5a2 2 0 0 1 2-2h8"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5"/><path d="M12 16V8"/><path d="M16 16v-3"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M7 18v2"/><path d="M17 18v2"/>',
  pin: '<path d="M12 21s-7-6-7-11a7 7 0 1 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  shirt: '<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6"/><path d="M9 16h6"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M9 7h6"/>',
  check: '<path d="M5 12.5 10 17l9-10"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  megaphone: '<path d="M3 10v4h4l7 5V5L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6"/><path d="M9 12h6"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  share: '<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 15c2 .5 3.2 2 3.8 5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="3"/><path d="M11 18h2"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M12 8.5 13.2 11 15.5 12l-2.3 1-1.2 2.5-1.2-2.5L8.5 12l2.3-1z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M7 15h3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9"/><path d="M17 6l3 3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  trousers: '<path d="M7 3h10l1 18h-4.5L12 9l-1.5 12H6z"/><path d="M7 3v3h10V3"/>',
  jacket: '<path d="M9 3 4 6v15h5"/><path d="M15 3l5 3v15h-5"/><path d="M9 3l3 4 3-4"/><path d="M12 7v14"/><path d="M9 21h6"/>',
  bag: '<path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  web: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/><circle cx="6.5" cy="6.5" r=".6"/><circle cx="9" cy="6.5" r=".6"/>',
};
const FLIP = new Set(['chevron', 'back']);
export const ic = (name, cls = FLIP.has(name) ? 'flip' : '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${P[name] || ''}</svg>`;

/* ------------------------------------------------------------ UI pieces */
export function toast(title, body = '', icon = 'checkCircle') {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="ico sm">${ic(icon)}</span><div class="grow"><b>${esc(title)}</b>${body ? `<br><small class="muted">${esc(body)}</small>` : ''}</div>`;
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3200);
}

export function sheet(html, { onClose } = {}) {
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = html;
  const close = () => { scrim.remove(); el.remove(); removeEventListener('keydown', onKey); onClose?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  scrim.addEventListener('click', close);
  addEventListener('keydown', onKey);
  el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  document.body.append(scrim, el);
  el.querySelector('button, input, a')?.focus({ preventScroll: true });
  return { el, close };
}

// "Coming in phase N" sheet for services the plan schedules later (keeps every deck tile visible).
export function soonSheet(icon, title, text, phase) {
  sheet(`<div class="row" style="margin-bottom:12px"><span class="ico">${ic(icon)}</span><h2 class="grow" style="margin:0">${esc(title)}</h2></div>
    <p class="muted" style="margin-bottom:14px">${esc(text)}</p>
    <p class="pill warn" style="margin-bottom:18px">${ic('clock')}${esc(phase)}</p>
    <button class="btn ghost" data-close>${tt('OK', 'حسناً')}</button>`);
}

export const topbar = (title, { back = true, sub = '', action = '' } = {}) => `<header class="topbar">
  ${back ? `<button class="icon-btn back-btn" data-back aria-label="${tt('Back', 'رجوع')}">${ic('back')}</button>` : ''}
  <div class="grow"><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${action}</header>`;

export const avatar = (name, photo, cls = '') => `<span class="avatar ${cls}">${photo ? `<img src="${esc(API_BASE + photo)}" alt="">` : esc(initial(name))}</span>`;
export const skeleton = (n = 3, h = 64) => Array.from({ length: n }, () => `<div class="skeleton" style="height:${h}px;margin-bottom:10px"></div>`).join('');
export const emptyState = (icon, text) => `<div class="empty"><span class="ico">${ic(icon)}</span><p>${esc(text)}</p></div>`;

export const errorText = e => e?.code === 'demo'
  ? tt('This is a demo: nothing is saved.', 'هذه نسخة عرض، لا يُحفظ فيها شيء.')
  : e?.code === 'offline'
  ? tt('No connection to the school server. Check your internet and try again.', 'لا يوجد اتصال بخادم المدرسة. تحقق من الإنترنت وحاول مجدداً.')
  : e?.status === 423 ? tt('The owner has locked the system for now.', 'المالك أقفل النظام مؤقتاً.')
  : e?.code === 'subscription_ended' || e?.status === 402 ? tt('The school subscription has ended: reading only.', 'انتهى اشتراك المدرسة: القراءة فقط متاحة.')
  : e?.status === 403 ? tt('You do not have access to this.', 'لا تملك صلاحية الوصول إلى هذا.')
  : tt('Something went wrong. Please try again.', 'حدث خطأ ما. يرجى المحاولة مجدداً.');

// The strip of small screens under the greeting. The home page never waits for it or fails with it.
export async function showPosters(root) {
  const at = root.querySelector('[data-posters]'); if (!at) return;
  try { at.innerHTML = postersHtml(await api('/posters'), { tt, base: API_BASE, fmt: d => date(d, { weekday: 'long', day: 'numeric', month: 'long' }) }); bindPosters(at); } catch { /* an older server has none */ }
}

// The comma of the language on screen.
export const sep = () => (lang() === 'ar' ? '، ' : ', ');
// Large sums on a phone: 529.6 million.
export const shortMoney = v => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${tt('M', 'مليون')}` : money(v));
