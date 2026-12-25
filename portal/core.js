// AHSCHOOLS core: API client, translations, icons and reusable UI pieces
// (toasts, confirm dialog, slide-over drawer, data-driven table + form).

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');
export const L = o => (o ? (lang() === 'ar' ? o.ar ?? o.en : o.en ?? o.ar) : '');
export const pick = (row, key) => (lang() === 'ar' ? row?.[key + '_ar'] ?? row?.[key + '_en'] : row?.[key + '_en'] ?? row?.[key + '_ar']);
export const state = { meta: null, user: null, settings: {}, lookups: {}, perms: new Set() };
export const can = (...p) => p.some(k => state.perms.has(k));
export const isOwner = () => state.user?.role === 'owner';
// A child's name in the reader's language.
export const nm = s => (lang() === 'ar' && s?.name_ar ? s.name_ar : `${s?.first_name || ''} ${s?.last_name || ''}`.trim());
export const roleName = k => L(state.meta?.roles[k]) || k;
export const STAGE = { kg: ['Kindergarten', 'الحضانة والروضة'], primary: ['Primary', 'الابتدائي'], middle: ['Middle', 'الإعدادي'], secondary: ['Secondary', 'الثانوي'] };
export const stageName = k => tt(...(STAGE[k] || [k, k]));

/* ---------------------------------------------------------------- strings */
const S = {
  overview: ['Overview', 'نظرة عامة'], search: ['Search…', 'بحث…'], add: ['Add', 'إضافة'], save: ['Save', 'حفظ'], saved: ['Saved', 'تم الحفظ'],
  cancel: ['Cancel', 'إلغاء'], delete: ['Delete', 'حذف'], deleted: ['Deleted', 'تم الحذف'], edit: ['Edit', 'تعديل'], close: ['Close', 'إغلاق'],
  all: ['All', 'الكل'], export: ['Export CSV', 'تصدير CSV'], prev: ['Previous', 'السابق'], next: ['Next', 'التالي'], of: ['of', 'من'],
  nothing: ['Nothing here yet.', 'لا يوجد شيء بعد.'], noMatch: ['No results match your search. Try a shorter word or clear the filters.', 'لا نتائج مطابقة. جرّب كلمة أقصر أو امسح عوامل التصفية.'],
  logout: ['Sign out', 'تسجيل الخروج'], site: ['View website', 'عرض الموقع'], required: ['Required', 'مطلوب'],
  confirmDelete: ['Delete this record? This cannot be undone.', 'حذف هذا السجل؟ لا يمكن التراجع عن ذلك.'],
  errSave: ['Could not save. Check the highlighted fields and try again.', 'تعذّر الحفظ. تحقق من الحقول المحددة وأعد المحاولة.'],
  errNet: ['Could not reach the server. Check your connection and try again.', 'تعذّر الاتصال بالخادم. تحقق من الاتصال وأعد المحاولة.'],
  errForbidden: ['Your account does not have access to this.', 'لا يملك حسابك صلاحية الوصول إلى هذا.'],
  errDup: ['That value is already used by another record.', 'هذه القيمة مستخدمة في سجل آخر.'],
  errInUse: ['This record is still used elsewhere, so it cannot be deleted.', 'هذا السجل مستخدم في مكان آخر، لذلك لا يمكن حذفه.'],
  upload: ['Upload', 'رفع'], uploading: ['Uploading…', 'جارٍ الرفع…'], remove: ['Remove', 'إزالة'], yes: ['Yes', 'نعم'], no: ['No', 'لا'],
  new: ['New', 'جديد'], loading: ['Loading…', 'جارٍ التحميل…'], theme: ['Switch theme', 'تبديل المظهر'], menu: ['Menu', 'القائمة'],
  present: ['Present', 'حاضر'], absent: ['Absent', 'غائب'], late: ['Late', 'متأخر'], excused: ['Excused', 'بعذر'],
  days: [['Sunday', 'الأحد'], ['Monday', 'الاثنين'], ['Tuesday', 'الثلاثاء'], ['Wednesday', 'الأربعاء'], ['Thursday', 'الخميس']],
};
export const t = k => { const v = S[k]; return Array.isArray(v?.[0]) ? v.map(d => d[lang() === 'ar' ? 1 : 0]) : v ? v[lang() === 'ar' ? 1 : 0] : k; };
export const tt = (en, ar) => (lang() === 'ar' ? ar : en);

/* ------------------------------------------------------------------ icons */
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  users: 'M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.6-3.4M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  briefcase: 'M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5',
  book: 'M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  key: 'M15 7.5a3.5 3.5 0 1 1-3.3 4.6L4 19.8V21h3v-2h2v-2h2l1.1-1.1A3.5 3.5 0 0 1 15 7.5z',
  clipboard: 'M9 4h6v3H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 12h6M9 16h4',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 22l5-3 5 3-1.5-8',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6M20 6a8 8 0 0 1 0 12',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  newspaper: 'M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v10a2 2 0 0 1-2 2M8 9h5M8 13h5M8 17h3',
  image: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5a1.5 1.5 0 1 1 0 .1',
  inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4 1 4M17 13.5h.01',
  check: 'M5 12.5 10 17l9-10', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18',
  out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.8 3.5 5.8 3.5 9s-1 6.2-3.5 9c-2.5-2.8-3.5-5.8-3.5-9s1-6.2 3.5-9z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', menu: 'M4 7h16M4 12h16M4 17h16', download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  arrowL: 'M15 6l-6 6 6 6', arrowR: 'M9 6l6 6-6 6', star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z', upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  shield: 'M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11', eye: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z', heart: 'M12 20.5 4.3 13a5 5 0 0 1 7.1-7.1l.6.6.6-.6a5 5 0 0 1 7.1 7.1z',
  bus: 'M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 17v3M17 17v3M7.5 14h.01M16.5 14h.01', chat: 'M4 5h16v11H10l-5 4v-4H4z', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2', phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2', stamp: 'M9 12V9a4 4 0 1 1 6 0v3h2a3 3 0 0 1 3 3v2H4v-2a3 3 0 0 1 3-3zM5 21h14',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
};
export const ic = (name, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${P[name] || P.grid}"/></svg>`;

/* -------------------------------------------------------------------- api */
export async function api(path, { method = 'GET', body, raw } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, { method, headers: raw ? {} : { 'Content-Type': 'application/json' }, body: raw || (body ? JSON.stringify(body) : undefined) });
  } catch { toast(t('errNet'), true); throw new Error('network'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') { location.hash = ''; location.reload(); throw new Error('auth'); }
  if (res.status === 423 && path !== '/auth/login') { location.reload(); throw new Error('locked'); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), { data, status: res.status });
  return data;
}
const ERR = {
  demo: ['This is a demo: nothing is saved. In the real system this works.', 'هذه نسخة عرض، لا يُحفظ فيها شيء. في النظام الحقيقي تُنفَّذ العملية.'],
  duplicate: ['That value is already used by another record.', 'هذه القيمة مستخدمة في سجل آخر.'], in_use: ['This record is still used elsewhere, so it cannot be deleted.', 'هذا السجل مستخدم في مكان آخر، لذلك لا يمكن حذفه.'],
  view_only: ['You are only looking. Return to your office to make changes.', 'أنت في وضع المشاهدة. ارجع إلى مكتبك لتعدّل.'], subscription_ended: ['The subscription has ended: reading only until the owner renews it.', 'انتهى الاشتراك: القراءة فقط حتى يجدده المالك.'],
  owner_only: ['Only the owner can do this.', 'هذا من صلاحية المالك وحده.'], last_owner: ['The school needs at least one active owner.', 'لا بد من مالك فعّال واحد على الأقل.'], cannot_change_self: ['You cannot change your own role or stop your own account.', 'لا يمكنك تغيير دورك أو إيقاف حسابك بنفسك.'],
  section_required: ['Choose the section.', 'اختر القسم.'], class_required: ['Choose one of your classes.', 'اختر إحدى شعبك.'], not_your_subject: ['Another teacher teaches this subject.', 'هذه المادة يدرّسها معلم آخر.'],
  publish_not_allowed: ['You can enter marks, but not publish them.', 'يمكنك رصد العلامات، لا نشرها.'], already_published: ['These marks were published. Ask the section manager to correct them.', 'هذه العلامات منشورة. اطلب التصحيح من مدير القسم.'], no_marks_yet: ['Enter at least one mark first.', 'أدخل علامة واحدة على الأقل أولاً.'],
  amount_locked: ['The amount is fixed once issued. Ask for a discount instead.', 'المبلغ ثابت بعد الإصدار. اطلب حسماً بدلاً من ذلك.'], cancelled: ['This invoice was cancelled.', 'هذه الفاتورة ملغاة.'], invalid_invoice: ['Choose an open invoice.', 'اختر فاتورة مفتوحة.'], invalid_amount: ['The amount must be more than zero and no more than what is owed.', 'المبلغ يجب أن يكون أكبر من صفر ولا يتجاوز المتبقي.'],
  has_payments: ['Money was received on this, so it cannot be removed.', 'قُبضت دفعات عليه، فلا يمكن إلغاؤه أو حذفه.'], already_reversed: ['This receipt was already reversed.', 'هذا الإيصال معكوس من قبل.'], already_pending: ['The same request is already waiting for the owner.', 'الطلب نفسه بانتظار المالك.'], reason_required: ['Write the reason.', 'اكتب السبب.'],
  own_request: ['You cannot approve your own request.', 'لا يمكنك اعتماد طلبك بنفسك.'], use_enroll: ['Use "Enrol as student".', 'استخدم «تسجيل كطالب».'], already_enrolled: ['Already enrolled.', 'مسجّل من قبل.'], invalid_parent: ['Choose a parent account.', 'اختر حساب ولي أمر.'],
  password_too_short: ['Use at least 8 characters.', 'استخدم 8 أحرف على الأقل.'], wrong_password: ['The current password is not right.', 'كلمة المرور الحالية غير صحيحة.'], missing_fields: ['Fill in the marked fields.', 'املأ الحقول المطلوبة.'], student_required: ['Choose the student.', 'اختر الطالب.'], invalid_temperature: ['Temperature should be between 30 and 45.', 'الحرارة يجب أن تكون بين 30 و45.'],
  not_approved: ['The director has not approved this yet.', 'لم يوافق المدير على هذا الطلب بعد.'], write_document: ['Write the text of the paper or add its picture.', 'اكتب نص الورقة أو أضف صورتها.'], describe_document: ['Write which paper is needed.', 'اكتب الورقة المطلوبة.'], already_requested: ['The same document is already being prepared.', 'الوثيقة نفسها قيد الإنجاز.'], invalid_dates: ['The end is before the start.', 'تاريخ النهاية قبل البداية.'], already_decided: ['This request was already decided.', 'تم البتّ في هذا الطلب.'], module_off: ['This part is switched off in this school.', 'هذا القسم غير مفعّل في المدرسة.'], license_other_school: ['This code was made for another installation. Send AHSCHOOLS your installation number.', 'هذا الرمز لنسخة أخرى. أرسل رقم نسختك إلى AHSCHOOLS.'],
  invalid_recovery: ['The login or the recovery code is not right.', 'اسم الدخول أو رمز الاستعادة غير صحيح.'], invalid_file: ['This file could not be read. Save it as .xlsx or CSV.', 'تعذرت قراءة الملف. احفظه بصيغة xlsx أو CSV.'],
  invalid_license: ['This code is not valid. Copy the whole code from AHSCHOOLS.', 'الرمز غير صالح. انسخ الرمز كاملاً كما وصلك من AHSCHOOLS.'], license_expired: ['This code has already expired.', 'هذا الرمز منتهي الصلاحية.'], no_children: ['Choose a child who has not left yet.', 'اختر طالباً لم يُسلَّم بعد.'], empty: ['Write something first.', 'اكتب شيئاً أولاً.'], change_password_first: ['Change your password first.', 'غيّر كلمة المرور أولاً.'],
};
export function errText(e) {
  if (ERR[e?.message]) return tt(...ERR[e.message]);
  return e?.status === 403 ? t('errForbidden') : t('errSave');
}
export async function lookup(name, fresh = false) {
  if (!fresh && state.lookups[name]) return state.lookups[name];
  // Somebody who may only read a record is not given the lists needed to edit it.
  try { return (state.lookups[name] = await api('/lookup/' + name)); } catch (e) { if (e.status === 403) return []; throw e; }
}
export const lookupLabel = (list, id) => { const r = list?.find(x => String(x.id) === String(id)); return r ? pick(r, 'label') : ''; };

/* ------------------------------------------------------------- formatting */
const locale = () => (lang() === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB');
export const fmtDate = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!d) return '';
  const x = new Date(String(d).length <= 10 ? d + 'T12:00' : String(d).replace(' ', 'T'));
  return isNaN(x) ? esc(d) : x.toLocaleDateString(locale(), o);
};
export const fmtDateTime = d => {
  if (!d) return '';
  const x = new Date(String(d).replace(' ', 'T') + (String(d).length === 19 && !String(d).includes('T') ? 'Z' : ''));
  return isNaN(x) ? esc(d) : x.toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const currency = () => { const c = state.settings?.academic_year?.currency || 'SYP'; return c === 'SYP' && lang() === 'ar' ? 'ل.س' : c; };
export const money = v => (v == null || v === '' ? '' : `${v < 0 ? '\u200e' : ''}${Number(v).toLocaleString('en-US')} ${currency()}`);
export const pct = v => (v == null ? '–' : `${Number(v).toLocaleString(locale(), { maximumFractionDigits: 1 })}%`);
// The school's date (Damascus), whatever time zone the device is set to.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' });
export const initials = n => String(n || '?').replace(/^(Dr\.?|د\.)\s*/, '').split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
export const avatar = (name, photo, cls = '') => `<span class="av ${cls}">${photo ? `<img src="${esc(photo)}" alt="">` : esc(initials(name))}</span>`;
export const optLabel = (opts, v) => L(opts?.find(o => String(o.value) === String(v))) || esc(v ?? '');
const TONE = { active: 'ok', present: 'ok', accepted: 'ok', enrolled: 'ok', replied: 'ok', new: 'info', reviewing: 'warn', interview: 'gold', waitlisted: 'warn', rejected: 'bad', withdrawn: 'bad', absent: 'bad', late: 'warn', excused: 'info', read: '', archived: '', graduated: 'gold' };
export const pill = (value, label) => `<span class="pill ${TONE[value] || ''}">${label}</span>`;
export function grade(avg) {
  if (avg == null) return { en: '–', ar: '–', tone: '' };
  if (avg >= 90) return { en: 'Excellent', ar: 'ممتاز', tone: 'ok' };
  if (avg >= 80) return { en: 'Very good', ar: 'جيد جداً', tone: 'ok' };
  if (avg >= 70) return { en: 'Good', ar: 'جيد', tone: 'info' };
  if (avg >= 60) return { en: 'Satisfactory', ar: 'مقبول', tone: 'warn' };
  return { en: 'Needs support', ar: 'يحتاج دعماً', tone: 'bad' };
}

/* ------------------------------------------------------------------ toast */
export function toast(msg, bad = false) {
  let box = document.querySelector('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.innerHTML = (bad ? '' : ic('check', 'width="18" height="18"')) + `<span>${esc(msg)}</span>`;
  box.append(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = 0; setTimeout(() => el.remove(), 300); }, bad ? 5200 : 2800);
}
export function confirmBox(msg, okLabel = t('delete')) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.className = 'confirm';
    d.innerHTML = `<p>${esc(msg)}</p><div class="row"><button class="btn btn--ghost" value="no">${t('cancel')}</button><button class="btn btn--danger" value="yes">${esc(okLabel)}</button></div>`;
    document.body.append(d);
    d.addEventListener('click', e => { const v = e.target.closest('button')?.value; if (v) { d.close(); res(v === 'yes'); d.remove(); } });
    d.addEventListener('cancel', () => { res(false); d.remove(); });
    d.showModal();
    d.querySelector('[value=no]').focus();
  });
}

/* ----------------------------------------------------------------- drawer */
let openDrawer = null;
export function drawer({ title, body = '', footer = '', wide = false, onClose }) {
  closeDrawer();
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const el = document.createElement('aside');
  el.className = 'drawer' + (wide ? ' drawer--wide' : '');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'dr-title');
  el.innerHTML = `<div class="drawer__h"><h2 id="dr-title">${title}</h2><button class="icon-btn" type="button" data-close aria-label="${t('close')}">${ic('x')}</button></div>
    <div class="drawer__b">${body}</div>${footer ? `<div class="drawer__f">${footer}</div>` : ''}`;
  document.body.append(scrim, el);
  const ret = document.activeElement;
  el.getBoundingClientRect(); // commit the start position so the slide-in transition runs
  scrim.classList.add('on'); el.classList.add('on');
  const close = () => {
    el.classList.remove('on'); scrim.classList.remove('on');
    setTimeout(() => { el.remove(); scrim.remove(); }, 300);
    document.removeEventListener('keydown', key);
    openDrawer = null; onClose?.(); ret?.focus?.();
  };
  const key = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = [...el.querySelectorAll('button, [href], input, select, textarea')].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener('keydown', key);
  scrim.addEventListener('click', close);
  el.querySelector('[data-close]').addEventListener('click', close);
  setTimeout(() => (el.querySelector('.drawer__b input:not([type=hidden]), .drawer__b select, .drawer__b textarea') || el.querySelector('[data-close]')).focus(), 60);
  openDrawer = { el, close };
  return openDrawer;
}
export const closeDrawer = () => openDrawer?.close();

/* -------------------------------------------------------- form building */
export async function fieldHTML(f, value, resKey) {
  const id = `f-${f.name}`;
  const req = f.required ? ' <span class="req">*</span>' : '';
  const label = `${esc(L(f.label))}${req}`;
  const dir = f.dir ? ` dir="${f.dir}"` : '';
  const v = value ?? (f.default === 'today' ? today() : f.default ?? '');
  const full = ['textarea', 'image', 'file'].includes(f.type) ? ' full' : '';
  let input;
  switch (f.type) {
    case 'textarea': input = `<textarea class="textarea" id="${id}" name="${f.name}" rows="${f.rows || 4}"${dir}>${esc(v)}</textarea>`; break;
    case 'number': input = `<input class="input" id="${id}" name="${f.name}" type="number" step="any" value="${esc(v)}">`; break;
    case 'date': input = `<input class="input" id="${id}" name="${f.name}" type="date" value="${esc(String(v).slice(0, 10))}">`; break;
    case 'datetime': input = `<input class="input" id="${id}" name="${f.name}" type="datetime-local" value="${esc(String(v).replace(' ', 'T').slice(0, 16))}">`; break;
    case 'color': input = `<input class="input" id="${id}" name="${f.name}" type="color" value="${esc(v || '#c9a44c')}" style="padding:4px;height:40px">`; break;
    case 'password': input = `<input class="input" id="${id}" name="${f.name}" type="password" autocomplete="new-password" minlength="8">`; break;
    case 'multi': { const on = Array.isArray(v) ? v : String(v || '').split(','); return `<div class="field full" data-field="${f.name}"><span class="lbl">${label}</span><div style="display:flex;flex-wrap:wrap;gap:4px 18px">${f.options.map(o => `<label class="check"><input type="checkbox" data-multi="${f.name}" value="${esc(o.value)}" ${on.includes(o.value) ? 'checked' : ''}> ${esc(L(o))}</label>`).join('')}</div></div>`; }
    case 'bool': return `<div class="field"><label class="check"><input type="checkbox" name="${f.name}" ${Number(v) ? 'checked' : ''}> ${esc(L(f.label))}</label></div>`;
    case 'select': input = `<select class="select" id="${id}" name="${f.name}">${f.required ? '' : '<option value=""></option>'}${f.options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(L(o))}</option>`).join('')}</select>`; break;
    case 'ref': {
      const list = await lookup(f.lookup);
      input = `<select class="select" id="${id}" name="${f.name}"><option value=""></option>${list.map(o => `<option value="${esc(o.id)}" ${String(o.id) === String(v) ? 'selected' : ''}>${esc(pick(o, 'label'))}</option>`).join('')}</select>`;
      break;
    }
    case 'image': case 'file':
      input = `<div class="img-field" data-upload="${f.name}"><span class="prev" style="${f.type === 'image' && v ? `background-image:url('${esc(v)}')` : ''}">${f.type === 'file' && v ? '' : ''}</span>
        <input type="hidden" name="${f.name}" value="${esc(v)}">
        <label class="btn btn--ghost btn--sm">${ic('upload')} <span>${t('upload')}</span><input type="file" hidden accept="${f.type === 'image' ? 'image/*' : '.pdf,.doc,.docx,.ppt,.pptx,image/*'}"></label>
        <button type="button" class="btn btn--ghost btn--sm" data-clear ${v ? '' : 'hidden'}>${t('remove')}</button>
        ${f.type === 'file' && v ? `<a class="faint" href="${esc(v)}" target="_blank" rel="noopener">${esc(v.split('/').pop())}</a>` : ''}</div>`;
      break;
    default: input = `<input class="input" id="${id}" name="${f.name}" type="${f.inputType || 'text'}" value="${esc(v)}"${dir}${f.inputType === 'tel' || f.inputType === 'email' ? ' dir="ltr"' : ''}${f.auto ? ` placeholder="${tt('Filled in automatically', 'يُملأ تلقائياً')}"` : ''}>`;
  }
  return `<div class="field${full}" data-field="${f.name}"><label class="lbl" for="${id}">${label}</label>${input}<span class="field-err" data-err="${f.name}"></span></div>`;
}

export function bindUploads(root) {
  root.querySelectorAll('[data-upload]').forEach(box => {
    const hidden = box.querySelector('input[type=hidden]');
    const file = box.querySelector('input[type=file]');
    const clear = box.querySelector('[data-clear]');
    const prev = box.querySelector('.prev');
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      const span = box.querySelector('label span'); span.textContent = t('uploading');
      const fd = new FormData(); fd.append('file', file.files[0]);
      try {
        const r = await api('/upload', { method: 'POST', raw: fd });
        hidden.value = r.url; prev.style.backgroundImage = `url('${r.url}')`; clear.hidden = false;
      } catch (e) { toast(e.message === 'file_type_not_allowed' ? tt('Use an image, PDF, Word or PowerPoint file.', 'استخدم صورة أو ملف PDF أو Word أو PowerPoint.') : t('errSave'), true); }
      span.textContent = t('upload');
    });
    clear.addEventListener('click', () => { hidden.value = ''; prev.style.backgroundImage = ''; clear.hidden = true; });
  });
}

export function formValues(form, fields) {
  const out = {};
  for (const f of fields) {
    if (f.type === 'virtual') continue;
    if (f.type === 'multi') { out[f.name] = [...form.querySelectorAll(`[data-multi="${f.name}"]:checked`)].map(x => x.value); continue; }
    const el = form.elements[f.name];
    if (!el) continue;
    out[f.name] = f.type === 'bool' ? (el.checked ? 1 : 0) : el.value;
  }
  return out;
}
export function showFieldErrors(form, fields = []) {
  form.querySelectorAll('[data-err]').forEach(e => (e.textContent = ''));
  fields.forEach(n => { const e = form.querySelector(`[data-err="${n}"]`); if (e) e.textContent = t('required'); });
  form.querySelector(`[name="${fields[0]}"]`)?.focus();
}

/* ------------------------------------------- generic resource table view */
export async function resourceView(root, key, opts = {}) {
  const meta = state.meta.resources[key];
  if (!meta) { root.innerHTML = `<div class="empty">${t('errForbidden')}</div>`; return; }
  const q = { page: 1, size: 25, q: '', filters: {}, extra: {}, ...opts.query };
  const cols = meta.fields.filter(f => f.list && !(opts.hide || []).includes(f.name));
  const filters = meta.fields.filter(f => f.filter);
  const lookups = {};
  for (const f of [...cols, ...filters]) if (f.type === 'ref') lookups[f.name] = await lookup(f.lookup);

  root.innerHTML = `
    ${opts.noHead ? '' : `<div class="page-head"><div><h1>${esc(L(meta.label))}</h1>${opts.intro ? `<p>${opts.intro}</p>` : ''}</div>
      <div class="actions">${opts.actions || ''}${meta.canExport ? `<a class="btn btn--ghost" data-export href="#">${ic('download')}${t('export')}</a>` : ''}${meta.canCreate && !opts.noCreate ? `<button class="btn" data-new>${ic('plus')}${t('add')}</button>` : ''}</div></div>`}
    <div class="toolbar">
      <div class="search">${ic('search')}<input class="input" type="search" placeholder="${t('search')}" aria-label="${t('search')}" data-q></div>
      ${filters.map(f => `<select class="select" data-f="${f.name}" aria-label="${esc(L(f.label))}"><option value="">${esc(L(f.label))}: ${t('all')}</option>${(f.type === 'ref' ? lookups[f.name].map(o => [o.id, pick(o, 'label')]) : f.options.map(o => [o.value, L(o)])).map(([v, l]) => `<option value="${esc(v)}" ${String(q.filters[f.name] ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`).join('')}
      ${Object.entries(meta.filters || {}).map(([k, v]) => `<label class="check"><input type="checkbox" data-x="${k}" ${q.extra[k] ? 'checked' : ''}> ${esc(L(v))}</label>`).join('')}
    </div>
    <div data-body></div>`;

  const body = root.querySelector('[data-body]');
  const cell = (f, r) => {
    const v = r[f.name];
    if (opts.cells?.[f.name]) return opts.cells[f.name](r);
    if (f.type === 'image') return v ? `<img class="thumb" src="${esc(v)}" alt="" loading="lazy">` : `<span class="av">${esc(initials(r.full_name || r.name_en || r.name || r.title_en || ''))}</span>`;
    if (f.type === 'bool') return Number(v) ? `<span class="pill ok">${t('yes')}</span>` : `<span class="faint">–</span>`;
    if (f.type === 'select') return f.name === 'status' ? pill(v, optLabel(f.options, v)) : esc(optLabel(f.options, v));
    if (f.type === 'ref') return esc(f.display ? pick(r, f.display) ?? r[f.display] : lookupLabel(lookups[f.name], v));
    if (f.type === 'color') return `<span class="swatch" style="background:${esc(v)}"></span>`;
    if (f.format === 'low') return Number(v) ? `<span class="pill bad">${tt('Low', 'منخفض')}</span>` : `<span class="faint">–</span>`;
    if (f.format === 'money') return `<span class="money">${money(v)}</span>`;
    if (f.format === 'balance') return r.cancelled_at ? `<span class="pill">${tt('Cancelled', 'ملغاة')}</span>` : Number(v) > 0 ? `<span class="money" style="color:var(--bad)">${money(v)}</span>` : `<span class="pill ok">${tt('Paid', 'مسدد')}</span>`;
    if (f.format === 'datetime' || f.type === 'datetime') return `<span class="faint">${fmtDateTime(v)}</span>`;
    if (f.type === 'date') return fmtDate(v);
    if (f.i18n) return esc(pick(r, f.name));
    if (/^(\+?[\d ]{8,}|[A-Z]{2,5}\d{4}-\d+)$/.test(v ?? '')) return `<span dir="ltr" style="white-space:nowrap">${esc(v)}</span>`; // phones and serial numbers
    return esc(v ?? '');
  };
  async function load() {
    body.innerHTML = `<div class="empty">${t('loading')}</div>`;
    const p = new URLSearchParams({ page: q.page, size: q.size, q: q.q });
    for (const [k, v] of Object.entries(q.filters)) if (v !== '') p.set('f_' + k, v);
    for (const [k, v] of Object.entries(q.extra)) if (v) p.set('x_' + k, 1);
    const { rows, total } = await api(`/r/${key}?${p}`);
    root.querySelector('[data-export]')?.setAttribute('href', `/api/r/${key}/export.csv?${p}`);
    if (!rows.length) { body.innerHTML = `<div class="card empty">${ic(meta.icon)}<p>${q.q || Object.values(q.filters).some(Boolean) ? t('noMatch') : t('nothing')}</p>${meta.canCreate && !q.q && !opts.noCreate ? `<button class="btn" data-new>${ic('plus')}${t('add')}</button>` : ''}</div>`; return; }
    const pages = Math.ceil(total / q.size);
    body.innerHTML = `<div class="table-wrap"><table class="t"><thead><tr>${cols.map(f => `<th scope="col">${esc(L(f.label))}</th>`).join('')}${opts.rowActions ? '<th></th>' : ''}</tr></thead>
        <tbody>${rows.map(r => `<tr class="click" data-id="${r.id}" tabindex="0">${cols.map(f => `<td>${cell(f, r)}</td>`).join('')}${opts.rowActions ? `<td class="actions">${opts.rowActions(r)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    body.insertAdjacentHTML('beforeend', `<div class="pager"><span>${(q.page - 1) * q.size + 1}–${Math.min(total, q.page * q.size)} ${t('of')} ${total}</span>
      <div class="btns"><button class="btn btn--ghost btn--sm" data-pg="-1" ${q.page <= 1 ? 'disabled' : ''}>${t('prev')}</button><button class="btn btn--ghost btn--sm" data-pg="1" ${q.page >= pages ? 'disabled' : ''}>${t('next')}</button></div></div>`);
    body._rows = rows;
  }
  const openRow = async id => {
    const row = id ? body._rows?.find(r => String(r.id) === String(id)) ?? await api(`/r/${key}/${id}`) : null;
    if (opts.onOpen) return opts.onOpen(row, load);
    editForm(key, row, load, opts);
  };
  root.addEventListener('click', e => {
    if (e.target.closest('[data-new]')) return openRow(null);
    const pg = e.target.closest('[data-pg]'); if (pg) { q.page += +pg.dataset.pg; return load(); }
    if (e.target.closest('.actions [data-act]')) return; // handled by caller
    const tr = e.target.closest('[data-id]'); if (tr && body.contains(tr)) openRow(tr.dataset.id);
  });
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-id]')) openRow(e.target.dataset.id); });
  let timer;
  root.querySelector('[data-q]').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { q.q = e.target.value; q.page = 1; load(); }, 250); });
  root.querySelectorAll('[data-f]').forEach(s => s.addEventListener('change', () => { q.filters[s.dataset.f] = s.value; q.page = 1; load(); }));
  root.querySelectorAll('[data-x]').forEach(s => s.addEventListener('change', () => { q.extra[s.dataset.x] = s.checked; q.page = 1; load(); }));
  await load();
  return { reload: load, open: openRow };
}

export async function editForm(key, row, onSaved, opts = {}) {
  const meta = state.meta.resources[key];
  const may = row ? meta.canEdit : meta.canCreate;
  const fields = meta.fields.filter(f => f.type !== 'virtual' && !(opts.formHide || []).includes(f.name));
  const html = (await Promise.all(fields.map(f => fieldHTML(f, row?.[f.name] ?? opts.defaults?.[f.name], key)))).join('');
  const d = drawer({
    title: opts.title || (row ? `${may ? t('edit') + ': ' : ''}${esc(L(meta.label))}` : `${t('new')}: ${esc(L(meta.label))}`),
    body: `${opts.formTop ? opts.formTop(row) : ''}<form class="form-grid" novalidate>${html}</form>${opts.formBottom ? opts.formBottom(row) : ''}`,
    footer: may ? `<div>${row && meta.canDelete ? `<button class="btn btn--ghost" data-del style="color:var(--bad)">${t('delete')}</button>` : ''}</div><div style="display:flex;gap:8px"><button class="btn btn--ghost" data-close2>${t('cancel')}</button><button class="btn" data-save>${t('save')}</button></div>` : '',
  });
  const form = d.el.querySelector('form');
  bindUploads(form);
  if (!may) form.querySelectorAll('input, select, textarea').forEach(i => (i.disabled = true));
  opts.afterForm?.(d.el, row);
  d.el.querySelector('[data-close2]')?.addEventListener('click', () => d.close());
  form.addEventListener('submit', e => { e.preventDefault(); d.el.querySelector('[data-save]').click(); });
  d.el.querySelector('[data-save]')?.addEventListener('click', async ev => {
    const btn = ev.currentTarget; btn.disabled = true;
    try {
      const vals = formValues(form, fields);
      const r = row ? await api(`/r/${key}/${row.id}`, { method: 'PUT', body: vals }) : await api(`/r/${key}`, { method: 'POST', body: vals });
      toast(t('saved')); d.close();
      state.lookups = {}; // lists may have changed
      onSaved?.(r);
    } catch (e) {
      if (e.data?.fields) showFieldErrors(form, e.data.fields);
      toast(errText(e), true);
    } finally { btn.disabled = false; }
  });
  d.el.querySelector('[data-del]')?.addEventListener('click', async () => {
    if (!(await confirmBox(t('confirmDelete')))) return;
    try { await api(`/r/${key}/${row.id}`, { method: 'DELETE' }); toast(t('deleted')); d.close(); state.lookups = {}; onSaved?.(); }
    catch (e) { toast(errText(e), true); }
  });
  return d;
}

// The comma of the language on screen.
export const sep = () => (lang() === 'ar' ? '، ' : ', ');
