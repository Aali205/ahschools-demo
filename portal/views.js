// Everyday school screens. What each one shows follows can('…'); the server checks every request again.
import { sep,
  api, esc, L, pick, t, tt, ic, state, lookup, lookupLabel, fmtDate, fmtDateTime, money, pct, today, avatar, pill, optLabel, grade,
  toast, confirmBox, drawer, resourceView, editForm, fieldHTML, bindUploads, errText, lang, initials,
  can, isOwner, nm, roleName, stageName,
} from './core.js';
import { steps, ask, viewAs, access } from './owner.js';
import { clinic, counsel, gate, buses } from './care.js';

const $ = (root, s) => root.querySelector(s);
const opts = () => state.meta.options;
const periods = () => state.settings.periods || [1, 2, 3, 4, 5, 6, 7].map(p => ({ p }));
export const head = (title, sub = '', actions = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="actions">${actions}</div></div>`;
const charts = [];
export const destroyCharts = () => { while (charts.length) charts.pop().destroy(); };
function chart(canvas, cfg) {
  if (!window.Chart) return;
  const css = getComputedStyle(document.documentElement);
  Chart.defaults.font.family = css.getPropertyValue('--f-text');
  Chart.defaults.color = css.getPropertyValue('--muted').trim();
  Chart.defaults.borderColor = css.getPropertyValue('--line-2').trim();
  charts.push(new Chart(canvas, cfg));
}
const classSelect = async (name = 'class', value = '', mine = false) => {
  const list = await lookup(mine ? 'myClasses' : 'classes');
  return `<select class="select" data-${name} aria-label="${tt('Class', 'الشعبة')}">${list.map(c => `<option value="${c.id}" ${String(c.id) === String(value) ? 'selected' : ''}>${esc(pick(c, 'label'))}</option>`).join('')}</select>`;
};
const remember = (k, v) => { try { v === undefined ? (v = sessionStorage.getItem('ahs-' + k)) : sessionStorage.setItem('ahs-' + k, v); } catch {} return v; };

export const isFamily = (r = state.user.role) => r === 'parent' || r === 'student';

/* ================================================================== HOME */
// People with one job land straight on their tool; everyone else on what is waiting for them.
export async function home(root, ...a) {
  const tool = { nurse: clinic, counselor: counsel, canteen: canteenPos, gate, transport: buses }[state.user.role];
  const need = { nurse: 'clinic.view', counselor: 'counsel.view', canteen: 'canteen.sell', gate: 'pickup.scan', transport: 'transport.view' }[state.user.role];
  if (tool && can(need)) return tool(root, ...a);
  if (tool) return access(root);
  const d = await api('/overview');
  if (d.role === 'teacher') return teacherOverview(root, d);
  if (d.children) return parentOverview(root, d);
  if (d.role === 'supervisor') return supervisorOverview(root);
  return officeHome(root, d);
}
const hello = () => `${tt('Hello', 'أهلاً')} ${esc(state.user.name.replace(/^(Dr\.?|د\.)\s*/, '').split(' ')[0])}`;
const longDay = () => fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' });

function officeHome(root, d) {
  const k = d.kpis, f = d.fees, role = state.user.role;
  const waits = [['marks-approval', d.drafts?.length, tt('marks to approve', 'علامات بانتظار الاعتماد')], ['applications', k.newApplications, tt('admission applications', 'طلبات تسجيل')], ['documents', k.pendingDocuments, tt('document requests', 'طلبات وثائق')], ['transport', k.pendingTransport, tt('bus registrations', 'طلبات باص')], ['payments-check', k.pendingPayments, tt('transfers to check', 'حوالات للتحقق')], ['attendance', d.schoolDay ? d.unmarked?.length : null, tt('classes without attendance today', 'شعب بلا حضور اليوم')], ['users', d.neverIn?.length, tt('staff who never signed in', 'موظفون لم يدخلوا بعد')]].filter(x => x[1] != null);
  const byStage = d.perGrade && state.meta.stages.map(st => { const g = d.perGrade.filter(x => x.stage === st); return g.length && { stage: st, students: g.reduce((a, x) => a + x.n, 0), capacity: g.reduce((a, x) => a + (x.capacity || 0), 0), href: can('classes.view') ? '#/classes' : '', rows: g.length > 1 || d.perGrade.length > 4 ? null : null, grades: g }; }).filter(Boolean);
  const one = byStage?.length === 1 && byStage[0].grades;
  const sub = role === 'head' ? `${tt('Section', 'قسم')} ${(state.user.stages || []).map(stageName).join(sep())}${sep()}${longDay()}` : `${esc(pick(state.settings.school, 'name'))}${sep()}${longDay()}`;
  const max = f ? Math.max(1, ...d.monthly.map(m => m.total)) : 1;
  const card = (title, body, link = '') => `<section class="sec"><header><h2>${title}</h2>${link}</header><div class="card card__b" style="padding-block:6px">${body}</div></section>`;
  const att = d.todayAtt?.n ? card(`${tt('Attendance', 'الحضور')}${sep()}${fmtDate(d.lastDay, { weekday: 'long', day: 'numeric', month: 'long' })}`, `<dl class="facts four" style="padding:10px 0">${['present', 'late', 'absent', 'excused'].map(x => `<div><dt>${t(x)}</dt><dd style="font-size:1.4rem">${d.todayAtt[x]}</dd></div>`).join('')}</dl><div class="chart-box" style="height:170px"><canvas id="c-att"></canvas></div>${d.absentees.length ? `<div class="list">${d.absentees.slice(0, 6).map(a => `<div><div class="grow"><b>${esc(nm(a))}</b> <small>${esc(pick(a, 'label') || '')}</small></div><a href="tel:${esc(String(a.guardian_phone || '').replace(/\s/g, ''))}" dir="ltr"><small>${esc(a.guardian_phone || '')}</small></a></div>`).join('')}</div>` : ''}`) : '';
  root.innerHTML = `${head(hello(), sub)}
    ${waits.length && !f ? `<div class="wait">${waits.map(([h, n, l]) => `<a href="#/${h}" class="${n ? 'hot' : ''}"><b class="num">${n}</b><span>${l}</span></a>`).join('')}</div>` : ''}
    ${f ? `<div class="wait">${waits.map(([h, n, l]) => `<a href="#/${h}" class="${n ? 'hot' : ''}"><b class="num">${n}</b><span>${l}</span></a>`).join('')}<div><b class="num">${money(f.today)}</b><span>${tt('received today', 'قُبض اليوم')}</span></div><div><b class="num">${money(f.month)}</b><span>${tt('received this month', 'قُبض هذا الشهر')}</span></div><div><b class="num" style="color:var(--bad)">${money(f.overdue)}</b><span>${tt(`overdue, ${f.overdueStudents} students`, `متأخر على ${f.overdueStudents} طالب`)}</span></div><div><b class="num">${f.billed ? Math.round((f.collected / f.billed) * 100) : 0}%</b><span>${tt('of the year collected', 'محصّل من أقساط العام')}</span></div></div>` : ''}
    ${byStage && role !== 'accountant' ? `<section class="sec">${one ? `<div class="wait">${one.map(g => `<div><b class="num">${g.n}</b><span>${esc(pick(g, 'name'))}${sep()}${tt(`of ${g.capacity}`, `من ${g.capacity}`)}</span></div>`).join('')}</div>` : steps(byStage)}</section>` : ''}
    <div class="two"><div>
      ${d.drafts?.length ? card(tt('Marks waiting for approval', 'علامات بانتظار الاعتماد'), draftList(d.drafts), `<a href="#/marks-approval">${t('all')}</a>`) : ''}
      ${f ? card(tt('Most overdue', 'الأكثر تأخراً'), `<div class="list">${d.debtors.map(x => `<div><div class="grow"><b>${esc(nm(x))}</b> <small>${esc(pick(x, 'label') || '')}</small><br><small>${tt('since', 'منذ')} ${fmtDate(x.since)}${sep()}<span dir="ltr">${esc(x.guardian_phone || '')}</span></small></div><b class="money" style="color:var(--bad)">${money(x.due)}</b></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div>`) : ''}
      ${att}
      ${d.recentApplications?.length ? card(tt('Latest applications', 'أحدث طلبات التسجيل'), `<div class="list">${d.recentApplications.map(a => `<div><div class="grow"><b>${esc(tt(a.student_name, a.student_name_ar || a.student_name))}</b><br><small>${esc(pick(a, 'grade') || '')}${sep()}${fmtDateTime(a.created_at)}</small></div>${pill(a.status, optLabel(opts().appStatus, a.status))}</div>`).join('')}</div>`, `<a href="#/applications">${t('all')}</a>`) : ''}
    </div><div>
      ${f ? card(tt('Received each month', 'المقبوض كل شهر'), d.monthly.map(m => `<div class="hb"><span>${fmtDate(m.month + '-01', { month: 'long' })}</span><div class="bar"><i style="width:${(m.total / max) * 100}%"></i></div><b class="num">${(m.total / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })} ${tt('M', 'مليون')}</b></div>`).join('')) : ''}
      ${d.recentPayments?.length ? card(tt('Latest receipts', 'آخر الإيصالات'), `<div class="list">${d.recentPayments.map(p => `<div><div class="grow"><b>${esc(nm(p))}</b><br><small dir="ltr">${esc(p.receipt_no)}</small></div><b class="money">${money(p.amount)}</b></div>`).join('')}</div>`, `<a href="#/payments">${t('all')}</a>`) : ''}
      ${d.neverIn?.length ? card(tt('Never signed in', 'لم يدخلوا بعد'), `<div class="list">${d.neverIn.map(u => `<div><div class="grow"><b>${esc(u.name)}</b></div><small>${roleName(u.role)}</small></div>`).join('')}</div>`) : ''}
      ${d.announcements ? card(tt('Announcements', 'التعاميم'), `<div class="list">${d.announcements.map(a => `<div><div class="grow"><b>${esc(a.title)}</b><br><small>${esc(clip(a.body, 90))}</small></div></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div>`, `<a href="#/announcements">${t('all')}</a>`) : ''}
      ${card(tt('Coming up', 'قريباً'), eventsList(d.upcoming), `<a href="#/calendar">${tt('Calendar', 'التقويم')}</a>`)}
    </div></div>`;
  bindDrafts(root);
  const c = root.querySelector('#c-att');
  if (c) chart(c, { type: 'line', data: { labels: d.trend.map(x => fmtDate(x.date, { day: 'numeric', month: 'short' })), datasets: [{ data: d.trend.map(x => x.rate), borderColor: '#e3a624', borderWidth: 2.5, tension: 0.3, pointRadius: 0, pointHitRadius: 14 }] }, options: { maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => x.raw + '%' } } }, scales: { y: { suggestedMin: 85, max: 100, ticks: { callback: v => v + '%', maxTicksLimit: 4 } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 6 } } } } });
}

/* Marks entered by teachers and not yet shown to families. */
const draftList = l => `<div class="list">${l.map(a => `<div style="align-items:center"><div class="grow"><b>${esc(pick(a, 'subject'))}: ${esc(a.title)}</b><br><small>${esc(pick(a, 'label'))}${sep()}${tt(`${a.scored} of ${a.students} marked`, `رُصد ${a.scored} من ${a.students}`)}</small></div><a class="btn btn--ghost btn--sm" href="#/gradebook?class=${a.class_id}&subject=${a.subject_id}&term=${a.term}">${tt('Review', 'مراجعة')}</a><button class="btn btn--sm" data-pub="${a.id}">${tt('Publish', 'اعتماد ونشر')}</button></div>`).join('')}</div>`;
const publish = async (id, done) => { if (!(await confirmBox(tt('Publish these marks? Families will see them now.', 'اعتماد العلامات ونشرها؟ سيراها الأهل فوراً.'), tt('Publish', 'اعتماد ونشر')))) return; try { await api(`/assessments/${id}/publish`, { method: 'POST' }); toast(tt('Published', 'تم النشر')); done(); } catch (e) { toast(errText(e), true); } };
const bindDrafts = root => root.querySelectorAll('[data-pub]').forEach(b => b.addEventListener('click', () => publish(b.dataset.pub, () => dispatchEvent(new Event('hashchange')))));
export async function marksApproval(root) {
  const d = await api('/overview');
  root.innerHTML = `${head(tt('Approve marks', 'اعتماد العلامات'), tt('Families see marks only after they are approved.', 'لا يرى الأهل العلامة إلا بعد اعتمادها.'))}<div class="card card__b" style="padding-block:6px">${d.drafts?.length ? draftList(d.drafts) : `<p class="muted" style="margin:0;padding:12px 0">${tt('Nothing is waiting.', 'لا شيء بالانتظار.')}</p>`}</div>`;
  bindDrafts(root);
}

function kpi(icon, label, value, sub = '', hero = false, bar = null) {
  return `<div class="card kpi ${hero ? 'kpi--hero' : ''}"><span class="k-l">${ic(icon)}${label}</span><span class="k-v num">${value}</span>${bar != null ? `<div class="bar"><i style="width:${Math.min(100, bar)}%"></i></div>` : ''}<span class="k-s">${sub}</span></div>`;
}
const eventsList = list => list.length ? `<div class="list">${list.map(e => `<div><span class="av" style="border-radius:10px;flex-direction:column;line-height:1"><b style="font-size:14px">${new Date(e.start_date).getDate()}</b></span><div class="grow"><b>${esc(pick(e, 'title'))}</b><br><small>${fmtDate(e.start_date, { weekday: 'long', day: 'numeric', month: 'long' })}${e.location ? ' · ' + esc(e.location) : ''}</small></div>${pill(e.category === 'exam' ? 'rejected' : e.category === 'holiday' ? 'active' : 'new', optLabel(opts().eventCategory, e.category))}</div>`).join('')}</div>` : `<p class="muted">${tt('No upcoming events.', 'لا توجد فعاليات قادمة.')}</p>`;

// Shortens text at a word boundary and adds an ellipsis.
const clip = (s = '', n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n) > 0 ? s.lastIndexOf(' ', n) : n) + '…');

const VERB = {
  created: ['Added to', 'أضاف إلى'], updated: ['Changed', 'عدّل'], deleted: ['Deleted from', 'حذف من'], login: ['Signed in', 'سجّل الدخول'], attendance: ['Took attendance', 'سجّل الحضور'], grades: ['Entered marks', 'رصد علامات'], grades_corrected: ['Corrected published marks', 'صحّح علامات منشورة'], published: ['Published marks', 'نشر علامات'],
  application_received: ['New application', 'طلب تسجيل جديد'], enrolled: ['Enrolled a student', 'سجّل طالباً'], bulk_invoices: ['Issued invoices', 'أصدر فواتير'], approval_requested: ['Asked the owner', 'رفع طلباً إلى المالك'], approval_granted: ['Approved', 'وافق على'], approval_declined: ['Declined', 'رفض'], approval_direct: ["Owner's decision", 'قرار المالك'],
  canteen_sale: ['Canteen sale', 'بيع من المقصف'], case_opened: ['Opened a counselling case', 'فتح ملف إرشاد'], case_note: ['Added a counselling note', 'أضاف ملاحظة إرشاد'], case_updated: ['Updated a counselling case', 'حدّث ملف إرشاد'], case_closed: ['Closed a counselling case', 'أغلق ملف إرشاد'], case_open: ['Reopened a counselling case', 'أعاد فتح ملف إرشاد'], viewed_case: ['Opened a counselling file', 'اطّلع على ملف إرشاد'],
  clinic_visit: ['Recorded a clinic visit', 'سجّل زيارة عيادة'], health_notes: ['Changed health notes', 'عدّل الملاحظات الصحية'], viewed_health: ['Opened a health file', 'اطّلع على ملف صحي'], viewed: ["Opened a student's file", 'اطّلع على ملف طالب'], viewed_report: ['Opened a report card', 'اطّلع على جلاء'], viewed_proof: ['Opened a payment proof', 'اطّلع على إثبات دفع'],
  document_requested: ['Requested a document', 'طلب وثيقة'], document_approved: ['Approved a document', 'اعتمد وثيقة'], document_rejected: ['Declined a document', 'رفض وثيقة'], document_revoked: ['Withdrew a document', 'سحب وثيقة'], exported: ['Exported a list', 'صدّر قائمة'], password_reset: ['Reset a password', 'أعاد تعيين كلمة مرور'],
  payment_submitted: ['Sent a transfer', 'أرسل حوالة'], payment_confirmed: ['Confirmed a transfer', 'أكّد حوالة'], payment_rejected: ['Rejected a transfer', 'رفض حوالة'], permission_changed: ['Changed a permission', 'غيّر صلاحية'], permissions_reset: ['Restored the original permissions', 'أعاد الصلاحيات الأصلية'], pickup_handover: ['Handed over children', 'سلّم طلاباً عند البوابة'], pickup_person_added: ['Authorised a pickup person', 'أضاف مخوّلاً بالاستلام'], pickup_person_revoked: ['Removed a pickup person', 'ألغى مخوّلاً بالاستلام'],
  settings: ['Changed settings', 'عدّل الإعدادات'], signed_out_everyone: ['Signed everyone out', 'أخرج الجميع من الأجهزة'], staff_imported: ['Imported staff', 'استورد الكادر'], students_imported: ['Imported students', 'استورد الطلاب'], subscription_activated: ['Activated the subscription', 'فعّل الاشتراك'], system_locked: ['Locked the system', 'قفل النظام'], system_unlocked: ['Opened the system', 'فتح النظام'],
  transport_requested: ['Requested the bus', 'طلب التسجيل في الباص'], transport_approved: ['Approved a bus registration', 'اعتمد تسجيل باص'], transport_rejected: ['Declined a bus registration', 'رفض تسجيل باص'], trip_started: ['Started a bus trip', 'بدأ رحلة باص'], trip_ended: ['Ended a bus trip', 'أنهى رحلة باص'], trip_emergency: ['Bus emergency', 'بلاغ طارئ من الباص'], view_as: ['Looked at the system as', 'شاهد النظام بعين'], meeting_booked: ['Booked a meeting', 'حجز لقاء'],
};
export const actVerb = a => (VERB[a.action] ? tt(...VERB[a.action]) : a.action);
// Permission changes are stored as "role: +perm.key"; show the role's own name.
export const actDetail = a => a.action === 'login' ? (a.detail === 'app' ? tt('from the phone app', 'من تطبيق الجوال') : '') : String(a.detail || '').replace(/^([a-z]+)(?=: [+=-]|$)/, k => (state.meta.roles[k] ? roleName(k) : k)).replace(/^(discount|reverse_payment|cancel_invoice|delete_student)\b/, k => tt(...{ discount: ['discount', 'حسم'], reverse_payment: ['reversal', 'عكس إيصال'], cancel_invoice: ['cancellation', 'إلغاء فاتورة'], delete_student: ['file deletion', 'حذف ملف'] }[k])).replace(/ · /g, sep());
export function actText(a) {
  const ent = ['created', 'updated', 'deleted', 'exported'].includes(a.action) && state.meta.resources[a.entity] ? ' ' + L(state.meta.resources[a.entity].label) : '';
  return `${actVerb(a)}${ent}${a.detail ? ': ' + actDetail(a) : ''}`;
}

async function supervisorOverview(root) {
  const d = await api('/app/bus/me').catch(() => null), r = d?.routes?.[0] || d?.route;
  root.innerHTML = `${head(hello(), longDay())}<div class="card card__b"><h2>${r ? `${tt('Bus', 'باص')} ${esc(r.bus_no)}: ${esc(pick(r, 'name'))}` : tt('Your bus', 'باصك')}</h2><p>${tt('Run the trip, boarding and emergency alerts from the app on your phone.', 'الرحلة والصعود والنزول وبلاغ الطوارئ كلها من التطبيق على جوالك.')}</p><a class="btn" href="/ahschools-demo/app/">${ic('phone')}${tt('Open the app', 'فتح التطبيق')}</a></div>`;
}

function teacherOverview(root, d) {
  const per = Object.fromEntries(periods().map(p => [p.p, p]));
  root.innerHTML = `${head(hello(), longDay(), `<a class="btn" href="#/attendance">${ic('check')}${tt('Take attendance', 'تسجيل الحضور')}</a>`)}
    <div class="grid g-main" style="align-items:start">
      <div class="card"><div class="card__h"><h2>${tt('Today', 'اليوم')}</h2><a class="faint" href="#/timetable">${tt('Full week', 'الأسبوع كاملاً')}</a></div><div class="card__b">
        ${d.todaySchedule.length ? `<div class="list">${d.todaySchedule.map(s => `<div><span class="av" style="background:${esc(s.color)};color:#fff;border-radius:10px">${s.period}</span><div class="grow"><b>${esc(pick(s, 'name'))}</b><br><small>${esc(pick(s, 'label'))}${per[s.period]?.start ? ` · <span dir="ltr">${per[s.period].start} – ${per[s.period].end}</span>` : ''}</small></div><a class="btn btn--ghost btn--sm" href="#/attendance?class=${s.class_id}">${tt('Attendance', 'الحضور')}</a></div>`).join('')}</div>` : `<p class="muted">${tt('No lessons today. Enjoy the weekend!', 'لا حصص اليوم. عطلة سعيدة!')}</p>`}
      </div></div>
      <div style="display:grid;gap:18px;align-content:start">
        <div class="card kpi kpi--hero"><span class="k-l">${ic('check')}${tt('Attendance in my classes, 30 days', 'الحضور في شعبي، 30 يوماً')}</span><span class="k-v">${pct(d.kpis?.attendance30)}</span><div class="bar" style="background:rgba(255,255,255,.12)"><i style="width:${d.kpis?.attendance30 || 0}%"></i></div><span class="k-s">${d.classes.length} ${tt('classes', 'شعب')} · ${d.classes.reduce((a, c) => a + c.students, 0)} ${tt('students', 'طالب')}</span></div>
        <div class="card"><div class="card__h"><h2>${tt('Coming up', 'قريباً')}</h2><a class="faint" href="#/calendar">${tt('Calendar', 'التقويم')}</a></div><div class="card__b">${eventsList(d.upcoming)}</div></div>
      </div>
    </div>
    <h2 style="margin:26px 0 12px">${tt('My classes', 'شعبي')}</h2>
    <div class="grid g-4">${d.classes.map(c => `<div class="card kpi"><span class="k-l">${ic('layers')}${c.is_homeroom ? tt('Homeroom', 'مربي الصف') : tt('Subject class', 'شعبة مادة')}</span><span class="k-v" style="font-size:1.4rem">${esc(pick(c, 'label'))}</span>
      <span class="k-s">${c.students} ${tt('students', 'طالب')} · ${c.marked_today ? `<span class="pill ok">${tt('Marked today', 'سُجّل اليوم')}</span>` : `<span class="pill warn">${tt('Not marked today', 'لم يُسجّل اليوم')}</span>`}</span>
      <div style="display:flex;gap:6px;margin-top:6px"><a class="btn btn--ghost btn--sm" href="#/attendance?class=${c.id}">${tt('Attendance', 'الحضور')}</a><a class="btn btn--ghost btn--sm" href="#/gradebook?class=${c.id}">${tt('Marks', 'العلامات')}</a></div></div>`).join('')}</div>
    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><div class="card__h"><h2>${tt('Still to mark', 'بانتظار التصحيح')}</h2></div><div class="card__b"><div class="list">${d.toGrade.map(a => `<a href="#/gradebook?class=${a.class_id || ''}" style="text-decoration:none"><div class="grow"><b>${esc(a.title)}</b><br><small>${esc(pick(a, 'subject'))} · ${esc(pick(a, 'label'))}</small></div><span class="pill warn">${a.missing} ${tt('left', 'متبقي')}</span></a>`).join('') || `<p class="muted">${tt('All caught up.', 'لا شيء متأخر.')}</p>`}</div></div></div>
      <div class="card"><div class="card__h"><h2>${tt('Staff announcements', 'تعاميم الكادر')}</h2></div><div class="card__b"><div class="list">${d.announcements.map(a => `<div><div class="grow"><b>${esc(a.title)}</b><br><small>${esc(clip(a.body, 140))}</small></div></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div></div></div>
    </div>`;
}

function parentOverview(root, d) {
  root.innerHTML = `${head(`${tt('Welcome', 'أهلاً وسهلاً')}${sep()}${esc(state.user.name.split(' ')[0])}`, tt('Everything about your children, in one place.', 'كل ما يخص أبناءكم في مكان واحد.'))}
    <div class="grid g-2">${d.children.map(c => { const g = grade(c.average); return `<div class="card child-card">
      <div class="top">${avatar(c.first_name + ' ' + c.last_name, c.photo, 'lg')}<div><h2>${esc(lang() === 'ar' && c.name_ar ? c.name_ar : c.first_name + ' ' + c.last_name)}</h2><span class="muted">${esc(pick(c, 'label'))} · <span dir="ltr">${esc(c.student_no)}</span></span></div></div>
      <div class="stats"><div class="stat"><b>${pct(c.attendance30)}</b><span>${tt('Attendance, 30 days', 'الحضور، 30 يوماً')}</span></div><div class="stat"><b>${c.average == null ? '–' : pct(c.average)}</b><span>${tt('Average', 'المعدل')}${c.average == null ? '' : ' · ' + L(g)}</span></div>${c.balance == null ? '' : `<div class="stat"><b style="font-size:1rem;${c.balance > 0 ? 'color:var(--bad)' : ''}">${c.balance > 0 ? money(c.balance) : tt('Paid', 'مسدد')}</b><span>${tt('Fees balance', 'رصيد الأقساط')}</span></div>`}</div>
      <div><h3 style="margin-bottom:6px">${tt('Homework due', 'وظائف قادمة')}</h3><div class="list">${c.homework.map(h => `<div><div class="grow"><b>${esc(h.title)}</b><br><small>${esc(pick(h, 'subject'))}</small></div><small>${fmtDate(h.due_date, { weekday: 'short', day: 'numeric', month: 'short' })}</small></div>`).join('') || `<p class="muted">${tt('Nothing due.', 'لا وظائف قادمة.')}</p>`}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#/child/${c.id}">${tt('Open', 'افتح')} ${esc(lang() === 'ar' && c.name_ar ? c.name_ar.split(' ')[0] : c.first_name)}</a><a class="btn btn--ghost" href="#/child/${c.id}?tab=report">${tt('Report card', 'الجلاء')}</a></div>
    </div>`; }).join('') || `<div class="card empty">${ic('users')}<p>${tt('No children are linked to your account yet. Please contact the school office.', 'لا يوجد أبناء مرتبطون بحسابك بعد. يرجى التواصل مع إدارة المدرسة.')}</p></div>`}</div>
    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><div class="card__h"><h2>${tt('Announcements', 'التعاميم')}</h2><a class="faint" href="#/announcements">${tt('All', 'الكل')}</a></div><div class="card__b">${annList(d.announcements)}</div></div>
      <div class="card"><div class="card__h"><h2>${tt('Coming up', 'قريباً')}</h2></div><div class="card__b">${eventsList(d.upcoming)}</div></div>
    </div>`;
}
const annList = list => list.length ? `<div class="grid" style="gap:10px">${list.map(a => `<article class="ann ${a.pinned ? 'pinned' : ''}"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><div class="meta"><span>${fmtDateTime(a.created_at)}</span>${a.author_name ? `<span>${esc(a.author_name)}</span>` : ''}${a.label_en ? `<span>${esc(pick(a, 'label'))}</span>` : ''}</div></article>`).join('')}</div>` : `<p class="muted">${t('nothing')}</p>`;

/* ======================================================= ANNOUNCEMENTS */
export async function announcements(root) {
  if (isFamily()) {
    root.innerHTML = head(tt('Announcements', 'التعاميم'), tt('From the school and from your children\'s teachers.', 'من المدرسة ومن معلمي أبنائك.')) + annList(await api('/parent/announcements'));
    return;
  }
  const teacher = state.user.role === 'teacher', headOf = state.user.role === 'head';
  const hint = teacher ? tt('Your announcements go to the parents of the class you choose.', 'تصل تعاميمك إلى أهالي الشعبة التي تختارها.') : headOf ? tt('Write to your whole section or to one of its classes.', 'اكتب لقسمك كاملاً أو لشعبة منه.') : can('comms.post') ? tt('Choose who sees each one: everyone, parents, teachers, a section or one class.', 'اختر من يراه: الجميع أو الأهالي أو المعلمون أو قسم أو شعبة.') : '';
  await resourceView(root, 'announcements', { intro: hint, formHide: teacher ? ['audience', 'pinned', 'stage'] : [], defaults: headOf ? { audience: 'stage', stage: state.user.stages?.[0] } : {},
    afterForm: el => { const a = el.querySelector('[name=audience]'); if (!a) return; const sync = () => [['stage', 'stage'], ['class_id', 'class']].forEach(([f, v]) => { const x = el.querySelector(`[data-field="${f}"]`); if (x) x.hidden = a.value !== v; }); a.addEventListener('change', sync); sync(); } });
}

/* ============================================================ STUDENTS */
export async function students(root) {
  await resourceView(root, 'students', {
    intro: tt('Search by name, number or guardian. Open a student to see the file.', 'ابحث بالاسم أو الرقم أو ولي الأمر، واضغط على الطالب لفتح ملفه.'),
    onOpen: (row, reload) => row ? studentProfile(row.id, reload) : editForm('students', null, reload),
  });
}

export async function studentProfile(id, reload) {
  const p = await api(`/students/${id}/profile`), s = p.student, see = p.sees;
  const due = p.invoices.reduce((a, i) => a + i.amount - i.paid, 0), date = k => k === 'dob' || k === 'enrolled_on';
  const kpis = [see.attendance && [tt('Attendance, 30 days', 'الحضور، 30 يوماً'), pct(p.attendance30)], see.marks && [tt('Average', 'المعدل'), `${pct(p.average)} <small class="muted" style="font-size:13px;font-weight:400">${L(grade(p.average))}</small>`], see.finance && [tt('Balance due', 'المتبقي عليه'), money(due)]].filter(Boolean);
  const tabsList = [['info', tt('Details', 'البيانات')], see.attendance && ['att', tt('Attendance', 'الحضور')], see.marks && ['report', tt('Report card', 'الجلاء')], see.finance && ['fees', tt('Fees', 'الأقساط')], see.clinic && ['clinic', tt('Clinic', 'العيادة')]].filter(Boolean);
  const d = drawer({
    wide: true, title: esc(nm(s)),
    body: `<div class="who" style="margin-bottom:18px">${avatar(nm(s), s.photo, 'lg')}<div><b style="font-size:1.05rem">${esc(pick(s, 'label') || '')}</b><small><span dir="ltr">${esc(s.student_no)}</span> ${pill(s.status, optLabel(opts().studentStatus, s.status))}</small></div></div>
      ${s.medical_notes ? `<div class="alert bad" style="margin-bottom:16px">${esc(s.medical_notes)}</div>` : ''}
      ${kpis.length ? `<div class="wait" style="margin-bottom:16px">${kpis.map(([l, v]) => `<div><span>${l}</span><b style="font-size:1.25rem">${v}</b></div>`).join('')}</div>` : ''}
      <div class="tabs" role="tablist">${tabsList.map(([k, l], i) => `<button role="tab" data-tab="${k}" aria-selected="${i === 0}">${l}</button>`).join('')}</div><div data-pane></div>`,
    footer: see.edit ? `<button class="btn btn--ghost" data-delete style="color:var(--bad)">${tt('Delete file', 'حذف الملف')}</button><button class="btn" data-edit>${t('edit')}</button>` : '',
  });
  const pane = d.el.querySelector('[data-pane]');
  const tabs = {
    info: () => `<dl class="facts">${[['guardian_name', tt('Guardian', 'ولي الأمر')], ['guardian_phone', tt('Phone', 'هاتفه')], ['parent_email', tt('App account', 'حساب التطبيق')], ['dob', tt('Date of birth', 'تاريخ الميلاد')], ['address', tt('Address', 'العنوان')], ['enrolled_on', tt('Enrolled', 'تاريخ التسجيل')], ['notes', tt('Notes', 'ملاحظات')]].map(([k, l]) => `<div><dt>${l}</dt><dd ${k === 'guardian_phone' ? 'dir="ltr" style="text-align:start"' : ''}>${date(k) ? fmtDate(s[k]) : esc(s[k] || '–')}</dd></div>`).join('')}</dl>`,
    att: () => `<div class="att-summary" style="margin-bottom:12px">${['present', 'late', 'absent', 'excused'].map(st => pill(st, `${t(st)}: ${p.recentAttendance.filter(a => a.status === st).length}`)).join('')}</div><div class="heat" style="grid-template-columns:repeat(auto-fill,18px)">${[...p.recentAttendance].reverse().map(a => `<span class="c ${a.status}" title="${esc(a.date)}: ${t(a.status)}"></span>`).join('')}</div>`,
    report: () => `<div data-rc>${t('loading')}</div>`,
    fees: () => `<div class="table-wrap"><table class="t"><thead><tr><th>${tt('Invoice', 'الفاتورة')}</th><th>${tt('Due', 'الاستحقاق')}</th><th>${tt('Amount', 'المبلغ')}</th><th>${tt('Paid', 'المدفوع')}</th></tr></thead><tbody>${p.invoices.map(i => `<tr><td>${esc(i.title)}<br><small class="faint" dir="ltr">${esc(i.invoice_no)}</small></td><td>${fmtDate(i.due_date)}</td><td class="money">${money(i.amount)}${i.original_amount && !i.cancelled_at ? `<br><small class="muted">${tt('before discount', 'قبل الحسم')} ${money(i.original_amount)}</small>` : ''}</td><td>${i.cancelled_at ? pill('', tt('Cancelled', 'ملغاة')) : i.paid >= i.amount ? pill('active', tt('Paid', 'مسدد')) : `<span class="money">${money(i.paid)}</span>`}</td></tr>`).join('')}</tbody></table></div>
      <h3 style="margin:18px 0 6px">${tt('Receipts', 'الإيصالات')}</h3><div class="list">${p.payments.map(x => `<div><div class="grow"><b class="money">${money(x.amount)}</b> ${x.reversed_by ? pill('rejected', tt('Reversed', 'معكوس')) : x.reverses_id ? pill('rejected', tt('Reversal', 'عكس')) : ''}<br><small>${esc(x.title)}</small></div><small><span dir="ltr">${esc(x.receipt_no || '')}</span><br>${fmtDate(x.paid_on)}</small></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div>`,
    clinic: () => `<div class="list">${p.clinic.map(v => `<div><div class="grow"><b>${esc(v.complaint)}</b>${v.action ? `<br><small>${esc(v.action)}</small>` : ''}</div><small>${fmtDateTime(v.at)}</small></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div>`,
  };
  const show = async k => {
    d.el.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k));
    pane.innerHTML = tabs[k]();
    if (k === 'report') renderReport(pane.querySelector('[data-rc]'), s.id, 1, true);
  };
  d.el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
  show('info');
  d.el.querySelector('[data-edit]')?.addEventListener('click', () => editForm('students', s, () => { reload?.(); }));
  d.el.querySelector('[data-delete]')?.addEventListener('click', () => ask('delete_student', s.id, { who: nm(s), onDone: reload }));
}

/* ======================================================== REPORT CARD */
export async function renderReport(el, studentId, term = 1, compact = false) {
  const r = await api(`/students/${studentId}/report?term=${term}`);
  const s = r.student, st = r.settings.school || {};
  const att = r.attendance;
  el.innerHTML = `${compact ? '' : `<div class="no-print" style="display:flex;gap:8px;margin-bottom:14px"><select class="select" data-term style="width:auto">${opts().term.map(o => `<option value="${o.value}" ${o.value == term ? 'selected' : ''}>${L(o)}</option>`).join('')}</select><button class="btn btn--navy" onclick="print()">${ic('print')}${tt('Print', 'طباعة')}</button></div>`}
    <article class="report">
      <header><img src="${esc(state.settings.school?.logo || '/ahschools-demo/img/mark.svg')}" alt=""><div><h2>${esc(pick(st, 'name'))}</h2><p style="margin:2px 0 0;color:#6b7489">${tt('Student report', 'جلاء الطالب')} · ${esc(r.settings.academic_year?.name || '')} · ${optLabel(opts().term, r.term)}</p></div></header>
      <div class="meta"><div><span>${tt('Student', 'الطالب')}</span><b>${esc(nm(s))}</b></div><div><span>${tt('Class', 'الشعبة')}</span><b>${esc(pick(s, 'label'))}</b><br><span dir="ltr">${esc(s.student_no)}</span></div><div><span>${tt('Homeroom teacher', 'مربي الصف')}</span><b>${esc(pick(s, 'homeroom') || '–')}</b></div></div>
      <table><thead><tr><th>${tt('Subject', 'المادة')}</th><th>${tt('Teacher', 'المعلم')}</th><th>${tt('Average', 'المعدل')}</th><th>${tt('Level', 'التقدير')}</th></tr></thead>
      <tbody>${r.subjects.map(x => { const g = grade(x.avg); return `<tr><td><span class="swatch" style="background:${esc(x.color)};margin-inline-end:8px"></span>${esc(pick(x, 'name'))}</td><td>${esc(pick(x, 'teacher') || '')}</td><td class="num"><b>${x.avg == null ? '–' : x.avg + '%'}</b></td><td>${x.avg == null ? `<span style="color:#8a93a6">${tt('Not assessed yet', 'لم يُقيَّم بعد')}</span>` : L(g)}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><th colspan="2">${tt('Overall average', 'المعدل العام')}</th><th class="num">${r.overall == null ? '–' : r.overall + '%'}</th><th>${L(grade(r.overall))}</th></tr></tfoot></table>
      <p style="margin-top:18px;font-size:14px"><b>${tt('Attendance this year', 'الحضور هذا العام')}:</b> ${att.present || 0} ${tt('present', 'حضور')}, ${att.late || 0} ${tt('late', 'تأخير')}, ${att.absent || 0} ${tt('absent', 'غياب')}, ${att.excused || 0} ${tt('excused', 'بعذر')} ${tt('out of', 'من أصل')} ${att.days || 0} ${tt('school days', 'يوم دوام')}.</p>
      <div class="sig"><div>${tt('Homeroom teacher', 'مربي الصف')}</div><div>${esc(pick(st, 'director') || tt('School director', 'مدير المدرسة'))}</div><div>${tt('Parent', 'ولي الأمر')}</div></div>
    </article>`;
  el.querySelector('[data-term]')?.addEventListener('change', e => renderReport(el, studentId, e.target.value, compact));
}

export async function reports(root, params) {
  const cls = params.get('class') || remember('class') || (await lookup(state.user.role === 'teacher' ? 'myClasses' : 'classes'))[0]?.id;
  root.innerHTML = `${head(tt('Report cards', 'الجلاءات'), tt('Averages are weighted by each assessment\'s weight. Pick a student to preview and print.', 'تُحسب المعدلات حسب وزن كل تقييم. اختر طالباً للمعاينة والطباعة.'))}
    <div class="toolbar no-print">${await classSelect('class', cls, state.user.role === 'teacher')}<select class="select" data-student aria-label="${tt('Student', 'الطالب')}"></select></div><div data-rc></div>`;
  const stSel = $(root, '[data-student]');
  const loadClass = async c => {
    remember('class', c);
    const { rows } = await api(`/r/students?f_class_id=${c}&size=100`);
    stSel.innerHTML = rows.map(s => `<option value="${s.id}">${esc(lang() === 'ar' && s.name_ar ? s.name_ar : s.full_name)}</option>`).join('');
    const want = params.get('student');
    if (want && rows.some(r => String(r.id) === want)) stSel.value = want;
    if (rows.length) renderReport($(root, '[data-rc]'), stSel.value);
    else $(root, '[data-rc]').innerHTML = `<div class="card empty">${t('nothing')}</div>`;
  };
  if (params.get('student')) {
    const s = await api(`/r/students/${params.get('student')}`).catch(() => null);
    if (s?.class_id) $(root, '[data-class]').value = s.class_id;
  }
  $(root, '[data-class]').addEventListener('change', e => loadClass(e.target.value));
  stSel.addEventListener('change', () => renderReport($(root, '[data-rc]'), stSel.value));
  loadClass($(root, '[data-class]').value);
}

/* ========================================================== ATTENDANCE */
export async function attendance(root, params) {
  const mine = state.user.role === 'teacher';
  const list = await lookup(mine ? 'myClasses' : 'classes');
  if (!list.length) { root.innerHTML = head(tt('Attendance', 'الحضور')) + `<div class="card empty">${tt('You have no classes assigned yet.', 'لا توجد شعب مسندة إليك بعد.')}</div>`; return; }
  let cls = params.get('class') || remember('class') || list[0].id;
  if (!list.some(c => String(c.id) === String(cls))) cls = list[0].id;
  let date = params.get('date') || today();
  root.innerHTML = `${head(tt('Attendance', 'الحضور'), can('attendance.take') ? tt('Everyone starts as present. Change the exceptions, then save.', 'يبدأ الجميع حاضرين. غيّر الاستثناءات ثم احفظ.') : tt('The last 30 days.', 'آخر 30 يوماً.'))}
    <div class="tabs" role="tablist"><button role="tab" data-mode="take" aria-selected="true">${tt('Take attendance', 'تسجيل الحضور')}</button><button role="tab" data-mode="report" aria-selected="false">${tt('Monthly register', 'السجل الشهري')}</button></div>
    <div class="toolbar">${await classSelect('class', cls, mine)}<input class="input" type="date" data-date value="${date}" max="${today()}" style="width:auto"></div>
    <div data-body></div>`;
  const body = $(root, '[data-body]');
  let mode = can('attendance.take') ? 'take' : 'report';
  if (mode === 'report') root.querySelector('.tabs').remove();
  const statuses = ['present', 'late', 'absent', 'excused'];
  async function take() {
    const roster = await api(`/attendance?class_id=${cls}&date=${date}`);
    const marked = roster.some(r => r.status);
    const recs = new Map(roster.map(r => [r.id, { status: r.status || 'present', note: r.note || '' }]));
    const counts = () => statuses.map(s => pill(s, `${t(s)}: ${[...recs.values()].filter(r => r.status === s).length}`)).join('');
    body.innerHTML = `<div class="card" style="padding:14px 16px;margin-bottom:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
        <div class="att-summary" data-counts>${counts()}</div>
        <div style="display:flex;gap:8px">${marked ? `<span class="pill ok">${tt('Already saved for this day', 'محفوظ لهذا اليوم')}</span>` : ''}<button class="btn btn--ghost btn--sm" data-all>${tt('Mark everyone present', 'تحديد الجميع حاضرين')}</button></div></div>
      <div class="roster">${roster.map(r => `<div class="roster-row" data-sid="${r.id}"><div class="who">${avatar(r.first_name + ' ' + r.last_name, r.photo)}<div><b>${esc(lang() === 'ar' && r.name_ar ? r.name_ar : r.first_name + ' ' + r.last_name)}</b><small dir="ltr">${esc(r.student_no)}</small></div></div>
        <div class="seg" role="group" aria-label="${esc(r.first_name)}">${statuses.map(s => `<button type="button" data-s="${s}" aria-pressed="${recs.get(r.id).status === s}">${t(s)}</button>`).join('')}</div></div>`).join('')}</div>
      <div style="position:sticky;bottom:12px;display:flex;justify-content:flex-end;margin-top:14px"><button class="btn" data-save style="box-shadow:var(--shadow)">${ic('check')}${tt('Save attendance', 'حفظ الحضور')}</button></div>`;
    body.onclick = async e => {
      const b = e.target.closest('.seg button');
      if (b) {
        const sid = +b.closest('[data-sid]').dataset.sid;
        recs.get(sid).status = b.dataset.s;
        b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
        $(body, '[data-counts]').innerHTML = counts();
      }
      if (e.target.closest('[data-all]')) { recs.forEach(r => (r.status = 'present')); body.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === 'present')); $(body, '[data-counts]').innerHTML = counts(); }
      if (e.target.closest('[data-save]')) {
        try {
          await api('/attendance', { method: 'POST', body: { class_id: cls, date, records: [...recs].map(([student_id, r]) => ({ student_id, ...r })) } });
          toast(tt('Attendance saved', 'تم حفظ الحضور'));
          take();
        } catch (err) { toast(errText(err), true); }
      }
    };
  }
  async function report() {
    const to = date, from = new Date(new Date(date).getTime() - 30 * 864e5).toISOString().slice(0, 10);
    const r = await api(`/attendance/report?class_id=${cls}&from=${from}&to=${to}`);
    const mk = new Map(r.marks.map(m => [m.student_id + '|' + m.date, m.status]));
    body.innerHTML = `<div class="table-wrap"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th>${r.days.map(d => `<th style="padding:10px 2px;text-align:center" title="${d}">${new Date(d).getDate()}</th>`).join('')}<th>${t('present')}</th><th>${t('absent')}</th><th>${t('late')}</th></tr></thead>
      <tbody>${r.students.map(s => `<tr><td style="white-space:nowrap">${esc(lang() === 'ar' && s.name_ar ? s.name_ar : s.first_name + ' ' + s.last_name)}</td>${r.days.map(d => `<td style="padding:4px 2px"><span class="heat"><span class="c ${mk.get(s.id + '|' + d) || ''}" title="${d}: ${t(mk.get(s.id + '|' + d) || '')}"></span></span></td>`).join('')}<td class="num">${s.present || 0}</td><td class="num" style="color:var(--bad)">${s.absent || 0}</td><td class="num">${s.late || 0}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const render = () => (mode === 'take' ? take() : report());
  $(root, '[data-class]').addEventListener('change', e => { cls = e.target.value; remember('class', cls); render(); });
  $(root, '[data-date]').addEventListener('change', e => { date = e.target.value || today(); render(); });
  root.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; root.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-selected', x === b)); render(); }));
  render();
}

/* =========================================================== GRADEBOOK */
export async function gradebook(root, params) {
  const mine = state.user.role === 'teacher';
  const classes = await lookup(mine ? 'myClasses' : 'classes');
  if (!classes.length) { root.innerHTML = head(tt('Gradebook', 'دفتر العلامات')) + `<div class="card empty">${tt('You have no classes assigned yet.', 'لا توجد شعب مسندة إليك بعد.')}</div>`; return; }
  let cls = params.get('class') || remember('class') || classes[0].id;
  if (!classes.some(c => String(c.id) === String(cls))) cls = classes[0].id;
  let term = +params.get('term') || 1, subject = null, wanted = params.get('subject');
  root.innerHTML = `${head(tt('Gradebook', 'دفتر العلامات'), can('marks.enter') ? tt('Type marks straight into the table. Changed cells turn gold until you save.', 'اكتب العلامات مباشرة في الجدول. تتلوّن الخانات المعدّلة حتى تحفظ.') : tt('Teachers enter the marks.', 'المعلمون يرصدون العلامات.'), can('marks.enter') ? `<button class="btn btn--ghost" data-newa>${ic('plus')}${tt('New assessment', 'تقييم جديد')}</button><button class="btn" data-save>${ic('check')}${t('save')}</button>` : '')}
    <div class="toolbar">${await classSelect('class', cls, mine)}<select class="select" data-subject aria-label="${tt('Subject', 'المادة')}"></select><select class="select" data-term aria-label="${tt('Term', 'الفصل')}">${opts().term.map(o => `<option value="${o.value}">${L(o)}</option>`).join('')}</select></div>
    <div data-body></div>`;
  const body = $(root, '[data-body]');
  const subSel = $(root, '[data-subject]');
  async function loadSubjects() {
    const { rows } = await api(`/r/class_subjects?f_class_id=${cls}&size=50`).catch(() => ({ rows: null }));
    const subs = (rows || []).filter(r => !mine || r.teacher_id === state.user.staff_id).map(r => ({ id: r.subject_id, label: pick(r, 'subject_name') }));
    subSel.innerHTML = subs.map(s => `<option value="${s.id}">${esc(s.label)}</option>`).join('');
    subject = subs.some(x => String(x.id) === wanted) ? wanted : subs[0]?.id; wanted = null; if (subject) subSel.value = subject;
  }
  const dirty = new Map();
  async function load() {
    dirty.clear();
    if (!subject) { body.innerHTML = `<div class="card empty">${t('nothing')}</div>`; return; }
    const g = await api(`/gradebook?class_id=${cls}&subject_id=${subject}&term=${term}`);
    const sc = new Map(g.scores.map(s => [s.assessment_id + '|' + s.student_id, s.score]));
    if (!g.assessments.length) { body.innerHTML = `<div class="card empty">${ic('award')}<p>${tt('No assessments yet for this subject and term.', 'لا توجد تقييمات لهذه المادة والفصل بعد.')}</p>${g.canEnter ? `<button class="btn" data-newa>${ic('plus')}${tt('New assessment', 'تقييم جديد')}</button>` : ''}</div>`; return; }
    const avg = sid => {
      let w = 0, s = 0;
      for (const a of g.assessments) { const v = dirty.get(a.id + '|' + sid) ?? sc.get(a.id + '|' + sid); if (v !== '' && v != null) { s += (v / a.max_score) * 100 * a.weight; w += a.weight; } }
      return w ? Math.round((s / w) * 10) / 10 : null;
    };
    body.innerHTML = `<div class="table-wrap gb"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th>${g.assessments.map(a => `<th style="text-align:center"><button class="btn btn--ghost btn--sm" data-ea="${a.id}" style="min-height:0;padding:2px 8px;border:0">${esc(a.title)}</button><small>${fmtDate(a.date, { day: 'numeric', month: 'short' })}  /${a.max_score} ×${a.weight}</small>${a.published ? pill('active', tt('Published', 'منشور')) : g.canPublish && g.scores.some(x => x.assessment_id === a.id && x.score != null) ? `<button class="btn btn--sm" data-publish="${a.id}">${tt('Publish', 'اعتماد ونشر')}</button>` : pill('late', tt('Draft', 'مسودة'))}</th>`).join('')}<th>${tt('Average', 'المعدل')}</th></tr></thead>
      <tbody>${g.students.map(s => `<tr><td style="white-space:nowrap">${esc(lang() === 'ar' && s.name_ar ? s.name_ar : s.first_name + ' ' + s.last_name)}</td>${g.assessments.map(a => `<td style="text-align:center"><input inputmode="decimal" aria-label="${esc(a.title)}, ${esc(s.first_name)}" data-a="${a.id}" data-s="${s.id}" data-max="${a.max_score}" ${g.canEnter && (!a.published || g.canPublish) ? '' : 'disabled'} value="${sc.get(a.id + '|' + s.id) ?? ''}"></td>`).join('')}<td class="avg" data-avg="${s.id}">${pct(avg(s.id))}</td></tr>`).join('')}</tbody></table></div>`;
    body.oninput = e => {
      const i = e.target.closest('input[data-a]'); if (!i) return;
      let v = i.value.trim().replace(',', '.');
      if (v !== '' && (isNaN(v) || +v < 0 || +v > +i.dataset.max)) { i.style.borderColor = 'var(--bad)'; return; }
      i.style.borderColor = '';
      dirty.set(i.dataset.a + '|' + i.dataset.s, v === '' ? '' : +v);
      i.classList.add('dirty');
      $(body, `[data-avg="${i.dataset.s}"]`).textContent = pct(avg(+i.dataset.s));
    };
    body.onkeydown = e => { // Enter moves down the column like a spreadsheet
      const i = e.target.closest('input[data-a]'); if (!i || e.key !== 'Enter') return;
      e.preventDefault();
      const all = [...body.querySelectorAll(`input[data-a="${i.dataset.a}"]`)];
      all[all.indexOf(i) + 1]?.focus();
    };
  }
  async function save() {
    if (!dirty.size) { toast(tt('No changes to save', 'لا تغييرات للحفظ')); return; }
    const byA = new Map();
    for (const [k, v] of dirty) { const [a, s] = k.split('|'); if (!byA.has(a)) byA.set(a, []); byA.get(a).push({ student_id: +s, score: v }); }
    try {
      for (const [a, scores] of byA) await api('/scores', { method: 'POST', body: { assessment_id: +a, scores } });
      toast(tt('Marks saved', 'تم حفظ العلامات')); load();
    } catch (e) { toast(errText(e), true); }
  }
  const newAssessment = row => editForm('assessments', row, () => load(), { defaults: { class_id: cls, subject_id: subject, term, date: today() } });
  root.addEventListener('click', async e => {
    if (e.target.closest('[data-newa]')) newAssessment(null);
    if (e.target.closest('[data-save]')) save();
    const pb = e.target.closest('[data-publish]'); if (pb) publish(pb.dataset.publish, load);
    const ea = e.target.closest('[data-ea]'); if (ea && can('marks.enter')) newAssessment(await api(`/r/assessments/${ea.dataset.ea}`));
  });
  $(root, '[data-class]').addEventListener('change', async e => { cls = e.target.value; remember('class', cls); await loadSubjects(); load(); });
  subSel.addEventListener('change', () => { subject = subSel.value; load(); });
  $(root, '[data-term]').value = term;
  $(root, '[data-term]').addEventListener('change', e => { term = +e.target.value; load(); });
  await loadSubjects(); load();
}

/* =========================================================== TIMETABLE */
export async function timetable(root, params, forClass = null) {
  const role = state.user.role;
  const admin = can('timetable.edit');
  let cls = forClass || params.get('class') || remember('class');
  if (role !== 'teacher' && !forClass && !cls) cls = (await lookup('classes'))[0]?.id;
  root.innerHTML = forClass ? '<div data-body></div>' : `${head(role === 'teacher' ? tt('My timetable', 'برنامجي الأسبوعي') : tt('Timetable', 'برنامج الدوام'), admin ? tt('Click any period to set the subject, teacher and room. Teacher double-bookings are flagged.', 'اضغط أي حصة لتحديد المادة والمعلم والغرفة. يتم التنبيه عند تعارض المعلم.') : '', `<button class="btn btn--ghost" onclick="print()">${ic('print')}${tt('Print', 'طباعة')}</button>`)}
    ${role !== 'teacher' && !forClass ? `<div class="toolbar">${await classSelect('class', cls)}</div>` : ''}<div data-body></div>`;
  if ($(root, '[data-class]')) cls = $(root, '[data-class]').value;
  const body = $(root, '[data-body]');
  const days = t('days');
  const per = periods();
  const dow = new Date().getDay();
  async function load() {
    const rows = await api(role === 'teacher' && !forClass ? '/timetable' : `/timetable?class_id=${cls}`);
    const at = new Map(rows.map(r => [r.day + '|' + r.period, r]));
    body.innerHTML = `<div class="card" style="padding:12px"><div class="tt-wrap"><table class="tt"><thead><tr><th class="p"></th>${days.map((d, i) => `<th scope="col" style="${i === dow ? 'color:var(--accent-text)' : ''}">${d}</th>`).join('')}</tr></thead>
      <tbody>${per.map(p => `<tr><th class="p" scope="row">${tt('Period', 'الحصة')} ${p.p}${p.start ? `<small dir="ltr">${p.start} – ${p.end}</small>` : ''}</th>${days.map((_, d) => { const c = at.get(d + '|' + p.p); return `<td class="${c ? 'filled' : ''} ${admin ? 'edit' : ''}" ${c ? `style="--c:${esc(c.color)}"` : ''} data-d="${d}" data-p="${p.p}" ${admin ? 'tabindex="0" role="button"' : ''}>${c ? `<b>${esc(pick(c, 'name'))}</b><small>${esc(role === 'teacher' && !forClass ? pick({ label_en: c.class_en, label_ar: c.class_ar }, 'label') : pick({ n_en: c.teacher_en, n_ar: c.teacher_ar }, 'n') || '')}${c.room ? ' · ' + esc(c.room) : ''}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    if (admin) {
      const open = async td => {
        const cur = at.get(td.dataset.d + '|' + td.dataset.p);
        const subs = await lookup('subjects'), staff = await lookup('staff');
        const dr = drawer({
          title: `${days[td.dataset.d]} · ${tt('Period', 'الحصة')} ${td.dataset.p}`,
          body: `<form class="form-grid"><label class="lbl full">${tt('Subject', 'المادة')}<select class="select" name="subject_id"><option value="">${tt('Free period', 'حصة فراغ')}</option>${subs.map(s => `<option value="${s.id}" ${cur?.subject_id === s.id ? 'selected' : ''}>${esc(pick(s, 'label'))}</option>`).join('')}</select></label>
            <label class="lbl full">${tt('Teacher', 'المعلم')}<select class="select" name="teacher_id"><option value=""></option>${staff.map(s => `<option value="${s.id}" ${cur?.teacher_id === s.id ? 'selected' : ''}>${esc(pick(s, 'label'))}</option>`).join('')}</select></label>
            <label class="lbl full">${tt('Room', 'الغرفة')}<input class="input" name="room" value="${esc(cur?.room || '')}"></label></form>`,
          footer: `<span></span><button class="btn" data-ok>${t('save')}</button>`,
        });
        dr.el.querySelector('[data-ok]').addEventListener('click', async () => {
          const f = dr.el.querySelector('form');
          const r = await api('/timetable', { method: 'PUT', body: { class_id: cls, day: +td.dataset.d, period: +td.dataset.p, subject_id: f.subject_id.value || null, teacher_id: f.teacher_id.value || null, room: f.room.value } });
          dr.close();
          r.clash ? toast(tt(`Saved, but this teacher also teaches ${r.clash} at this time.`, `تم الحفظ، لكن هذا المعلم لديه حصة مع ${r.clash} في الوقت نفسه.`), true) : toast(t('saved'));
          load();
        });
      };
      body.onclick = e => { const td = e.target.closest('td.edit'); if (td) open(td); };
      body.onkeydown = e => { const td = e.target.closest('td.edit'); if (td && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(td); } };
    }
  }
  $(root, '[data-class]')?.addEventListener('change', e => { cls = e.target.value; remember('class', cls); load(); });
  load();
}

/* ========================================================= ADMISSIONS */
export async function applications(root) {
  let mode = remember('appmode') || 'board';
  root.innerHTML = `${head(tt('Admissions', 'طلبات التسجيل'), tt('Move each application along as you call, meet and accept families.', 'انقل كل طلب إلى مرحلته مع كل اتصال ولقاء وقبول.'),
      `<button class="btn btn--ghost" data-mode>${ic(mode === 'board' ? 'menu' : 'grid')}${mode === 'board' ? tt('List view', 'عرض قائمة') : tt('Board view', 'عرض لوحة')}</button>${can('admissions.edit') ? `<button class="btn" data-new>${ic('plus')}${t('add')}</button>` : ''}`)}<div data-body></div>`;
  const body = $(root, '[data-body]');
  const open = row => editForm('applications', row, load, {
    formTop: r => r && can('admissions.edit') ? `<div class="card" style="padding:14px;margin-bottom:16px;display:grid;gap:10px"><div style="display:flex;flex-wrap:wrap;gap:6px">${opts().appStatus.filter(s => s.value !== 'enrolled').map(s => `<button type="button" class="btn btn--ghost btn--sm" data-st="${s.value}" ${r.status === s.value ? 'style="border-color:var(--gold-500)"' : ''}>${L(s)}</button>`).join('')}</div>
      ${r.status !== 'enrolled' && can('admissions.enroll') ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="muted" style="font-size:13px">${tt('Accepted? Create the student record:', 'مقبول؟ أنشئ سجل الطالب:')}</span><span data-enroll-slot></span><button type="button" class="btn btn--navy btn--sm" data-enroll>${tt('Enrol as student', 'تسجيل كطالب')}</button></div>` : pill('enrolled', tt('Enrolled', 'مسجّل'))}
      <a class="btn btn--ghost btn--sm" style="justify-self:start" href="tel:${esc(String(r.phone).replace(/\s/g, ''))}" dir="ltr">${ic('clock')} ${esc(r.phone)}</a></div>` : '',
    afterForm: async (el, r) => {
      if (!r) return;
      const slot = el.querySelector('[data-enroll-slot]');
      if (slot) {
        const cl = await lookup('classes');
        slot.innerHTML = `<select class="select" style="width:auto;min-height:32px" data-enroll-class>${cl.map(c => `<option value="${c.id}">${esc(pick(c, 'label'))}</option>`).join('')}</select>`;
        const g = (await lookup('grades')).find(x => x.code === r.grade_code);
        const match = cl.find(c => c.label_en.startsWith(g?.label_en + ' ·'));
        if (match) slot.querySelector('select').value = match.id;
      }
      el.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', async () => {
        await api(`/r/applications/${r.id}`, { method: 'PUT', body: { status: b.dataset.st } });
        toast(t('saved')); el.querySelector('[data-close]').click(); load();
      }));
      el.querySelector('[data-enroll]')?.addEventListener('click', async () => {
        let res; try { res = await api(`/applications/${r.id}/enroll`, { method: 'POST', body: { class_id: el.querySelector('[data-enroll-class]')?.value } }); } catch (e) { toast(errText(e), true); return; }
        toast(tt('Student created', 'تم إنشاء سجل الطالب'));
        el.querySelector('[data-close]').click(); state.lookups = {};
        location.hash = '#/students'; setTimeout(() => studentProfile(res.student_id), 400);
      });
    },
  });
  async function load() {
    if (mode === 'list') { await resourceView(body, 'applications', { noHead: true, onOpen: row => open(row) }); return; }
    const { rows } = await api('/r/applications?size=300');
    const cols = opts().appStatus;
    body.innerHTML = `<div class="kanban">${cols.map(c => { const items = rows.filter(r => r.status === c.value); return `<section class="col"><h3><span>${pill(c.value, L(c))}</span><span class="faint">${items.length}</span></h3>
      ${items.map(r => `<div class="it" tabindex="0" data-id="${r.id}"><b>${esc(r.student_name)}</b><span class="muted">${esc(pick(r, 'grade_name'))}</span><br><small class="faint">${esc(r.parent_name)} · ${fmtDate(r.created_at)}</small>${r.interview_at ? `<br><small style="color:var(--accent-text)">${ic('clock', 'width="12" style="display:inline;vertical-align:-2px"')} ${fmtDateTime(r.interview_at)}</small>` : ''}</div>`).join('')}</section>`; }).join('')}</div>`;
    body._rows = rows;
  }
  body.addEventListener('click', e => { const it = e.target.closest('.it'); if (it) open(body._rows.find(r => r.id == it.dataset.id)); });
  body.addEventListener('keydown', e => { const it = e.target.closest('.it'); if (it && e.key === 'Enter') open(body._rows.find(r => r.id == it.dataset.id)); });
  $(root, '[data-new]')?.addEventListener('click', () => open(null));
  $(root, '[data-mode]').addEventListener('click', () => { mode = mode === 'board' ? 'list' : 'board'; remember('appmode', mode); applications(root); });
  load();
}

/* ================================================================ FEES */
export async function invoices(root) {
  const view = await resourceView(root, 'invoices', {
    intro: can('finance.collect') ? tt('Record a payment from any unpaid row, or bill a whole class at once.', 'سجّل دفعة من أي فاتورة غير مسددة، أو أصدر فواتير لشعبة كاملة.') : '',
    actions: !can('finance.invoice') ? '' : `<button class="btn btn--ghost" data-bulk>${ic('layers')}${tt('Bill a class', 'فوترة شعبة')}</button>`,
    rowActions: r => (r.balance > 0 ? `${can('finance.collect') ? `<button class="btn btn--sm" data-act="pay" data-inv="${r.id}">${tt('Receive', 'قبض')}</button> ` : ''}${can('finance.request', 'approvals.decide') ? `<button class="btn btn--ghost btn--sm" data-act="discount" data-inv="${r.id}">${tt('Discount', 'حسم')}</button>${r.paid ? '' : ` <button class="btn btn--ghost btn--sm" data-act="cancel_invoice" data-inv="${r.id}">${t('cancel')}</button>`}` : ''}` : ''),
  });
  root.addEventListener('click', async e => {
    const pay = e.target.closest('[data-act="pay"]');
    if (pay) {
      e.stopPropagation();
      const inv = await api(`/r/invoices/${pay.dataset.inv}`);
      editForm('payments', null, () => view.reload(), { defaults: { invoice_id: inv.id, amount: inv.balance, paid_on: today() }, formTop: () => `<div class="card" style="padding:14px;margin-bottom:16px"><b>${esc(tt(inv.student_name, inv.student_name_ar))}</b><br><span class="muted">${esc(inv.title)} · ${tt('Balance', 'المتبقي')}: ${money(inv.balance)}</span></div>` });
    }
    const dec = e.target.closest('[data-act=discount], [data-act=cancel_invoice]');
    if (dec) { const inv = await api(`/r/invoices/${dec.dataset.inv}`); ask(dec.dataset.act, inv.id, { who: `${tt(inv.student_name, inv.student_name_ar)}${sep()}${inv.title}`, max: inv.balance, onDone: () => view.reload() }); }
    if (e.target.closest('[data-bulk]')) {
      const grades = await lookup('grades'), classes = await lookup('classes');
      const d = drawer({
        title: tt('Bill a class or grade', 'فوترة شعبة أو صف'),
        body: `<form class="form-grid"><label class="lbl">${tt('Grade', 'الصف')}<select class="select" name="grade_id"><option value="">${tt('All grades', 'كل الصفوف')}</option>${grades.map(g => `<option value="${g.id}">${esc(pick(g, 'label'))}</option>`).join('')}</select></label>
          <label class="lbl">${tt('Or one class', 'أو شعبة واحدة')}<select class="select" name="class_id"><option value=""></option>${classes.map(c => `<option value="${c.id}">${esc(pick(c, 'label'))}</option>`).join('')}</select></label>
          <label class="lbl full">${tt('Description', 'البيان')} <span class="req">*</span><input class="input" name="title" placeholder="${tt('e.g. Tuition · instalment 3', 'مثال: القسط الثالث')}"></label>
          <label class="lbl">${tt('Amount per student', 'المبلغ لكل طالب')} <span class="req">*</span><input class="input" name="amount" type="number" min="1"></label>
          <label class="lbl">${tt('Due date', 'تاريخ الاستحقاق')}<input class="input" name="due_date" type="date"></label></form>`,
        footer: `<span></span><button class="btn" data-go>${tt('Create invoices', 'إنشاء الفواتير')}</button>`,
      });
      d.el.querySelector('[data-go]').addEventListener('click', async () => {
        const f = d.el.querySelector('form');
        try {
          const r = await api('/invoices/bulk', { method: 'POST', body: Object.fromEntries(new FormData(f)) });
          toast(tt(`${r.count} invoices created`, `تم إنشاء ${r.count} فاتورة`)); d.close(); view.reload();
        } catch (err) { toast(tt('Add a description and an amount.', 'أدخل البيان والمبلغ.'), true); }
      });
    }
  });
}

export async function payments(root) {
  const view = await resourceView(root, 'payments', { noCreate: true, intro: tt('Receipts are never deleted. A mistake is corrected with a reversal the owner approves.', 'الإيصال لا يُحذف. يُصحَّح الخطأ بعكس الإيصال بعد موافقة المالك.'),
    rowActions: r => (r.reverses_id ? pill('rejected', tt('Reversal', 'عكس')) : r.reversed_by ? pill('rejected', tt('Reversed', 'معكوس')) : can('finance.request', 'approvals.decide') ? `<button class="btn btn--ghost btn--sm" data-act="rev" data-id2="${r.id}" data-who="${esc(r.receipt_no)}${sep()}${esc(money(r.amount))}">${tt('Reverse', 'عكس')}</button>` : '') });
  root.addEventListener('click', e => { const b = e.target.closest('[data-act=rev]'); if (b) ask('reverse_payment', +b.dataset.id2, { who: b.dataset.who, onDone: () => view.reload() }); });
}
export async function users(root) {
  const own = isOwner();
  await resourceView(root, 'users', { intro: own ? tt('You alone appoint the admin, the director and other owners.', 'أنت وحدك تعيّن الأدمن والمدير والمالكين الشركاء.') : tt('Leadership accounts belong to the owner.', 'حسابات القيادة من صلاحية المالك.'),
    cells: { role: r => `${esc(roleName(r.role))}${r.stages ? ` <small class="muted">${r.stages.split(',').map(stageName).join(sep())}</small>` : ''}${Number(r.custom_perms) ? ` <span class="pill info">${tt('personal permissions', 'صلاحيات خاصة')}</span>` : ''}` },
    rowActions: !own ? null : r => (r.role === 'owner' ? '' : `${['parent', 'student'].includes(r.role) ? '' : `<a class="btn btn--ghost btn--sm" data-act="p" href="#/permissions?person=${r.id}">${tt('Permissions', 'الصلاحيات')}</a> `}<button class="icon-btn" style="display:inline-grid;width:32px;height:32px" data-act="as" data-uid="${r.id}" aria-label="${tt('See the system as this person', 'شاهد النظام بعينه')}" title="${tt('See the system as this person', 'شاهد النظام بعينه')}">${ic('eye')}</button>`),
    afterForm: el => { const f = el.querySelector('[name=role]'); const sync = () => [['stages', 'head'], ['student_id', 'student']].forEach(([n, r]) => { const x = el.querySelector(`[data-field="${n}"]`); if (x) x.hidden = f.value !== r; }); f.addEventListener('change', sync); sync(); } });
  root.addEventListener('click', e => { const b = e.target.closest('[data-act=as]'); if (b) viewAs(+b.dataset.uid); });
}
export const activity = root => resourceView(root, 'activity', { intro: tt('Every sign-in, change, decision, and every time staff open a child’s file.', 'كل دخول وتعديل وقرار، وكل مرة يفتح فيها موظف ملف طالب.'), onOpen: () => {}, cells: { action: r => esc(actVerb(r)), detail: r => esc(actDetail(r)), entity: r => esc(state.meta.resources[r.entity] ? L(state.meta.resources[r.entity].label) : '') } });

/* ============================================================ CALENDAR */
export async function calendar(root) {
  let cur = new Date(); cur.setDate(1);
  const admin = can('events.edit');
  root.innerHTML = `${head(tt('Calendar', 'التقويم'), '', `<button class="icon-btn" data-m="-1" aria-label="${t('prev')}">${ic(lang() === 'ar' ? 'arrowR' : 'arrowL')}</button><button class="btn btn--ghost" data-m="0">${tt('Today', 'اليوم')}</button><button class="icon-btn" data-m="1" aria-label="${t('next')}">${ic(lang() === 'ar' ? 'arrowL' : 'arrowR')}</button>${admin ? `<button class="btn" data-add>${ic('plus')}${tt('Add event', 'إضافة فعالية')}</button>` : ''}`)}
    <h2 data-title style="margin-bottom:12px"></h2><div data-body></div>`;
  const body = $(root, '[data-body]');
  async function load() {
    const y = cur.getFullYear(), m = cur.getMonth();
    const first = new Date(y, m, 1), start = new Date(first); start.setDate(1 - first.getDay());
    const end = new Date(start); end.setDate(start.getDate() + 41);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const evs = await api(`/calendar?from=${iso(start)}&to=${iso(end)}`);
    $(root, '[data-title]').textContent = first.toLocaleDateString(lang() === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' });
    const names = [...Array(7)].map((_, i) => new Date(2026, 1, i + 1).toLocaleDateString(lang() === 'ar' ? 'ar-SY' : 'en-GB', { weekday: 'short' }));
    let html = names.map(n => `<div class="dh">${n}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = iso(d);
      const list = evs.filter(e => e.start_date.slice(0, 10) <= k && (e.end_date || e.start_date).slice(0, 10) >= k);
      html += `<div class="d ${d.getMonth() !== m ? 'out' : ''} ${k === today() ? 'today' : ''}" data-day="${k}"><span class="n">${d.getDate()}</span>${list.map(e => `<button type="button" class="ev ${esc(e.category)}" data-ev="${e.id}" style="border:0;text-align:start;cursor:pointer" title="${esc(pick(e, 'title'))}">${esc(pick(e, 'title'))}</button>`).join('')}</div>`;
    }
    body.innerHTML = `<div class="cal">${html}</div>`;
    body._evs = evs;
  }
  root.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]');
    if (m) { if (m.dataset.m === '0') { cur = new Date(); cur.setDate(1); } else cur.setMonth(cur.getMonth() + +m.dataset.m); load(); }
    const ev = e.target.closest('[data-ev]');
    if (ev) {
      const x = body._evs.find(v => v.id == ev.dataset.ev);
      if (admin) editForm('events', x, load);
      else drawer({ title: esc(pick(x, 'title')), body: `<p>${fmtDate(x.start_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${x.location ? ' · ' + esc(x.location) : ''}</p><p class="muted">${esc(pick(x, 'description') || '')}</p>` });
      return;
    }
    if (admin && e.target.closest('[data-add]')) editForm('events', null, load, { defaults: { start_date: today() + 'T09:00' } });
    const day = e.target.closest('.d[data-day]');
    if (admin && day && !ev) editForm('events', null, load, { defaults: { start_date: day.dataset.day + 'T09:00' } });
  });
  load();
}

/* ============================================================== PARENT */
export async function child(root, params, id) {
  const kid = (state.children || []).find(c => String(c.id) === String(id));
  if (!kid) { root.innerHTML = `<div class="card empty">${t('errForbidden')}</div>`; return; }
  const p = await api(`/students/${id}/profile`);
  const tab = params.get('tab') || 'overview';
  const name = lang() === 'ar' && kid.name_ar ? kid.name_ar : `${kid.first_name} ${kid.last_name}`;
  root.innerHTML = `<div class="page-head"><div class="who">${avatar(name, kid.photo, 'lg')}<div><h1>${esc(name)}</h1><p>${esc(pick(p.student, 'label'))} · <span dir="ltr">${esc(kid.student_no)}</span></p></div></div></div>
    <div class="tabs" role="tablist">${[['overview', tt('Overview', 'نظرة عامة')], ['report', tt('Report card', 'الجلاء')], ['attendance', tt('Attendance', 'الحضور')], ['homework', tt('Homework', 'الوظائف')], ['timetable', tt('Timetable', 'البرنامج')], ['fees', tt('Fees', 'الأقساط')]].map(([k, l]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
    <div data-pane></div>`;
  const pane = $(root, '[data-pane]');
  const hw = h => `<div class="list">${h.map(x => `<div><span class="av" style="border-radius:10px">${ic('clipboard', 'width="16"')}</span><div class="grow"><b>${esc(x.title)}</b><br><small>${esc(pick(x, 'subject'))}${x.description ? ' · ' + esc(x.description) : ''}</small>${x.attachment ? `<br><a class="faint" href="${esc(x.attachment)}" target="_blank" rel="noopener">${tt('Attachment', 'مرفق')}</a>` : ''}</div><small ${x.due_date >= today() ? 'style="color:var(--accent-text)"' : ''}>${fmtDate(x.due_date, { weekday: 'short', day: 'numeric', month: 'short' })}</small></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div>`;
  const balance = p.invoices.reduce((a, i) => a + i.amount - i.paid, 0);
  const panes = {
    overview: () => `<div class="grid g-3"><div class="card kpi"><span class="k-l">${ic('check')}${tt('Attendance, 30 days', 'الحضور، 30 يوماً')}</span><span class="k-v">${pct(p.attendance30)}</span><div class="bar"><i style="width:${p.attendance30 || 0}%"></i></div></div>
      <div class="card kpi"><span class="k-l">${ic('award')}${tt('Average mark', 'المعدل')}</span><span class="k-v">${pct(p.average)}</span><span class="k-s">${L(grade(p.average))}</span></div>
      <div class="card kpi"><span class="k-l">${ic('wallet')}${tt('Fees balance', 'رصيد الأقساط')}</span><span class="k-v" style="font-size:1.4rem;${balance > 0 ? 'color:var(--bad)' : ''}">${balance > 0 ? money(balance) : tt('All paid', 'مسدد بالكامل')}</span></div></div>
      <div class="card" style="margin-top:18px"><div class="card__h"><h2>${tt('Homework', 'الوظائف')}</h2></div><div class="card__b">${hw(p.homework.filter(h => h.due_date >= today()))}</div></div>`,
    report: () => '<div data-rc></div>',
    attendance: () => `<div class="card card__b"><div class="att-summary" style="margin-bottom:14px">${['present', 'late', 'absent', 'excused'].map(s => pill(s, `${t(s)}: ${p.recentAttendance.filter(a => a.status === s).length}`)).join('')}</div>
      <div class="list">${p.recentAttendance.slice(0, 30).map(a => `<div><div class="grow">${fmtDate(a.date, { weekday: 'long', day: 'numeric', month: 'long' })}</div>${pill(a.status, t(a.status))}</div>`).join('')}</div></div>`,
    homework: () => `<div class="card card__b">${hw(p.homework)}</div>`,
    timetable: () => '<div data-tt></div>',
    fees: () => `<div class="table-wrap"><table class="t"><thead><tr><th>${tt('Invoice', 'الفاتورة')}</th><th>${tt('Due', 'الاستحقاق')}</th><th>${tt('Amount', 'المبلغ')}</th><th>${tt('Paid', 'المدفوع')}</th><th>${tt('Status', 'الحالة')}</th></tr></thead><tbody>${p.invoices.map(i => `<tr><td>${esc(i.title)}<br><small class="faint" dir="ltr">${esc(i.invoice_no)}</small></td><td>${fmtDate(i.due_date)}</td><td class="money">${money(i.amount)}</td><td class="money">${money(i.paid)}</td><td>${i.paid >= i.amount ? pill('active', tt('Paid', 'مسدد')) : i.due_date < today() ? pill('rejected', tt('Overdue', 'متأخر')) : pill('new', tt('Upcoming', 'قادم'))}</td></tr>`).join('')}</tbody></table></div>
      <h2 style="margin:22px 0 10px">${tt('Receipts', 'الإيصالات')}</h2><div class="card card__b"><div class="list">${p.payments.map(x => `<div><div class="grow"><b class="money">${money(x.amount)}</b><br><small>${esc(x.title)} · ${optLabel(opts().payMethod, x.method)}</small></div><small dir="ltr">${esc(x.receipt_no || '')}<br>${fmtDate(x.paid_on)}</small></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div></div>
      <p class="muted" style="margin-top:14px;font-size:13px">${tt('Pay at the school office. Your receipt appears here the same day.', 'يتم الدفع في مكتب المدرسة، ويظهر الإيصال هنا في اليوم نفسه.')}</p>`,
  };
  const show = k => {
    root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === k));
    pane.innerHTML = panes[k]();
    if (k === 'report') renderReport($(pane, '[data-rc]'), id);
    if (k === 'timetable') timetable($(pane, '[data-tt]'), new URLSearchParams(), p.student.class_id);
  };
  root.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', `#/child/${id}?tab=${b.dataset.t}`); show(b.dataset.t); }));
  show(tab);
}

/* ============================================================ SETTINGS */
export async function settings(root) {
  const s = await api('/settings');
  const c = s.contact || {}, sc = s.school || {}, ad = s.admissions || {}, ay = s.academic_year || {}, so = s.social || {}, pay = s.payments || {}, tr = s.transport || {};
  const f = (name, label, value, attrs = '') => `<label class="lbl">${label}<input class="input" name="${name}" value="${esc(value ?? '')}" ${attrs}></label>`;
  root.innerHTML = `${head(tt('Settings', 'الإعدادات'), tt('Used on report cards, documents and in the family app.', 'تظهر على الجلاءات والوثائق وفي تطبيق الأهالي.'), `<button class="btn" data-save>${ic('check')}${t('save')}</button>`)}
    <form class="grid g-2" data-form>
      <div class="card card__b"><h2 style="margin-bottom:14px">${tt('School', 'المدرسة')}</h2><div class="form-grid">
        ${f('school.name_en', tt('Name (English)', 'الاسم (إنكليزي)'), sc.name_en)}${f('school.name_ar', tt('Name (Arabic)', 'الاسم (عربي)'), sc.name_ar, 'dir="rtl"')}
        ${f('school.motto_en', tt('Motto (English)', 'الشعار (إنكليزي)'), sc.motto_en)}${f('school.motto_ar', tt('Motto (Arabic)', 'الشعار (عربي)'), sc.motto_ar, 'dir="rtl"')}
        ${f('school.director_en', tt('Director (English)', 'المدير (إنكليزي)'), sc.director_en)}${f('school.director_ar', tt('Director (Arabic)', 'المدير (عربي)'), sc.director_ar, 'dir="rtl"')}
        ${f('school.code', tt('Code before student numbers', 'الرمز قبل رقم الطالب'), sc.code, 'dir="ltr"')}<label class="lbl">${tt('School logo', 'شعار المدرسة')}<span style="display:flex;gap:10px;align-items:center"><img data-logo src="${esc(sc.logo || '/ahschools-demo/img/mark.svg')}" alt="" width="44" height="44" style="object-fit:contain"><input type="hidden" name="school.logo" value="${esc(sc.logo || '')}"><input class="input" type="file" accept="image/*" data-logofile style="padding:8px"></span></label>${f('academic_year.name', tt('Academic year', 'العام الدراسي'), ay.name)}${f('academic_year.currency', tt('Currency', 'العملة'), ay.currency)}
      </div></div>
      <div class="card card__b"><h2 style="margin-bottom:14px">${tt('Contact', 'التواصل')}</h2><div class="form-grid">
        ${f('contact.phones.0', tt('Mobile 1', 'جوال 1'), c.phones?.[0], 'dir="ltr"')}${f('contact.phones.1', tt('Mobile 2', 'جوال 2'), c.phones?.[1], 'dir="ltr"')}
        ${f('contact.landline', tt('Landline', 'هاتف أرضي'), c.landline, 'dir="ltr"')}${f('contact.whatsapp', 'WhatsApp', c.whatsapp, 'dir="ltr"')}
        ${f('contact.email', tt('Email', 'البريد'), c.email, 'dir="ltr" type="email"')}${f('contact.hours_en', tt('Hours (English)', 'الدوام (إنكليزي)'), c.hours_en)}
        ${f('contact.address_en', tt('Address (English)', 'العنوان (إنكليزي)'), c.address_en)}${f('contact.address_ar', tt('Address (Arabic)', 'العنوان (عربي)'), c.address_ar, 'dir="rtl"')}
        ${f('contact.hours_ar', tt('Hours (Arabic)', 'الدوام (عربي)'), c.hours_ar, 'dir="rtl"')}<span></span>
        ${f('contact.lat', tt('Map latitude', 'خط العرض'), c.lat, 'type="number" step="any"')}${f('contact.lng', tt('Map longitude', 'خط الطول'), c.lng, 'type="number" step="any"')}
      </div></div>
      <div class="card card__b"><h2 style="margin-bottom:14px">${tt('Admissions', 'التسجيل')}</h2><div class="form-grid">
        <label class="check full"><input type="checkbox" name="admissions.open" ${ad.open ? 'checked' : ''}> ${tt('Admissions are open', 'التسجيل مفتوح')}</label>
        ${f('admissions.year', tt('Year', 'العام'), ad.year)}<span></span>
        <label class="lbl full">${tt('Note (English)', 'ملاحظة (إنكليزي)')}<input class="input" name="admissions.note_en" value="${esc(ad.note_en || '')}"></label>
        <label class="lbl full">${tt('Note (Arabic)', 'ملاحظة (عربي)')}<input class="input" dir="rtl" name="admissions.note_ar" value="${esc(ad.note_ar || '')}"></label>
      </div></div>
      ${isOwner() ? `<div class="card card__b" style="border:2px solid var(--gold-500)"><h2 style="margin-bottom:6px">${tt('Where families pay', 'الحساب الذي يدفع إليه الأهالي')}</h2><p class="muted" style="margin-bottom:14px;font-size:13px">${tt('Only you can change this. Leave a method empty to hide it.', 'لا يستطيع تغييره غيرك. اترك الطريقة فارغة لإخفائها.')}</p><div class="form-grid">
        ${f('payments.bank_name', tt('Bank', 'المصرف'), pay.bank_name)}${f('payments.account_name', tt('Account holder', 'اسم صاحب الحساب'), pay.account_name)}
        ${f('payments.bank_account', tt('Account number', 'رقم الحساب'), pay.bank_account, 'dir="ltr"')}${f('payments.iban', 'IBAN', pay.iban, 'dir="ltr"')}
        ${f('payments.wallet_name', tt('E-wallet (e.g. Syriatel Cash)', 'المحفظة الإلكترونية (مثل سيريتل كاش)'), pay.wallet_name)}${f('payments.wallet_number', tt('Wallet number', 'رقم المحفظة'), pay.wallet_number, 'dir="ltr"')}
      </div></div>` : ''}
      <div class="card card__b"><h2 style="margin-bottom:14px">${tt('School bus prices', 'أسعار المواصلات')}</h2><div class="form-grid">
        ${f('transport.monthly', tt('Monthly', 'شهري'), tr.monthly, 'type="number" step="any"')}${f('transport.term', tt('Per term', 'فصلي'), tr.term, 'type="number" step="any"')}
        ${f('transport.yearly', tt('Yearly', 'سنوي'), tr.yearly, 'type="number" step="any"')}<span></span>
      </div></div>
      <div class="card card__b"><h2 style="margin-bottom:14px">${tt('Social media', 'وسائل التواصل')}</h2><div class="form-grid">
        <label class="lbl full">Facebook<input class="input" dir="ltr" name="social.facebook" value="${esc(so.facebook || '')}"></label>
        <label class="lbl full">Instagram<input class="input" dir="ltr" name="social.instagram" value="${esc(so.instagram || '')}"></label>
      </div>
      ${s.demo ? `<div class="demo-box" style="margin-top:18px">${tt('This installation contains demo students, marks and fees. Before going live, reset it with', 'يحتوي هذا النظام على بيانات تجريبية للطلاب والعلامات والأقساط. قبل الإطلاق أعد ضبطه بالأمر')} <code dir="ltr">npm run reset:empty</code>.</div>` : ''}</div>
    </form>`;
  $(root, '[data-logofile]').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    try { const { url } = await api('/upload', { method: 'POST', raw: fd }); $(root, '[data-logo]').src = url; $(root, '[name="school.logo"]').value = url; toast(tt('Uploaded. Press save to use it.', 'تم الرفع. اضغط حفظ لاعتماده.')); } catch (err) { toast(errText(err), true); }
  });
  $(root, '[data-save]').addEventListener('click', async () => {
    const out = { school: { ...sc }, contact: { ...c, phones: [...(c.phones || [])] }, admissions: { ...ad }, academic_year: { ...ay }, social: { ...so }, transport: { ...tr }, ...(isOwner() ? { payments: { ...pay } } : {}) };
    root.querySelectorAll('[data-form] [name]').forEach(el => {
      const path = el.name.split('.');
      let o = out; while (path.length > 1) { const k = path.shift(); o = o[k]; }
      o[path[0]] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? null : +el.value) : el.value;
    });
    out.contact.phones = out.contact.phones.filter(Boolean);
    try { await api('/settings', { method: 'PUT', body: out }); } catch (e) { toast(errText(e), true); return; }
    state.settings = { ...state.settings, ...out };
    toast(t('saved'));
  });
}

/* ============================================================= ACCOUNT */
export async function account(root) {
  root.innerHTML = `${head(tt('My account', 'حسابي'), esc(state.user.email))}
    ${isFamily() ? '' : `<p><a class="btn btn--ghost" href="#/access">${ic('shield')}${tt('My permissions', 'صلاحياتي')}</a></p>`}<div class="card card__b" style="max-width:520px"><h2 style="margin-bottom:14px">${tt('Change password', 'تغيير كلمة المرور')}</h2>
    <form class="form-grid" data-pw><label class="lbl full">${tt('Current password', 'كلمة المرور الحالية')}<input class="input" type="password" name="current" autocomplete="current-password" required></label>
    <label class="lbl full">${tt('New password (at least 8 characters)', 'كلمة المرور الجديدة (8 أحرف على الأقل)')}<input class="input" type="password" name="next" autocomplete="new-password" minlength="8" required></label>
    <div class="full"><button class="btn">${tt('Change password', 'تغيير كلمة المرور')}</button></div></form></div>`;
  $(root, '[data-pw]').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/auth/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); toast(tt('Password changed', 'تم تغيير كلمة المرور')); e.target.reset(); }
    catch (err) { toast(errText(err), true); }
  });
}

/* ========================================================= GENERIC */
export const generic = (key, extra = {}) => root => resourceView(root, key, extra);

/* ===================================================== DOCUMENT REQUESTS (slides 13 & 19) */
const DOC_TYPES = { transcript: ['Transcript', 'تسلسل دراسي'], enrolment: ['Enrolment certificate', 'إفادة قيد'], marksheet: ['Mark sheet', 'كشف درجات'], conduct: ['Conduct certificate', 'شهادة سلوك'] };
const DOC_STATUS = { pending: ['warn', 'Waiting', 'بانتظار الاعتماد'], ready: ['ok', 'Issued', 'صادرة'], rejected: ['bad', 'Declined', 'مرفوض'], revoked: ['', 'Withdrawn', 'مسحوبة'] };
export async function documents(root) {
  const rows = await api('/documents');
  const pending = rows.filter(r => r.status === 'pending').length;
  root.innerHTML = `${head(tt('Document requests', 'طلبات الوثائق'), tt('Families request documents from the app. Approving issues the document with a QR code anyone can scan to check it is genuine.', 'يطلب الأهالي الوثائق من التطبيق. الاعتماد يُصدر الوثيقة مع رمز QR يمكن لأي جهة مسحه للتحقق من صحتها.'))}
    <div class="card"><div class="card__h"><h2>${tt(`${pending} waiting`, `${pending} بانتظار الاعتماد`)}</h2></div>
    <div class="table-wrap"><table class="t"><thead><tr><th>${tt('Reference', 'المرجع')}</th><th>${tt('Document', 'الوثيقة')}</th><th>${tt('Student', 'الطالب')}</th><th>${tt('Requested', 'تاريخ الطلب')}</th><th>${tt('Status', 'الحالة')}</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const [tone, en, ar] = DOC_STATUS[r.status]; return `<tr>
      <td dir="ltr">${esc(r.ref)}</td><td>${tt(...DOC_TYPES[r.type])}${r.purpose ? `<br><small class="muted">${esc(r.purpose)}</small>` : ''}</td>
      <td>${esc(lang() === 'ar' && r.name_ar ? r.name_ar : r.first_name + ' ' + r.last_name)}<br><small class="muted">${esc(pick(r, 'label'))}</small></td>
      <td>${fmtDateTime(r.requested_at)}</td><td><span class="pill ${tone}">${tt(en, ar)}</span>${r.reject_reason ? `<br><small class="muted">${esc(r.reject_reason)}</small>` : ''}</td>
      <td style="white-space:nowrap">${!can('documents.approve') ? '' : r.status === 'pending' ? `<button class="btn btn--sm" data-ok="${r.id}">${ic('check')}${tt('Approve', 'اعتماد')}</button> <button class="btn btn--ghost btn--sm" data-no="${r.id}">${tt('Decline', 'رفض')}</button>`
        : r.status === 'ready' ? `<button class="btn btn--ghost btn--sm" data-revoke="${r.id}">${tt('Withdraw', 'سحب')}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="6" class="muted">${t('nothing')}</td></tr>`}
    </tbody></table></div></div>`;
  const act = async (id, action, body) => { try { await api(`/documents/${id}/${action}`, { method: 'POST', body }); toast(tt('Done', 'تم')); documents(root); } catch (e) { toast(errText(e), true); } };
  root.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => { b.disabled = true; act(b.dataset.ok, 'approve'); }));
  root.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmBox(tt('Decline this request? The family will be notified.', 'رفض هذا الطلب؟ سيتم إشعار العائلة.'), tt('Decline', 'رفض'))) act(b.dataset.no, 'reject', {});
  }));
  root.querySelectorAll('[data-revoke]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmBox(tt('Withdraw this document? Its QR code will show it is no longer valid.', 'سحب هذه الوثيقة؟ سيُظهر رمز QR أنها لم تعد سارية.'), tt('Withdraw', 'سحب'))) act(b.dataset.revoke, 'revoke');
  }));
}

/* ===================================================== BUS REGISTRATIONS (slide 10) */
export async function transportRequests(root) {
  const rows = await api('/transport/requests');
  const PLAN = { monthly: ['Monthly', 'شهري'], term: ['Per term', 'فصلي'], yearly: ['Yearly', 'سنوي'] };
  const ST = { pending: ['warn', 'Waiting', 'بانتظار الموافقة'], approved: ['ok', 'Registered', 'مسجّل'], rejected: ['bad', 'Declined', 'مرفوض'], cancelled: ['', 'Cancelled', 'ملغى'] };
  root.innerHTML = `${head(tt('Bus registrations', 'طلبات التسجيل في الباص'), tt('Families register from the app. Approving books the seat and adds the fee to the family finance record.', 'يسجّل الأهالي من التطبيق. الموافقة تحجز المقعد وتضيف الرسوم إلى السجل المالي للعائلة.'))}
    <div class="table-wrap"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th><th>${tt('Bus · stop', 'الباص · المحطة')}</th><th>${tt('Plan', 'الاشتراك')}</th><th>${tt('Fee', 'الرسوم')}</th><th>${tt('Status', 'الحالة')}</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const [tone, en, ar] = ST[r.status]; return `<tr><td>${esc(lang() === 'ar' && r.name_ar ? r.name_ar : r.first_name + ' ' + r.last_name)}<br><small class="muted">${esc(pick(r, 'label'))}</small></td>
      <td>${tt('Bus', 'الباص')} ${esc(r.bus_no)} · ${esc(pick(r, 'route'))}<br><small class="muted">${esc(pick(r, 'stop'))}</small></td><td>${tt(...PLAN[r.plan])}</td><td class="money">${money(r.price)}</td>
      <td><span class="pill ${tone}">${tt(en, ar)}</span></td><td style="white-space:nowrap">${r.status === 'pending' && can('transport.approve') ? `<button class="btn btn--sm" data-ok="${r.id}">${ic('check')}${tt('Approve', 'اعتماد')}</button> <button class="btn btn--ghost btn--sm" data-no="${r.id}">${tt('Decline', 'رفض')}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="6" class="muted">${t('nothing')}</td></tr>`}
    </tbody></table></div>`;
  const act = async (id, action) => { try { await api(`/transport/${id}/${action}`, { method: 'POST', body: {} }); toast(tt('Done', 'تم')); transportRequests(root); } catch (e) { toast(errText(e), true); } };
  root.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => { b.disabled = true; act(b.dataset.ok, 'approve'); }));
  root.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', async () => { if (await confirmBox(tt('Decline this registration? The family will be notified.', 'رفض هذا الطلب؟ سيتم إشعار العائلة.'), tt('Decline', 'رفض'))) act(b.dataset.no, 'reject'); }));
}

/* ===================================================== CONFIRM TRANSFERS (slide 16) */
export async function paymentsCheck(root) {
  const rows = await api('/payments/requests');
  const ST = { pending: ['warn', 'To check', 'بانتظار التحقق'], approved: ['ok', 'Confirmed', 'مؤكدة'], rejected: ['bad', 'Rejected', 'مرفوضة'] };
  const M = { transfer: ['Bank transfer', 'تحويل بنكي'], wallet: ['E-wallet', 'محفظة إلكترونية'] };
  const canAct = can('finance.confirm');
  const pending = rows.filter(r => r.status === 'pending').length;
  root.innerHTML = `${head(tt('Confirm payments', 'تحقق الدفعات'), tt('Families pay by transfer from the app and attach the proof. Check it against the bank or wallet statement, then confirm: the payment is recorded and the family gets the receipt.', 'يدفع الأهالي بالتحويل من التطبيق ويرفقون الإثبات. طابقه مع كشف المصرف أو المحفظة ثم أكّده: تُسجّل الدفعة ويصل الإيصال للعائلة.'))}
    <div class="card"><div class="card__h"><h2>${tt(`${pending} to check`, `${pending} بانتظار التحقق`)}</h2></div>
    <div class="table-wrap"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th><th>${tt('For', 'عن')}</th><th>${tt('Amount', 'المبلغ')}</th><th>${tt('Method · reference', 'الطريقة · المرجع')}</th><th>${tt('Proof', 'الإثبات')}</th><th>${tt('Status', 'الحالة')}</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const [tone, en, ar] = ST[r.status]; return `<tr>
      <td>${esc(lang() === 'ar' && r.name_ar ? r.name_ar : r.first_name + ' ' + r.last_name)}<br><small class="muted">${esc(pick(r, 'label'))} · ${fmtDateTime(r.created_at)}</small></td>
      <td>${esc(r.title)}<br><small class="faint" dir="ltr">${esc(r.invoice_no)}</small></td><td class="money">${money(r.amount)}</td>
      <td>${tt(...M[r.method])}${r.reference ? `<br><small dir="ltr">${esc(r.reference)}</small>` : ''}</td>
      <td>${r.proof ? `<a href="/api/payments/proof/${esc(r.proof)}" target="_blank" rel="noopener">${tt('Open', 'عرض')}</a>` : '–'}</td>
      <td><span class="pill ${tone}">${tt(en, ar)}</span>${r.receipt_no ? `<br><small class="faint" dir="ltr">${esc(r.receipt_no)}</small>` : ''}${r.note ? `<br><small class="muted">${esc(r.note)}</small>` : ''}</td>
      <td style="white-space:nowrap">${r.status === 'pending' && canAct ? `<button class="btn btn--sm" data-ok="${r.id}">${ic('check')}${tt('Confirm', 'تأكيد')}</button> <button class="btn btn--ghost btn--sm" data-no="${r.id}">${tt('Reject', 'رفض')}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="7" class="muted">${t('nothing')}</td></tr>`}
    </tbody></table></div></div>`;
  const act = async (id, action) => { try { await api(`/payments/requests/${id}/${action}`, { method: 'POST', body: {} }); toast(action === 'approve' ? tt('Confirmed: receipt sent', 'تم التأكيد وإرسال الإيصال') : tt('Rejected: the family was told', 'تم الرفض وإبلاغ العائلة')); paymentsCheck(root); } catch (e) { toast(errText(e), true); } };
  root.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => { b.disabled = true; act(b.dataset.ok, 'approve'); }));
  root.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', async () => { if (await confirmBox(tt('Reject this payment? The family will be told to contact the accountant.', 'رفض هذه الدفعة؟ سيُطلب من العائلة التواصل مع المحاسبة.'), tt('Reject', 'رفض'))) act(b.dataset.no, 'reject'); }));
}

/* ===================================================== CANTEEN COUNTER (slide 20) */
const FOOD = { nuts: ['Nuts', 'مكسرات'], dairy: ['Milk', 'حليب'], gluten: ['Gluten', 'غلوتين'], egg: ['Egg', 'بيض'], sugar: ['Sweets', 'سكريات'] };
export async function canteenPos(root) {
  root.innerHTML = `${head(tt('Canteen counter', 'المقصف'), tt('Find the student, add items, sell. Foods their parent has ruled out are refused automatically.', 'ابحث عن الطالب، أضف الأصناف، ثم بيع. يُرفض تلقائياً ما منعه وليّ الأمر.'))}
    <div class="grid g-main"><div>
      <input class="input" data-q placeholder="${tt('Student number or name', 'الرقم المدرسي أو الاسم')}" style="margin-bottom:12px">
      <div data-found class="list"></div>
      <div data-student style="margin-top:12px"></div>
    </div><div class="card"><div class="card__h"><h2>${tt('Menu', 'القائمة')}</h2>${can('canteen.menu') ? `<a class="faint" href="#/canteen_items">${tt('Edit menu', 'تعديل القائمة')}</a>` : ''}</div><div class="card__b" data-menu></div></div></div>`;
  let student = null, menu = [];
  const cart = new Map();
  const qIn = root.querySelector('[data-q]'), found = root.querySelector('[data-found]'), box = root.querySelector('[data-student]'), menuBox = root.querySelector('[data-menu]');
  const drawStudent = () => {
    if (!student) { box.innerHTML = ''; return; }
    const total = [...cart.values()].reduce((a, l) => a + l.price * l.qty, 0);
    box.innerHTML = `<div class="card card__b">
      <div style="display:flex;gap:12px;align-items:center">${avatar(student.first_name + ' ' + student.last_name, student.photo, 'lg')}<div style="flex:1"><b style="font-size:1.1rem">${esc(lang() === 'ar' && student.name_ar ? student.name_ar : student.first_name + ' ' + student.last_name)}</b><br><small class="muted">${esc(pick(student, 'label'))} · <span dir="ltr">${esc(student.student_no)}</span></small></div>
      <div style="text-align:end"><small class="muted">${tt('Balance', 'الرصيد')}</small><br><b class="money" style="font-size:1.3rem">${money(student.balance)}</b></div></div>
      ${student.restrictions.length ? `<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--bad-bg, #fbe2df);color:var(--bad, #b3261e);font-weight:600">${tt('Do not sell', 'ممنوع بيع')}: ${student.restrictions.map(t => tt(...FOOD[t])).join(sep())}</div>` : ''}
      ${student.canteen_daily_limit ? `<p class="muted" style="margin-top:8px">${tt('Daily limit', 'الحد اليومي')} ${money(student.canteen_daily_limit)} · ${tt('spent today', 'صرف اليوم')} ${money(student.spent_today)}</p>` : ''}
      <div class="list" style="margin-top:12px">${[...cart.values()].map(l => `<div><div class="grow">${esc(lang() === 'ar' ? l.name_ar : l.name_en)} × ${l.qty}</div><span class="money">${money(l.price * l.qty)}</span> <button class="btn btn--ghost btn--sm" data-del="${l.id}">${ic('x')}</button></div>`).join('') || `<p class="muted">${tt('Tap items on the menu.', 'اضغط على الأصناف من القائمة.')}</p>`}</div>
      <button class="btn" data-sell style="width:100%;margin-top:12px" ${cart.size ? '' : 'disabled'}>${tt('Sell', 'بيع')} · ${money(total)}</button></div>`;
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { cart.delete(+b.dataset.del); drawStudent(); }));
    box.querySelector('[data-sell]').addEventListener('click', async () => {
      try {
        const r = await api('/canteen/sale', { method: 'POST', body: { student_id: student.id, items: [...cart.values()].map(l => ({ id: l.id, qty: l.qty })) } });
        toast(tt('Sold', 'تم البيع') + ' · ' + tt('balance', 'الرصيد') + ' ' + money(r.balance)); cart.clear();
        student = (await api(`/canteen/find?q=${encodeURIComponent(student.student_no)}`))[0]; drawStudent();
      } catch (e) {
        toast(e.message === 'restricted' ? tt('Refused: contains a food the parent has ruled out', 'مرفوض: يحتوي على طعام ممنوع من قبل وليّ الأمر') : e.message === 'insufficient_balance' ? tt('Not enough balance', 'الرصيد غير كافٍ') : e.message === 'daily_limit' ? tt('Over the daily limit', 'تجاوز الحد اليومي') : tt('Could not sell', 'تعذّر البيع'), true);
      }
    });
  };
  menu = (await api('/r/canteen_items?size=200')).rows || [];
  menuBox.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px">${menu.filter(m => m.active).map(m => `<button class="btn btn--ghost" data-item="${m.id}" style="flex-direction:column;height:auto;padding:10px">${esc(lang() === 'ar' ? m.name_ar : m.name_en)}<small class="money">${money(m.price)}</small></button>`).join('')}</div>`;
  menuBox.querySelectorAll('[data-item]').forEach(b => b.addEventListener('click', () => {
    if (!student) return toast(tt('Choose a student first', 'اختر الطالب أولاً'), true);
    const m = menu.find(x => x.id === +b.dataset.item);
    const tags = String(m.tags || '').split(',').map(t => t.trim());
    if (tags.some(t => student.restrictions.includes(t))) return toast(tt('Not allowed for this student', 'ممنوع لهذا الطالب'), true);
    const l = cart.get(m.id) || { ...m, qty: 0 }; l.qty++; cart.set(m.id, l); drawStudent();
  }));
  let t = null;
  qIn.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const list = await api(`/canteen/find?q=${encodeURIComponent(qIn.value.trim())}`);
      found.innerHTML = list.map(s => `<button class="btn btn--ghost" data-pick="${s.id}" style="justify-content:flex-start">${esc(lang() === 'ar' && s.name_ar ? s.name_ar : s.first_name + ' ' + s.last_name)} · ${esc(pick(s, 'label'))}</button>`).join('');
      found.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { student = list.find(s => s.id === +b.dataset.pick); cart.clear(); found.innerHTML = ''; qIn.value = ''; drawStudent(); }));
    }, 250);
  });
  qIn.focus();
}

/* ===================================================== IMPORT STUDENTS + FAMILY LETTERS */
// Reads a CSV saved from Excel (commas or semicolons, quoted fields, UTF-8 with or without BOM).
function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
const IMPORT_ERR = { name: ['Name missing', 'الاسم ناقص'], grade: ['Grade not recognised', 'الصف غير معروف'], section: ['Section not recognised', 'الشعبة غير معروفة'], gender: ['Gender not recognised', 'الجنس غير معروف'], dob: ['Date not understood (use 2018-03-15 or 15/03/2018)', 'التاريخ غير مفهوم (اكتبه 2018-03-15 أو 15/03/2018)'], parent_phone: ['Parent mobile missing or too short', 'جوال ولي الأمر ناقص أو قصير'], parent_email: ['Email not valid', 'البريد غير صالح'], role: ['Role not recognised (teacher, director, accountant, supervisor, admin)', 'الصفة غير معروفة (معلم، مدير، محاسب، مشرف باص، مدير النظام)'], phone: ['Mobile missing or too short', 'الجوال ناقص أو قصير'], email: ['Email not valid', 'البريد غير صالح'], homeroom: ['Homeroom not understood (e.g. الصف الثالث أ) or not a teacher', 'مربي الصف غير مفهوم (مثل: الصف الثالث أ) أو الشخص ليس معلماً'], duplicate: ['Same person twice in the file', 'الشخص مكرر في الملف'] };
export async function importStudents(root, params) {
  let file = null, preview = null;
  const canCommit = can('import.run');
  const staff = params?.get('type') === 'staff', base = staff ? '/import/staff' : '/import/students';
  root.innerHTML = `${head(staff ? tt('Import staff', 'استيراد الكادر') : tt('Import students', 'استيراد الطلاب'), staff ? tt('Add teachers and staff from one Excel sheet: a staff record and a login account each, with a printed login letter. Set who teaches what on the Teaching assignments page.', 'أضف المعلمين والكادر من ملف إكسل واحد: سجل وحساب دخول لكل شخص مع رسالة دخول مطبوعة. حدّد من يدرّس ماذا من صفحة «توزيع المواد».') : tt('Add the whole school from one Excel sheet: students, missing classes, and one parent account per family with a printed login letter.', 'أضف المدرسة كاملة من ملف إكسل واحد: الطلاب والشعب الناقصة وحساب لكل عائلة مع رسالة دخول مطبوعة.'))}
    <div class="tabs" style="margin-bottom:16px"><a class="btn ${staff ? 'btn--ghost' : ''} btn--sm" href="#/import">${tt('Students & parents', 'الطلاب والأهالي')}</a> <a class="btn ${staff ? '' : 'btn--ghost'} btn--sm" href="#/import?type=staff">${tt('Staff', 'الكادر')}</a></div>
    <div class="grid g-2">
      <div class="card card__b"><h2 style="margin-bottom:8px">1 · ${tt('Fill the template', 'املأ النموذج')}</h2><p class="muted" style="margin-bottom:12px">${tt('Open it in Excel, one student per row, then "Save as → CSV UTF-8". Headers may be in Arabic or English; the grade can be written "Grade 3", "الصف الثالث" or "3".', 'افتحه في إكسل، طالب واحد في كل سطر، ثم «حفظ باسم ← CSV UTF-8». يمكن كتابة العناوين بالعربية أو الإنكليزية، والصف «Grade 3» أو «الصف الثالث» أو «3».')}</p>
        <a class="btn btn--ghost" href="/api${base}/template.csv">${ic('print')}${tt('Download the template', 'تنزيل النموذج')}</a></div>
      <div class="card card__b"><h2 style="margin-bottom:8px">2 · ${tt('Choose the file', 'اختر الملف')}</h2><p class="muted" style="margin-bottom:12px">${tt('Nothing is saved until you confirm the preview.', 'لن يُحفظ شيء قبل تأكيد المعاينة.')}</p>
        <input type="file" accept=".csv,text/csv" class="input" data-file></div>
    </div>
    <div data-preview style="margin-top:18px"></div>`;
  const box = root.querySelector('[data-preview]');
  root.querySelector('[data-file]').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const rows = parseCsv(await f.text());
    if (rows.length < 2) { box.innerHTML = `<div class="card card__b">${tt('The file has no rows.', 'الملف لا يحتوي على أسطر.')}</div>`; return; }
    file = { headers: rows[0], rows: rows.slice(1) };
    try { preview = await api(`${base}/preview`, { method: 'POST', body: file }); }
    catch (err) { box.innerHTML = `<div class="card card__b" style="color:var(--bad)">${err.message === 'missing_columns' ? tt('Missing columns: ', 'أعمدة ناقصة: ') + esc((err.data?.missing || []).join(sep())) : esc(errText(err))}</div>`; return; }
    const s = preview.summary, bad = preview.rows.filter(r => r.errors.length);
    box.innerHTML = `<div class="card card__b"><h2 style="margin-bottom:12px">3 · ${tt('Check and import', 'راجع ثم استورد')}</h2>
      <div class="queue" style="margin-bottom:14px">${(staff ? [[tt('New accounts', 'حسابات جديدة'), s.create], [tt('Updated', 'تحديث'), s.update], [tt('Teachers', 'معلمون'), s.teachers], [tt('Homerooms set', 'مربو صفوف'), s.homerooms], ['', ''], [tt('Rows with errors', 'أسطر فيها أخطاء'), s.errors]] : [[tt('New students', 'طلاب جدد'), s.create], [tt('Updated', 'تحديث'), s.update], [tt('New parent accounts', 'حسابات أهالي جديدة'), s.newParents], [tt('Parents already registered', 'أهالٍ مسجلون مسبقاً'), s.existingParents], [tt('New classes', 'شعب جديدة'), s.newClasses], [tt('Rows with errors', 'أسطر فيها أخطاء'), s.errors]]).filter(([l]) => l).map(([l, n], i, arr) => `<div class="card" style="padding:12px;${i === arr.length - 1 && n ? 'border-color:var(--bad)' : ''}"><small class="muted">${l}</small><br><b style="font-size:1.4rem">${n}</b></div>`).join('')}</div>
      ${bad.length ? `<div class="table-wrap" style="margin-bottom:14px"><table class="t"><thead><tr><th>${tt('Line', 'السطر')}</th><th>${staff ? tt('Name', 'الاسم') : tt('Student', 'الطالب')}</th><th>${tt('Fix', 'المطلوب')}</th></tr></thead><tbody>${bad.map(r => `<tr><td>${r.line}</td><td>${esc(r.name_ar || r.first_name || r.name_en || '')}</td><td style="color:var(--bad)">${r.errors.map(k => tt(...(IMPORT_ERR[k] || [k, k]))).join(' · ')}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted">${tt('Fix these lines in Excel, save again, and choose the file again.', 'صحّح هذه الأسطر في إكسل، احفظ الملف، ثم اختره من جديد.')}</p>`
      : canCommit ? `<button class="btn" data-go>${ic('check')}${staff ? tt(`Import ${s.staff} staff`, `استيراد ${s.staff} من الكادر`) : tt(`Import ${s.students} students`, `استيراد ${s.students} طالباً`)}</button>` : `<p class="muted">${tt('Only the administrator can confirm the import.', 'يمكن لمدير النظام فقط تأكيد الاستيراد.')}</p>`}</div>`;
    box.querySelector('[data-go]')?.addEventListener('click', async ev => {
      ev.target.disabled = true;
      try {
        const r = await api(`${base}/commit`, { method: 'POST', body: file });
        sessionStorage.setItem('ahs-letters', JSON.stringify(r));
        toast(staff ? tt(`${r.staff} staff imported`, `تم استيراد ${r.staff} من الكادر`) : tt(`${r.students} students imported`, `تم استيراد ${r.students} طالباً`));
        location.hash = '#/family-letters';
      } catch (err) { toast(errText(err), true); ev.target.disabled = false; }
    });
  });
}

// One printable letter per new family account (the one-time passwords are shown only here, once).
export async function familyLetters(root) {
  let d = null; try { d = JSON.parse(sessionStorage.getItem('ahs-letters') || 'null'); } catch {}
  if (!d?.letters?.length) { root.innerHTML = `${head(tt('Family letters', 'رسائل الأهالي'))}<div class="card card__b">${tt('No new family accounts to print. Letters are created by an import.', 'لا توجد حسابات جديدة للطباعة. تُنشأ الرسائل عند الاستيراد.')}</div>`; return; }
  const school = state.settings.school || {};
  root.innerHTML = `${head(tt('Family letters', 'رسائل الأهالي'), tt(`${d.letters.length} letters · print them now: the passwords are not stored and cannot be shown again.`, `${d.letters.length} رسالة · اطبعها الآن: كلمات المرور غير محفوظة ولا يمكن عرضها مرة أخرى.`),
      `<button class="btn" data-print>${ic('print')}${tt('Print', 'طباعة')}</button><button class="btn btn--ghost" data-clear>${tt('Done, clear', 'تمت الطباعة، امسح')}</button>`)}
    <div class="letters">${d.letters.map(l => `<div class="letter" dir="rtl">
      <div class="lt-head"><img src="${esc(school.logo || '/ahschools-demo/img/mark.svg')}" alt=""><div><b>${esc(school.name_ar || '')}</b><small>تطبيق المدرسة · بيانات الدخول</small></div></div>
      <p>حضرة ${l.staff ? 'الأستاذ/ة ' : ''}${esc(l.parent)} المحترم/ة،</p>
      <p>${l.staff ? 'هذه بيانات دخولك إلى نظام المدرسة، للوصول إلى أدوات عملك اليومية.' : `يسعدنا انضمامكم إلى تطبيق المدرسة لمتابعة ${esc(l.children.join(' و'))}: العلامات والحضور والأقساط والباص والإشعارات.`}</p>
      <div class="lt-cred"><div><small>اسم الدخول</small><b dir="ltr">${esc(l.login)}</b></div><div><small>كلمة المرور المؤقتة</small><b dir="ltr">${esc(l.password)}</b></div></div>
      <div class="lt-foot"><div class="lt-qr">${d.appQr}</div><div><b>${l.staff ? 'افتح برنامج AHSCHOOLS على كمبيوتر المدرسة' : 'افتح تطبيق AHSCHOOLS أو امسح الرمز'}</b><small>عنوان المدرسة: <b dir="ltr">${esc((d.address || d.appUrl).replace(/^https:\/\//, ''))}</b></small><small>سيُطلب منكم اختيار كلمة مرور جديدة عند أول دخول. لا تشاركوا هذه البيانات مع أحد.</small></div></div>
    </div>`).join('')}</div>`;
  root.querySelector('[data-print]').addEventListener('click', () => print());
  root.querySelector('[data-clear]').addEventListener('click', () => { sessionStorage.removeItem('ahs-letters'); familyLetters(root); });
}
