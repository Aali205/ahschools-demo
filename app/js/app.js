// App shell: sign-in (slide 4), hash router, bottom tab bar, account screen.
import { api, token, lang, setLang, tt, esc, ic, first, topbar, avatar, toast, sheet, errorText, emptyState, school, loadSchool, logo, native, needsSchool, canChangeSchool, chooseSchool, forgetSchool, API_BASE } from './core.js';
import * as F from './family.js';
import * as T from './teacher.js';
import * as D from './documents.js';
import { transport } from './transport.js';
import * as B from './bus.js';
import * as O from './office.js';
import * as K from './kg.js';
import * as C from './chat.js';
import { pay } from './pay.js';
import * as X from './extras.js';

const root = document.getElementById('app');
let me = null; // { id, name, role }

const FAMILY = ['parent', 'student'];
// Who may use the phone app. Everyone else works in the program on the school's computers.
const mayUse = role => window.AHS_STAFF_APP || [...FAMILY, 'supervisor'].includes(role);

/* ================================================================ FIRST START: which school */
function connect(error = '', typed = '') {
  root.innerHTML = `<main class="login">
    <button class="icon-btn lang-float" data-lang aria-label="${tt('العربية', 'English')}">${lang() === 'ar' ? 'EN' : 'ع'}</button>
    <img class="seal mark" src="assets/mark.svg" alt="AHSCHOOLS">
    <h1>${tt('Which school?', 'ما هي مدرستكم؟')}</h1>
    <p class="lead">${tt('Type the school address from the letter the school gave you. You only do this once.', 'اكتبوا عنوان المدرسة الموجود في رسالة الدخول. تُطلب هذه الخطوة مرة واحدة فقط.')}</p>
    ${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}
    <form novalidate><label class="field">${ic('globe')}<input name="address" dir="ltr" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(typed)}" placeholder="school.example.com" aria-label="${tt('School address', 'عنوان المدرسة')}"></label>
    <button class="btn">${tt('Continue', 'متابعة')}</button></form></main>`;
  root.querySelector('[data-lang]').addEventListener('click', () => { setLang(lang() === 'ar' ? 'en' : 'ar'); connect('', root.querySelector('input').value); });
  root.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const v = e.target.address.value.trim(), b = e.target.querySelector('.btn'); if (!v) return e.target.address.focus();
    b.disabled = true; b.textContent = tt('Looking for the school…', 'جارٍ البحث عن المدرسة…');
    try { await chooseSchool(v); await boot(); }
    catch (err) { connect(err.code === 'address' ? tt('This address is not right.', 'هذا العنوان غير صحيح.') : err.code === 'not_secure' ? tt('This address is not secure. Ask the school for the address that starts with https.', 'هذا العنوان غير آمن. اطلبوا من المدرسة العنوان الذي يبدأ بـ https.') : tt('No school found at this address. Check the address and your internet.', 'لم نجد مدرسة على هذا العنوان. تحققوا من العنوان ومن الإنترنت.'), v); }
  });
}

/* ================================================================ LOGIN (slide 4) */
async function login(error = '') {
  let side = window.AHS_STAFF_APP ? sessionStorageGet('side') || 'family' : 'family';
  const demo = (await api('/app/demo-accounts').catch(() => [])).filter(d => mayUse(d.role));
  const draw = () => {
    root.innerHTML = `<main class="login">
      <button class="icon-btn lang-float" data-lang aria-label="${tt('العربية', 'English')}">${lang() === 'ar' ? 'EN' : 'ع'}</button>
      <img class="seal" src="${esc(logo())}" alt="${esc(tt(school.name_en, school.name_ar) || 'AHSCHOOLS')}">
      <h1>${tt('Welcome', 'مرحباً بكم')}</h1>
      <p class="lead">${tt('Sign in to follow your child\'s journey', 'سجّل الدخول لمتابعة رحلة الطالب')}</p>
      ${window.AHS_STAFF_APP ? `<div class="seg" role="group" aria-label="${tt('I am', 'أنا')}">
        <button type="button" data-side="family" aria-pressed="${side === 'family'}">${tt('Student / parent', 'طالب / ولي أمر')}</button>
        <button type="button" data-side="staff" aria-pressed="${side === 'staff'}">${tt('Staff', 'موظف')}</button>
      </div>` : ''}
      ${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}
      <form novalidate>
        <label class="field">${ic('user')}<input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" required
          placeholder="${side === 'family' ? tt('Student number, email or mobile', 'رقم الطالب أو البريد أو الجوال') : tt('Work email', 'البريد الوظيفي')}" aria-label="${side === 'family' ? tt('Student number, email or mobile', 'رقم الطالب أو البريد أو الجوال') : tt('Work email', 'البريد الوظيفي')}"></label>
        <label class="field">${ic('lock')}<input name="password" type="password" autocomplete="current-password" required placeholder="${tt('Password', 'كلمة المرور')}" aria-label="${tt('Password', 'كلمة المرور')}"></label>
        <button class="btn">${tt('Sign in', 'تسجيل الدخول')}</button>
      </form>
      <button class="link-btn" data-forgot>${tt('Forgot your password?', 'نسيت كلمة المرور؟')}</button>
      ${(API_BASE || location.origin).startsWith('https') ? `<p class="secure">${ic('lock')}${tt('Encrypted, secure connection', 'اتصال مشفّر وآمن')}</p>` : ''}
      ${canChangeSchool ? `<button class="link-btn" data-school>${tt('Another school', 'مدرسة أخرى')}</button>` : ''}
      ${demo.length ? `<div class="demo"><p>${tt('Demo accounts (for the school\'s preview only)', 'حسابات تجريبية (للمعاينة فقط)')}</p><div>${demo.map((d, i) => `<button type="button" data-demo="${i}">${esc(ROLE_NAMES[d.role] ? tt(...ROLE_NAMES[d.role]) : d.role)}</button>`).join('')}</div></div>` : ''}
    </main>`;
    const form = root.querySelector('form');
    root.querySelectorAll('[data-side]').forEach(b => b.addEventListener('click', () => { side = b.dataset.side; sessionStorageSet('side', side); draw(); }));
    root.querySelector('[data-lang]').addEventListener('click', () => { setLang(lang() === 'ar' ? 'en' : 'ar'); draw(); });
    root.querySelector('[data-school]')?.addEventListener('click', () => { forgetSchool(); connect(); });
    root.querySelector('[data-forgot]').addEventListener('click', () => sheet(`<h2>${tt('Forgot your password?', 'نسيت كلمة المرور؟')}</h2>
      <p class="muted" style="margin-bottom:16px">${tt('For your child\'s safety, passwords are reset by the school office. Call or message the office and they will send you a new one.', 'حفاظاً على أمان بيانات أبنائكم، تُعاد كلمة المرور من إدارة المدرسة. اتصلوا أو راسلوا الإدارة وسترسل لكم كلمة مرور جديدة.')}</p>
      ${school.phone ? `<a class="btn" href="tel:${esc(school.phone.replace(/\s/g, ''))}">${ic('phone')}${tt('Call the school office', 'الاتصال بإدارة المدرسة')}</a>` : ''}
      <button class="btn ghost" data-close style="margin-top:10px">${tt('Close', 'إغلاق')}</button>`));
    root.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
      const d = demo[b.dataset.demo];
      form.login.value = d.login; form.password.value = d.password;
      form.requestSubmit();
    }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const body = { login: form.login.value.trim(), password: form.password.value, kind: 'app', device: navigator.userAgent.slice(0, 120) };
      if (!body.login || !body.password) return (body.login ? form.password : form.login).focus();
      const btn = form.querySelector('.btn'); btn.disabled = true; btn.textContent = tt('Signing in…', 'جارٍ الدخول…');
      try {
        const r = await api('/auth/login', { method: 'POST', body });
        token.set(r.token);
        location.hash = '#/home';
        await boot();
      } catch (err) {
        login(err.status === 401 ? tt('That login and password do not match an account.', 'بيانات الدخول غير صحيحة.')
          : err.status === 423 ? tt('The owner has locked the system for now.', 'المالك أقفل النظام مؤقتاً.')
          : err.status === 429 ? tt('Too many attempts. Wait a minute and try again.', 'محاولات كثيرة. انتظر دقيقة ثم حاول مجدداً.') : errorText(err));
      }
    });
  };
  draw();
}
const ROLE_NAMES = { owner: ['Owner', 'المالك'], admin: ['Admin', 'الأدمن'], director: ['Director', 'مدير المدرسة'], deputy: ['Deputy director', 'وكيل المدرسة'], head: ['Section manager', 'مدير قسم'], proctor: ['Discipline supervisor', 'الموجّه'], reception: ['Reception', 'الاستقبال'], hr: ['Staff affairs', 'شؤون الموظفين'], registrar: ['Registrar', 'أمين السر'], accountant: ['Accountant', 'المحاسب'], teacher: ['Teacher', 'المعلم'], counselor: ['Counsellor', 'المرشد'], nurse: ['Nurse', 'الممرّض'], transport: ['Transport', 'المواصلات'], supervisor: ['Bus supervisor', 'مشرف الباص'], canteen: ['Canteen', 'المقصف'], gate: ['Gate', 'البوابة'], parent: ['Parent', 'ولي الأمر'], student: ['Student', 'الطالب'] };
export const roleName = r => tt(...(ROLE_NAMES[r] || [r, r]));
function sessionStorageGet(k) { try { return sessionStorage.getItem('ahs-' + k); } catch { return null; } }
function sessionStorageSet(k, v) { try { sessionStorage.setItem('ahs-' + k, v); } catch {} }

/* ================================================================ ACCOUNT */
async function account(root_) {
  root_.innerHTML = `<div class="screen">
    ${topbar(tt('My account', 'حسابي'), { back: false })}
    <div class="card"><div class="row">${avatar(me.name)}<div class="grow"><b>${esc(me.name)}</b><div class="muted small">${roleName(me.role)}</div></div></div></div>
    <h2 class="section-title">${tt('Settings', 'الإعدادات')}</h2>
    <div class="list">
      <button class="item" data-lang><span class="ico sm">${ic('globe')}</span><div class="grow"><b>${tt('Language', 'اللغة')}</b><small>${tt('English', 'العربية')}</small></div><span class="pill plain">${lang() === 'ar' ? 'English' : 'العربية'}</span></button>
      <button class="item" data-pw><span class="ico sm">${ic('key')}</span><div class="grow"><b>${tt('Change password', 'تغيير كلمة المرور')}</b><small>${tt('Signs out your other devices', 'يسجّل الخروج من أجهزتك الأخرى')}</small></div>${ic('chevron')}</button>
      ${school.phone ? `<a class="item" href="tel:${esc(school.phone.replace(/\s/g, ''))}"><span class="ico sm">${ic('phone')}</span><div class="grow"><b>${tt('Call the school', 'الاتصال بالمدرسة')}</b><small dir="ltr" style="unicode-bidi:isolate">${esc(school.phone)}</small></div></a>` : ''}
    </div>
    <h2 class="section-title">${tt('Security', 'الأمان')}</h2>
    <div class="list">
      <button class="item" data-out><span class="ico sm">${ic('logout')}</span><div class="grow"><b>${tt('Sign out', 'تسجيل الخروج')}</b></div></button>
      <button class="item" data-out-all><span class="ico sm" style="background:var(--bad-bg);color:var(--bad)">${ic('lock')}</span><div class="grow"><b>${tt('Sign out on all devices', 'الخروج من كل الأجهزة')}</b><small>${tt('Use this if you lost a phone', 'استخدمه إذا فقدت جوالاً')}</small></div></button>
    </div>
    <p class="faint small" style="text-align:center;margin-top:24px">${esc(tt(school.name_en, school.name_ar) || '')}<br>AHSCHOOLS</p>
  </div>`;
  root_.querySelector('[data-lang]').addEventListener('click', () => { setLang(lang() === 'ar' ? 'en' : 'ar'); shell(); route(); });
  root_.querySelector('[data-out]').addEventListener('click', () => signOut('/auth/logout'));
  root_.querySelector('[data-out-all]').addEventListener('click', () => signOut('/auth/logout-all'));
  root_.querySelector('[data-pw]').addEventListener('click', () => {
    const s = sheet(`<h2>${tt('Change password', 'تغيير كلمة المرور')}</h2><form novalidate style="margin-top:12px">
      <label class="field">${ic('lock')}<input name="current" type="password" autocomplete="current-password" placeholder="${tt('Current password', 'كلمة المرور الحالية')}" aria-label="${tt('Current password', 'كلمة المرور الحالية')}"></label>
      <label class="field">${ic('key')}<input name="next" type="password" autocomplete="new-password" minlength="8" placeholder="${tt('New password (8+ characters)', 'كلمة مرور جديدة (8 أحرف أو أكثر)')}" aria-label="${tt('New password', 'كلمة المرور الجديدة')}"></label>
      <button class="btn">${tt('Save', 'حفظ')}</button></form>`);
    s.el.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      if (f.next.length < 8) return toast(tt('Use at least 8 characters', 'استخدم 8 أحرف على الأقل'), '', 'x');
      try { await api('/auth/password', { method: 'POST', body: f }); s.close(); toast(tt('Password changed', 'تم تغيير كلمة المرور'), tt('Your other devices were signed out.', 'تم تسجيل الخروج من أجهزتك الأخرى.')); }
      catch (err) { toast(err.code === 'wrong_password' ? tt('The current password is not right', 'كلمة المرور الحالية غير صحيحة') : errorText(err), '', 'x'); }
    });
  });
}
async function signOut(path) {
  await api(path, { method: 'POST' }).catch(() => {});
  token.set(null); me = null; location.hash = '#/login'; login();
}

/* ================================================================ ROUTER */
const ROUTES = {
  family: {
    home: F.home, finance: F.finance, receipt: F.receipt, marks: F.marks, homework: F.homework, attendance: F.attendance,
    timetable: F.timetable, announcements: F.announcements, behaviour: F.behaviour, notifications: F.notifications, account,
    documents: D.documents, document: D.document_, transport, track: B.track, kg: K.kgDay, teachers: C.teachers, chat: C.conversation, messages: C.inbox, pay, canteen: X.canteen, pickup: X.pickup,
  },
  teacher: {
    home: T.home, gate: X.gate, 't/kg': K.kgClass, chat: C.conversation, 't/messages': C.inbox, 't/meetings': C.teacherMeetings, 't/attendance': T.attendance, 't/marks': T.marks, 't/grade': T.grade, notifications: F.notifications, account,
  },
  office: { home: r => O.officeHome(r, me), decisions: O.decisions, buses: O.buses, clinic: O.clinic, notifications: F.notifications, account, approvals: D.approvals, trip: B.trip, gate: X.gate },
};
const group = () => (FAMILY.includes(me.role) ? 'family' : me.role === 'teacher' ? 'teacher' : 'office');
const TABS = () => group() === 'teacher'
  ? [['home', 'home', 'Home', 'الرئيسية'], ['t/attendance', 'calendar', 'Attendance', 'الحضور'], ['t/marks', 'chart', 'Marks', 'العلامات'], ['notifications', 'bell', 'Alerts', 'الإشعارات'], ['account', 'user', 'Account', 'حسابي']]
  : [['home', 'home', 'Home', 'الرئيسية'], ['notifications', 'bell', 'Alerts', 'الإشعارات'], ['account', 'user', 'Account', 'حسابي']];

let prevDepth = 0;
function shell() {
  root.innerHTML = `<div data-view></div><nav class="tabbar" aria-label="${tt('Main', 'القائمة')}">${TABS().map(([r, icon, en, ar]) => `<a href="#/${r}" data-tab="${r}">${ic(icon)}<span>${tt(en, ar)}</span></a>`).join('')}</nav>`;
}
async function route() {
  if (!me) return;
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  // "t/attendance" style routes have two segments; others are name/id.
  let name = parts[0] || 'home', arg = parts[1];
  if (name === 't') { name = `t/${parts[1]}`; arg = parts[2]; }
  const fn = ROUTES[group()][name];
  const view = root.querySelector('[data-view]');
  if (!view) { shell(); return route(); }
  root.querySelectorAll('[data-tab]').forEach(a => a.removeAttribute('aria-current'));
  root.querySelector(`[data-tab="${CSS.escape(name)}"]`)?.setAttribute('aria-current', 'page');
  const depth = parts.length;
  if (!fn) { view.innerHTML = `<div class="screen">${emptyState('grid', tt('This page does not exist.', 'هذه الصفحة غير موجودة.'))}<a class="btn" href="#/home">${tt('Home', 'الرئيسية')}</a></div>`; return; }
  try {
    // Family screens use the children from Home (names, classes); load them when a screen is opened directly.
    if (group() === 'family' && !F.state.home) F.state.home = await api('/app/home');
    await fn(view, arg, new URLSearchParams(qs || ''));
    if (depth < prevDepth) view.querySelector('.screen')?.classList.add('back');
    prevDepth = depth;
    scrollTo(0, 0); root.scrollTo?.(0, 0);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="screen">${topbar('', {})}${emptyState('x', errorText(e))}<button class="btn ghost" data-retry>${ic('refresh')}${tt('Try again', 'حاول مجدداً')}</button></div>`;
    view.querySelector('[data-retry]').addEventListener('click', route);
  }
}

// Accounts made by the import start with a one-time password from the family letter:
// the app asks for a new one before anything else.
function forcePassword() {
  root.innerHTML = `<main class="login">
    <img class="seal" src="${esc(logo())}" alt="">
    <h1>${tt('Choose your password', 'اختر كلمة مرورك')}</h1>
    <p class="lead">${tt('You signed in with the one-time password from the school letter. Choose your own password to continue.', 'دخلت بكلمة المرور المؤقتة من رسالة المدرسة. اختر كلمة مرور خاصة بك للمتابعة.')}</p>
    <form novalidate>
      <label class="field">${ic('lock')}<input name="current" type="password" autocomplete="current-password" placeholder="${tt('One-time password', 'كلمة المرور المؤقتة')}" aria-label="${tt('One-time password', 'كلمة المرور المؤقتة')}"></label>
      <label class="field">${ic('key')}<input name="next" type="password" autocomplete="new-password" placeholder="${tt('New password (8+ characters)', 'كلمة مرور جديدة (8 أحرف أو أكثر)')}" aria-label="${tt('New password', 'كلمة المرور الجديدة')}"></label>
      <label class="field">${ic('key')}<input name="again" type="password" autocomplete="new-password" placeholder="${tt('Repeat the new password', 'أعد كتابة كلمة المرور الجديدة')}" aria-label="${tt('Repeat the new password', 'تأكيد كلمة المرور')}"></label>
      <button class="btn">${tt('Save and continue', 'حفظ ومتابعة')}</button>
    </form>
    <button class="link-btn" data-out>${tt('Sign out', 'تسجيل الخروج')}</button></main>`;
  const form = root.querySelector('form');
  root.querySelector('[data-out]').addEventListener('click', () => signOut('/auth/logout'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    if (f.next.length < 8) return toast(tt('Use at least 8 characters', 'استخدم 8 أحرف على الأقل'), '', 'x');
    if (f.next !== f.again) return toast(tt('The two passwords do not match', 'كلمتا المرور غير متطابقتين'), '', 'x');
    try { await api('/auth/password', { method: 'POST', body: { current: f.current, next: f.next } }); toast(tt('Password saved', 'تم حفظ كلمة المرور')); me.must_change_password = false; shell(); route(); }
    catch (err) { toast(err.code === 'wrong_password' ? tt('The one-time password is not right', 'كلمة المرور المؤقتة غير صحيحة') : errorText(err), '', 'x'); }
  });
}

async function boot() {
  setLang(lang());
  if (needsSchool()) return connect();
  await loadSchool();
  if (!token.get()) return login();
  try { me = (await api('/auth/me')).user; } catch (e) { if (e.code === 'offline') { root.innerHTML = `<div class="screen">${emptyState('x', errorText(e))}<button class="btn" onclick="location.reload()">${tt('Try again', 'حاول مجدداً')}</button></div>`; return; } }
  if (!me) { token.set(null); return login(); }
  if (!mayUse(me.role)) {
    await api('/auth/logout', { method: 'POST' }).catch(() => {}); token.set(null); me = null;
    return login(tt('This app is for families and students. Staff sign in from the AHSCHOOLS program on the school computers.', 'هذا التطبيق للأهالي والطلاب. حساب الموظف يدخل من برنامج AHSCHOOLS على كمبيوترات المدرسة.'));
  }
  F.state.me = me;
  if (me.must_change_password) return forcePassword();
  if (!location.hash || location.hash === '#/login') location.replace('#/home');
  shell();
  route();
}

// One handler for every back button, including ones a screen redraws after an action.
root.addEventListener('click', e => { if (e.target.closest('[data-back]')) history.length > 1 ? history.back() : (location.hash = '#/home'); });
addEventListener('hashchange', () => { if (location.hash === '#/login') { if (me) signOut('/auth/logout'); return; } route(); });
// Android's back button: closes a sheet, goes back a screen, and leaves the app from the first screen.
if (native) window.Capacitor.Plugins.App?.addListener('backButton', () => {
  const scrim = document.querySelector('.scrim'); if (scrim) return scrim.click();
  if (['', '#/', '#/home', '#/login'].includes(location.hash)) window.Capacitor.Plugins.App.exitApp(); else history.back();
});
boot();
