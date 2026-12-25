// AHSCHOOLS staff system: sign-in, the menu, and one list of pages.
// A page appears in the menu, and opens, only when the person holds one of its permissions.
import { sep, api, esc, t, tt, ic, state, can, isOwner, L, pick, roleName, stageName, toast, closeDrawer, lang, avatar, fmtDate, errText } from './core.js';
import * as V from './views.js';
import * as O from './owner.js';
import * as C from './care.js';
import * as M from './school.js';
import { applyBrand } from '../app/js/brand.js';

const root = document.getElementById('app');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem('ahs-' + k) : localStorage.setItem('ahs-' + k, v); } catch { return null; } };
const setLang = l => { document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; store('lang', l); };
const toggleTheme = () => { const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = next; store('theme', next); route(); };

/* ----------------------------------------------------------------- pages */
const own = () => isOwner(), g = V.generic;
const GROUPS = { top: null, owner: ['Owner only', 'للمالك وحده'], students: ['Students', 'الطلاب'], teaching: ['Teaching', 'التعليم'], finance: ['Finance', 'المالية'], care: ['Care', 'الرعاية'], transport: ['Transport', 'المواصلات'], comms: ['Communication', 'التواصل'], system: ['System', 'النظام'] };
// The part of the system each page belongs to; a school can switch parts off.
const PART = { clinic: 'clinic', counsel: 'counsel', gate: 'pickup', 'pickup-log': 'pickup', buses: 'bus', transport: 'bus', bus_routes: 'bus', bus_stops: 'bus', canteen: 'canteen', 'canteen-today': 'canteen', canteen_items: 'canteen', behaviour: 'behaviour', staff_leaves: 'leaves' };
// [path, group, icon, en, ar, allowed(), screen, badge]
const PAGES = () => [
  ['', 'top', 'home', ...(own() ? ["Owner's office", 'مكتب المالك'] : ['Home', 'الرئيسية']), () => true, own() ? O.office : V.home],
  ['approvals', 'top', 'stamp', ...(can('approvals.decide') ? ['Decisions', 'القرارات'] : ['Requests to the owner', 'طلبات إلى المالك']), () => can('approvals.decide', 'finance.request', 'students.edit'), O.approvals, 'pendingApprovals'],
  ['calendar', 'top', 'calendar', 'Calendar', 'التقويم', () => can('events.view') || V.isFamily(), V.calendar],
  ['permissions', 'owner', 'shield', 'Permissions', 'الصلاحيات', own, O.permissions],
  ['subscription', 'owner', 'star', 'Subscription', 'الاشتراك', own, O.subscription],
  ['security', 'owner', 'lock', 'Emergency', 'الطوارئ', own, O.security],
  ['students', 'students', 'users', 'Students', 'الطلاب', () => can('students.view'), V.students],
  ['applications', 'students', 'inbox', 'Admissions', 'طلبات التسجيل', () => can('admissions.view'), V.applications, 'newApplications'],
  ['documents', 'students', 'print', 'Documents', 'الوثائق', () => can('documents.view', 'documents.issue_fees'), M.documents, 'pendingDocuments'],
  ['attendance', 'teaching', 'check', 'Attendance', 'الحضور', () => can('attendance.view', 'attendance.take'), V.attendance],
  ['marks-approval', 'teaching', 'stamp', ...(state.user.role === 'teacher' ? ['Publish marks', 'نشر العلامات'] : ['Approve marks', 'اعتماد العلامات']), () => can('marks.publish'), V.marksApproval],
  ['gradebook', 'teaching', 'award', 'Gradebook', 'دفتر العلامات', () => can('marks.view') && can('classes.view'), V.gradebook],
  ['behaviour', 'teaching', 'star', 'Behaviour', 'السلوك', () => can('behaviour.view'), g('behaviour', { intro: tt('The family sees a note only when you choose to tell them.', 'لا يرى الأهل الملاحظة إلا إذا اخترت إبلاغهم.') })],
  ['reports', 'teaching', 'print', 'Report cards', 'الجلاءات', () => can('marks.view') && can('students.view'), V.reports],
  ['homework', 'teaching', 'clipboard', 'Homework', 'الوظائف', () => can('homework.view'), g('homework')],
  ['timetable', 'teaching', 'grid', 'Timetable', 'برنامج الدوام', () => can('timetable.view'), V.timetable],
  ['classes', 'teaching', 'layers', 'Classes', 'الشعب', () => can('classes.view'), g('classes')],
  ['subjects', 'teaching', 'book', 'Subjects', 'المواد', () => can('classes.edit'), g('subjects')],
  ['class_subjects', 'teaching', 'link', 'Who teaches what', 'توزيع المواد', () => can('classes.edit'), g('class_subjects')],
  ['invoices', 'finance', 'receipt', 'Invoices', 'الأقساط والفواتير', () => can('finance.view'), V.invoices],
  ['payments', 'finance', 'wallet', 'Receipts', 'الإيصالات', () => can('finance.view'), V.payments],
  ['payments-check', 'finance', 'check', 'Transfers to check', 'التحقق من الحوالات', () => can('finance.view'), V.paymentsCheck, 'pendingPayments'],
  ['canteen', 'finance', 'wallet', 'Canteen counter', 'نقطة بيع المقصف', () => can('canteen.sell'), V.canteenPos],
  ['canteen-today', 'finance', 'chart', 'Canteen today', 'مبيعات المقصف', () => can('canteen.sell', 'canteen.menu'), C.canteenDay],
  ['canteen_items', 'finance', 'grid', 'Canteen menu', 'قائمة المقصف', () => can('canteen.menu'), g('canteen_items', { intro: tt('Mark what each item contains, so the counter refuses what a parent has ruled out.', 'حدّد مكوّنات كل صنف ليرفض البيع ما منعه وليّ الأمر.') })],
  ['clinic', 'care', 'heart', 'Clinic', 'العيادة', () => can('clinic.view'), C.clinic],
  ['counsel', 'care', 'chat', 'Counselling', 'الإرشاد', () => can('counsel.view'), C.counsel],
  ['gate', 'care', 'qr', 'Gate', 'البوابة', () => can('pickup.scan'), C.gate],
  ['pickup-log', 'care', 'clock', 'Pickup record', 'سجل التسليم', () => can('pickup.log'), C.pickupLog],
  ['buses', 'transport', 'bus', 'Buses now', 'الباصات الآن', () => can('transport.view'), C.buses],
  ['transport', 'transport', 'inbox', 'Registrations', 'طلبات الباص', () => can('transport.view'), V.transportRequests, 'pendingTransport'],
  ['bus_routes', 'transport', 'grid', 'Lines', 'الخطوط', () => can('transport.view'), g('bus_routes')],
  ['bus_stops', 'transport', 'link', 'Stops', 'المحطات', () => can('transport.view'), g('bus_stops')],
  ['announcements', 'comms', 'megaphone', 'Announcements', 'التعاميم', () => can('comms.view') || V.isFamily(), V.announcements],
  ['events', 'comms', 'calendar', 'Events', 'الفعاليات', () => can('events.edit'), g('events')],
  ['posters', 'comms', 'star', 'Home posters', 'بوسترات الرئيسية', () => can('posters.edit'), g('posters', { intro: tt('The small screens at the top of everyone’s first page. Holidays and events from the calendar appear there by themselves.', 'الشاشات الصغيرة أعلى أول صفحة عند الجميع. العطل والفعاليات القريبة تظهر فيها وحدها من التقويم.') })],
  ['start', 'system', 'check', 'Start here', 'ابدأ من هنا', () => can('settings.edit'), M.start],
  ['staff', 'system', 'briefcase', 'Staff', 'الكادر', () => can('staff.view'), g('staff')],
  ['staff_leaves', 'system', 'calendar', 'Staff leave', 'إجازات الكادر', () => can('leaves.view'), g('staff_leaves', { intro: can('leaves.approve') ? tt('Open a request to approve or decline it.', 'افتح الطلب لتوافق عليه أو ترفضه.') : tt('The director decides on each request.', 'القرار في كل طلب للمدير.') }), 'pendingLeaves'],
  ['users', 'system', 'key', 'Accounts', 'الحسابات', () => can('users.view'), V.users],
  ['import', 'system', 'upload', 'Import from Excel', 'استيراد من Excel', () => can('import.run'), V.importStudents],
  ['family-letters', 'system', 'mail', 'Login letters', 'رسائل الدخول', () => can('import.run'), V.familyLetters],
  ['identity', 'system', 'layers', 'School identity', 'هوية المدرسة', () => can('settings.edit'), M.identity],
  ['settings', 'system', 'settings', 'Settings', 'الإعدادات', () => can('settings.edit'), V.settings],
  ['activity', 'system', 'activity', 'Activity record', 'سجل العمليات', () => can('audit.view'), V.activity],
].filter(p => M.moduleOn(PART[p[0]]) && p[5]());
const HIDDEN = { account: V.account, access: (...a) => (V.isFamily() ? V.account(...a) : O.access(...a)), child: V.child, assessments: g('assessments') };

/* --------------------------------------------------------------- sign in */
const ORDER = ['owner', 'admin', 'director', 'deputy', 'head', 'proctor', 'registrar', 'reception', 'hr', 'accountant', 'teacher', 'counselor', 'nurse', 'transport', 'supervisor', 'canteen', 'gate', 'parent', 'student'];
const ROLE_AR = { owner: ['Owner', 'المالك'], admin: ['Admin', 'الأدمن'], director: ['Director', 'مدير المدرسة'], deputy: ['Deputy director', 'وكيل المدرسة'], head: ['Section manager', 'مدير قسم'], proctor: ['Discipline supervisor', 'الموجّه'], reception: ['Reception', 'الاستقبال'], hr: ['Staff affairs', 'شؤون الموظفين'], registrar: ['Registrar', 'أمين السر'], accountant: ['Accountant', 'المحاسب'], teacher: ['Teacher', 'المعلم'], counselor: ['Counsellor', 'المرشد'], nurse: ['Nurse', 'الممرّض'], transport: ['Transport', 'المواصلات'], supervisor: ['Bus supervisor', 'مشرف الباص'], canteen: ['Canteen', 'المقصف'], gate: ['Gate', 'البوابة'], parent: ['Parent', 'ولي الأمر'], student: ['Student', 'الطالب'] };
async function loginScreen(error = '') {
  document.title = tt('Sign in to AHSCHOOLS', 'تسجيل الدخول، AHSCHOOLS');
  const [school, demo] = await Promise.all([api('/public/school').catch(() => ({})), api('/app/demo-accounts').catch(() => [])]);
  setBrand(school.brand);
  const s = school.school || school, phone = (school.contact?.phones || [])[0];
  root.innerHTML = `<div class="login">
    <div class="login__art"><div class="word"><img src="/ahschools-demo/img/mark.svg" alt="">AHSCHOOLS</div>
      <div class="who-school">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : ''}<div><h1>${esc(pick(s, 'name') || '')}</h1><p>${esc(pick(s, 'motto') || '')}</p></div></div>
      <div class="login__steps" aria-hidden="true">${state0.map(x => `<i>${stageName(x)}</i>`).join('')}</div></div>
    <div class="login__form"><div><form novalidate>
      <h2>${tt('Sign in', 'تسجيل الدخول')}</h2>
      <label class="lbl">${tt('Email, mobile or student number', 'البريد أو الجوال أو الرقم المدرسي')}<input class="input" name="login" autocomplete="username" dir="ltr" required></label>
      <label class="lbl">${tt('Password', 'كلمة المرور')}<input class="input" name="password" type="password" autocomplete="current-password" dir="ltr" required></label>
      <p class="field-err" role="alert" style="margin:0;font-size:14px">${esc(error)}</p>
      <button class="btn">${tt('Sign in', 'دخول')}</button>
      <p class="muted" style="font-size:13px;margin:0">${tt('Forgot your password? The school office can reset it', 'نسيت كلمة المرور؟ تعيدها لك إدارة المدرسة')}${phone ? `: <a href="tel:${esc(phone.replace(/\s/g, ''))}" dir="ltr">${esc(phone)}</a>` : '.'} <button type="button" class="linkish" data-recover>${tt('I am the owner', 'أنا المالك')}</button></p></form>
      ${demo.length ? `<div class="demo"><h3>${tt('Demo: enter as', 'نسخة تجريبية: ادخل بصفة')}</h3><p class="muted" style="margin:0;font-size:13px">${tt('Each button opens the system with that person’s permissions.', 'كل زر يفتح النظام بصلاحيات هذا الشخص.')}</p><div class="demo__grid">${ORDER.filter(r => demo.some(d => d.role === r)).map(r => `<button type="button" data-demo="${r}" ${r === 'owner' ? 'data-owner' : ''}>${tt(...ROLE_AR[r])}</button>`).join('')}</div></div>` : ''}</div></div>
    <div class="login__tools"><button class="icon-btn" data-lang aria-label="Language">${lang() === 'ar' ? 'EN' : 'ع'}</button></div></div>`;
  const form = root.querySelector('form');
  const enter = async body => {
    try { await api('/auth/login', { method: 'POST', body }); location.hash = '#/'; boot(); }
    catch (err) { root.querySelector('.field-err').textContent = err.status === 429 ? tt('Too many attempts. Wait a minute and try again.', 'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.') : err.status === 423 ? `${tt('The owner has locked the system.', 'المالك أقفل النظام مؤقتاً.')} ${err.data?.reason || ''}` : tt('The name or password is not right.', 'اسم الدخول أو كلمة المرور غير صحيحة.'); }
  };
  form.addEventListener('submit', async e => { e.preventDefault(); const b = form.querySelector('.btn'); b.disabled = true; await enter(Object.fromEntries(new FormData(form))); b.disabled = false; });
  root.querySelector('[data-recover]').addEventListener('click', recoverScreen);
  root.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => { const d = demo.find(x => x.role === b.dataset.demo); enter({ login: d.login, password: d.password }); }));
  root.querySelector('[data-lang]').addEventListener('click', () => { setLang(lang() === 'ar' ? 'en' : 'ar'); loginScreen(); });
  if (matchMedia('(min-width: 861px)').matches) form.login.focus();
}
// The colours are remembered, so the next start opens in them at once.
const setBrand = b => { applyBrand(b, 'portal'); store('brand', JSON.stringify(b || null)); };
const state0 = ['kg', 'primary', 'middle', 'secondary'];
const signOut = async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); location.hash = ''; loginScreen(); };

function recoverScreen() {
  root.innerHTML = `<div class="gatekeep"><div><img src="/ahschools-demo/img/mark.svg" alt=""><h1>${tt('Recover the owner’s account', 'استعادة حساب المالك')}</h1><p>${tt('You need the recovery code you printed from the Emergency page.', 'تحتاج إلى رمز الاستعادة الذي طبعته من صفحة الطوارئ.')}</p><form class="form-grid"><label class="lbl full">${tt('Email or mobile', 'البريد أو الجوال')}<input class="input" name="login" dir="ltr" required></label><label class="lbl full">${tt('Recovery code', 'رمز الاستعادة')}<input class="input" name="code" dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" required></label><label class="lbl full">${tt('New password (8 characters or more)', 'كلمة مرور جديدة (8 أحرف على الأقل)')}<input class="input" name="next" type="password" dir="ltr" minlength="8" autocomplete="new-password" required></label><p class="field-err full" role="alert" style="margin:0"></p><button class="btn full">${tt('Change the password', 'تغيير كلمة المرور')}</button><button type="button" class="btn btn--ghost full" data-o>${tt('Back', 'رجوع')}</button></form></div></div>`;
  root.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); try { await api('/auth/recover', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); await loginScreen(); root.querySelector('.field-err').textContent = tt('Done. Sign in with the new password, then make a new recovery code.', 'تم. ادخل بكلمة المرور الجديدة، ثم أنشئ رمز استعادة جديداً.'); } catch (err) { root.querySelector('.field-err').textContent = err.status === 429 ? tt('Too many attempts. Wait ten minutes.', 'محاولات كثيرة. انتظر عشر دقائق.') : errText(err); } });
  root.querySelector('[data-o]').addEventListener('click', () => loginScreen());
}
function lockedScreen(lock) {
  root.innerHTML = `<div class="gatekeep"><div><img src="/ahschools-demo/img/mark.svg" alt=""><h1>${tt('The system is locked', 'النظام مقفل مؤقتاً')}</h1><p>${tt('The owner locked it. Your work is saved.', 'أقفله المالك. عملك محفوظ كما هو.')}</p>${lock.reason ? `<div class="alert">${esc(lock.reason)}</div>` : ''}<div><button class="btn" data-r>${tt('Try again', 'إعادة المحاولة')}</button> <button class="btn btn--ghost" data-o>${t('logout')}</button></div></div></div>`;
  root.querySelector('[data-r]').addEventListener('click', () => location.reload()); root.querySelector('[data-o]').addEventListener('click', signOut);
}
function newPassword(user) {
  root.innerHTML = `<div class="gatekeep"><div><img src="/ahschools-demo/img/mark.svg" alt=""><h1>${tt('Choose your own password', 'اختر كلمة مرورك')}</h1><p>${tt('The one you were given works once only.', 'الكلمة التي أُعطيت لك مؤقتة.')} ${esc(user.name)}</p><form class="form-grid"><label class="lbl full">${tt('Temporary password', 'كلمة المرور المؤقتة')}<input class="input" type="password" name="current" autocomplete="current-password"></label><label class="lbl full">${tt('New password, at least 8 characters', 'كلمة المرور الجديدة، 8 أحرف على الأقل')}<input class="input" type="password" name="next" autocomplete="new-password"></label><p class="field-err full" role="alert" style="margin:0"></p><button class="btn">${t('save')}</button><button type="button" class="btn btn--ghost" data-o>${t('logout')}</button></form></div></div>`;
  root.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); try { await api('/auth/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); boot(); } catch (err) { root.querySelector('.field-err').textContent = errText(err); } });
  root.querySelector('[data-o]').addEventListener('click', signOut);
}

/* ----------------------------------------------------------------- shell */
let pages = [];
function shell() {
  const u = state.user, s = state.settings.school || {}, lic = state.meta.license;
  pages = PAGES();
  const kids = (state.children || []).map(c => [`child/${c.id}`, 'top', 'user', c.first_name, (c.name_ar || c.first_name).split(' ')[0]]);
  const link = ([href, , icon, en, ar, , , badge]) => `<a class="nav-i" href="#/${href}">${ic(icon)}<span>${esc(tt(en, ar))}</span>${badge ? `<span class="badge" data-badge="${badge}" hidden></span>` : ''}</a>`;
  const nav = Object.entries(GROUPS).map(([k, l]) => { const list = [...pages.filter(p => p[1] === k), ...(k === 'top' ? kids : [])]; return list.length ? `${l ? `<div class="grp">${tt(...l)}</div>` : ''}${list.map(link).join('')}` : ''; }).join('');
  const role = `${roleName(u.role)}${u.stages?.length ? `${sep()}${u.stages.map(stageName).join(sep())}` : ''}`;
  const strip = u.viewer ? `<div class="strip eye" role="status">${ic('eye', 'width="20"')}<span>${tt(`You are seeing the system as ${u.name} (${role}). Looking only.`, `أنت ترى النظام بعين ${u.name} (${role}). مشاهدة فقط.`)}</span><button class="btn btn--sm" data-back>${tt('Back to my office', 'العودة إلى مكتبي')}</button></div>`
    : lic?.state === 'readonly' ? `<div class="strip bad" role="status"><span>${tt('The subscription has ended: reading only. The gate, buses and clinic still work.', 'انتهى الاشتراك: النظام للقراءة فقط. البوابة والباصات والعيادة تعمل.')}</span>${own() ? `<a class="btn btn--sm" href="#/subscription">${tt('Renew', 'التجديد')}</a>` : ''}</div>`
    : own() && lic?.warn ? `<div class="strip"><span>${lic.state === 'grace' ? tt(`The subscription ended on ${fmtDate(lic.end)}.`, `انتهى الاشتراك في ${fmtDate(lic.end)}.`) : tt(`The subscription ends on ${fmtDate(lic.end)}.`, `ينتهي الاشتراك في ${fmtDate(lic.end)}.`)}</span><a class="btn btn--sm" href="#/subscription">${tt('Renew', 'التجديد')}</a></div>` : '';
  root.innerHTML = `<div class="app" data-role="${u.role}">
    <aside class="side" aria-label="${t('menu')}">
      <a class="side__brand" href="#/"><img src="${esc(s.logo || '/ahschools-demo/img/mark.svg')}" alt=""><span><b>${esc(pick(s, 'name') || 'AHSCHOOLS')}</b><small>${esc(role)}</small></span></a>
      <nav>${nav}</nav>
      <div class="side__foot">${V.isFamily() ? '' : `<a class="nav-i" href="../help/index.html" target="_blank" rel="noopener">${ic('book')}<span>${tt('User guide', 'دليل الاستخدام')}</span></a>`}<a class="nav-i" href="/ahschools-demo/app/" target="_blank" rel="noopener">${ic('phone')}<span>${tt('Phone app', 'تطبيق الجوال')}</span></a><div class="made">AHSCHOOLS</div></div>
    </aside>
    <div class="main">${strip}
      <header class="topbar"><button class="icon-btn menu-t" data-menu aria-label="${t('menu')}">${ic('menu')}</button>
        <a class="me" href="#/account">${avatar(u.name)}<span style="min-width:0"><b>${esc(u.name)}</b><small>${esc(roleName(u.role))}</small></span></a><span class="spacer"></span>
        <button class="icon-btn" data-lang aria-label="Language" title="Language">${lang() === 'ar' ? 'EN' : 'ع'}</button>
        <button class="icon-btn" data-theme aria-label="${t('theme')}" title="${t('theme')}">${ic('moon')}</button>
        ${u.viewer ? '' : `<button class="btn btn--ghost" data-logout aria-label="${t('logout')}">${ic('out')}<span>${t('logout')}</span></button>`}</header>
      <main class="content" id="view" tabindex="-1"></main>
    </div></div>`;
  const app = root.querySelector('.app'), on = (sel, fn) => root.querySelector(sel)?.addEventListener('click', fn);
  on('[data-menu]', e => { e.stopPropagation(); app.classList.toggle('menu-open'); });
  app.addEventListener('click', e => { if (app.classList.contains('menu-open') && (e.target.closest('.side a') || !e.target.closest('.side'))) app.classList.remove('menu-open'); });
  on('[data-lang]', () => { setLang(lang() === 'ar' ? 'en' : 'ar'); boot(); });
  on('[data-theme]', toggleTheme); on('[data-logout]', signOut); on('[data-back]', () => O.viewAs(null));
}
async function refreshBadges() {
  if (V.isFamily() || !pages.some(p => p[7])) return;
  try { const { kpis } = await api('/overview'); root.querySelectorAll('[data-badge]').forEach(b => { const n = kpis?.[b.dataset.badge]; b.textContent = n; b.hidden = !n; }); } catch { /* the page itself reports problems */ }
}

/* ---------------------------------------------------------------- router */
let turn = 0;
async function route() {
  if (!root.querySelector('#view')) return;
  // A fresh element each time, so nothing a previous screen attached lives on.
  const old = root.querySelector('#view'), view = old.cloneNode(false); old.replaceWith(view);
  const me = ++turn; closeDrawer(); V.destroyCharts();
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [name, arg] = path.split('/');
  const page = pages.find(p => p[0] === name), fn = page?.[6] || HIDDEN[name];
  root.querySelectorAll('.side a.nav-i').forEach(a => { a.getAttribute('href') === `#/${path}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.title = `${page ? tt(page[3], page[4]) + sep() : ''}AHSCHOOLS`;
  if (!fn) { view.innerHTML = `<div class="empty">${ic('lock')}<p>${tt('This page is not part of your permissions.', 'هذه الصفحة ليست ضمن صلاحياتك.')}</p><a class="btn" href="#/">${tt('Home', 'الرئيسية')}</a></div>`; return; }
  view.innerHTML = `<div class="empty">${t('loading')}</div>`;
  try { await fn(view, new URLSearchParams(qs || ''), arg); }
  catch (e) { if (me !== turn) return; console.error(e); view.innerHTML = `<div class="empty">${ic('x')}<p>${e.status === 403 ? esc(errText(e)) : tt('This page could not load. Check the connection and try again.', 'تعذّر تحميل الصفحة. تحقق من الاتصال وأعد المحاولة.')}</p><button class="btn" onclick="location.reload()">${tt('Try again', 'إعادة المحاولة')}</button></div>`; }
  if (me !== turn) return;
  if (!name) M.posterStrip(view);
  view.focus({ preventScroll: true }); scrollTo(0, 0);
  refreshBadges();
}

async function boot() {
  const { user, locked } = await api('/auth/me');
  if (!user) return loginScreen();
  if (locked) return lockedScreen(locked);
  if (user.must_change_password && !user.viewer) return newPassword(user);
  const meta = await api('/meta');
  Object.assign(state, { meta, user: meta.user, settings: meta.settings, lookups: {}, perms: new Set(meta.user.perms), children: null });
  setBrand(state.settings.brand);
  if (V.isFamily()) state.children = (await api('/overview')).children;
  shell(); route();
}

addEventListener('hashchange', route);
setLang(store('lang') || 'ar');
try { applyBrand(JSON.parse(store('brand') || 'null'), 'portal'); } catch { /* the server's answer sets them */ }
boot().catch(e => { console.error(e); loginScreen(); });
