// Parent and student screens (proposal slides 1, 5, 6, 7, 8, 17, 20).
import { canPrint, printPage,
  api, tt, pick, esc, ic, num, pct, money, date, ago, first, initial, today, API_BASE,
  topbar, avatar, skeleton, emptyState, sheet, showPosters, toast, errorText,
  logo,
} from './core.js';

// The child the family is looking at (parents with several children switch on Home).
const CHILD_KEY = 'ahs-app-child';
export const state = { home: null };
export function currentChild() {
  const kids = state.home?.children || [];
  let id = null; try { id = Number(localStorage.getItem(CHILD_KEY)); } catch {}
  return kids.find(k => k.id === id) || kids[0] || null;
}
function setChild(id) { try { localStorage.setItem(CHILD_KEY, id); } catch {} }
const childName = c => (tt(c.first_name, first(c.name_ar) || c.first_name));
const classLabel = c => pick(c, 'label');

/* ================================================================ HOME (slides 1 & 5) */
// Services on the deck's home grid. Phase 1 tiles open real screens; later phases say when they arrive.
// [key, icon, English, Arabic, link, part of the system it belongs to, parents only]
const TILES = c => [
  ...(c.stage === 'kg' ? [['kg', 'sparkle', "Today's report", 'تقرير اليوم', `#/kg/${c.id}`, 'kg']] : []),
  ['finance', 'wallet', 'Finance', 'المالية', `#/finance/${c.id}`, null, true], ['marks', 'chart', 'Marks', 'العلامات', `#/marks/${c.id}`],
  ['documents', 'doc', 'Documents', 'الوثائق', `#/documents/${c.id}`],
  ['transport', 'bus', 'Transport', 'المواصلات', `#/transport/${c.id}`, 'bus'], ['track', 'pin', 'Bus tracking', 'تتبع الباص', `#/track/${c.id}`, 'bus'],
  ['homework', 'book', 'Homework', 'الوظائف', `#/homework/${c.id}`], ['attendance', 'calendar', 'Attendance', 'الحضور', `#/attendance/${c.id}`],
  ['timetable', 'grid', 'Timetable', 'البرنامج', `#/timetable/${c.id}`], ['announcements', 'megaphone', 'Announcements', 'التعاميم', '#/announcements'],
  ['behaviour', 'star', 'Behaviour', 'السلوك', `#/behaviour/${c.id}`, 'behaviour'], ['teachers', 'msg', 'Teachers', 'المعلمون', `#/teachers/${c.id}`, 'chat', true],
  ['canteen', 'wallet', 'Canteen', 'المقصف', `#/canteen/${c.id}`, 'canteen'], ['pickup', 'key', 'Safe pickup', 'الاستلام الآمن', '#/pickup', 'pickup', true],
];
// The school decides which parts it uses and in what order the tiles stand.
const SERVICES = c => {
  const h = state.home || {}, order = h.tiles || [], at = k => { const i = order.indexOf(k); return i < 0 ? 99 : i; };
  return TILES(c).filter(([, , , , , part, parents]) => (!part || h.modules?.[part] !== false) && (!parents || h.user?.role === 'parent'))
    .map((x, i) => ({ x, i })).sort((a, b) => at(a.x[0]) - at(b.x[0]) || a.i - b.i).map(({ x: [key, icon, en, ar, href] }) => ({ key, icon, en, ar, href }));
};

export async function home(root) {
  root.innerHTML = `<div class="screen">${skeleton(1, 60)}${skeleton(1, 80)}${skeleton(3, 110)}</div>`;
  const d = state.home = await api('/app/home');
  const c = currentChild();
  const isStudent = d.user.role === 'student';
  const me = isStudent ? childName(c) : first(d.user.name);
  if (!c) { root.innerHTML = `<div class="screen">${helloBar(d, me, '')}${emptyState('users', tt('No children are linked to this account yet. Please contact the school office.', 'لا يوجد أبناء مرتبطون بهذا الحساب بعد. يرجى التواصل مع إدارة المدرسة.'))}</div>`; return; }

  const banner = bannerFor(c);
  root.innerHTML = `<div class="screen">
    ${helloBar(d, me, isStudent ? classLabel(c) : tt('Parent', 'ولي أمر'), isStudent ? c : null)}
    ${!isStudent && d.children.length > 1 ? `<div class="kids" role="group" aria-label="${tt('Choose a child', 'اختر الابن')}">${d.children.map(k => `<button class="kid" data-kid="${k.id}" aria-pressed="${k.id === c.id}">${avatar(childName(k), k.photo)}${esc(childName(k))}</button>`).join('')}</div>` : ''}
    <div data-posters></div>
    <a class="banner" href="${banner.href}"><span class="ico gold">${ic(banner.icon)}</span><div class="grow"><b>${esc(banner.title)}</b><span>${esc(banner.sub)}</span></div>${ic('chevron')}</a>
    <div class="stats">
      <a class="stat" href="#/attendance/${c.id}"><b>${pct(c.attendance30)}</b><span>${tt('Attendance', 'الحضور')}</span></a>
      <a class="stat" href="#/marks/${c.id}"><b>${pct(c.average)}</b><span>${tt('Average', 'المعدل')}</span></a>
      ${c.balance == null ? `<a class="stat" href="#/homework/${c.id}"><b>${c.homeworkDue}</b><span>${tt('Homework', 'الوظائف')}</span></a>` : `<a class="stat" href="#/finance/${c.id}"><b style="${c.balance > 0 ? 'color:var(--bad)' : 'color:var(--ok)'}">${c.balance > 0 ? pct(100 - c.paidPct) : '✓'}</b><span>${c.balance > 0 ? tt('Fees left', 'متبقي الرسوم') : tt('Fees paid', 'الرسوم مسددة')}</span></a>`}
    </div>
    <h2 class="section-title">${tt('Services', 'الخدمات')}</h2>
    <div class="tiles">${SERVICES(c).map((s, i) => `<a class="tile" href="${s.href}" style="animation:enter .4s var(--ease) ${i * 30}ms both"><span class="ico">${ic(s.icon)}</span><b>${tt(s.en, s.ar)}</b></a>`).join('')}</div>
    ${d.upcoming?.length ? `<h2 class="section-title">${tt('Coming up', 'قريباً في المدرسة')}</h2><div class="list">${d.upcoming.map(e => `<div class="item"><span class="ico sm">${ic('calendar')}</span><div class="grow"><b>${esc(pick(e, 'title'))}</b><small>${date(e.start_date, { weekday: 'long', day: 'numeric', month: 'long' })}</small></div></div>`).join('')}</div>` : ''}
  </div>`;
  root.querySelectorAll('[data-kid]').forEach(b => b.addEventListener('click', () => { setChild(b.dataset.kid); home(root); }));
  showPosters(root);
}

function helloBar(d, name, sub, child) {
  return `<div class="hello">${avatar(child ? child.first_name : name, child?.photo)}<div class="grow"><h1>${tt('Hello', 'أهلاً')}${tt(', ', '، ')}${esc(name)}</h1><div class="sub">${esc(sub)}</div></div>
    <a class="icon-btn" href="#/notifications" aria-label="${tt('Notifications', 'الإشعارات')}">${ic('bell')}${d.unread ? `<span class="dot">${d.unread > 9 ? '9+' : d.unread}</span>` : ''}</a></div>`;
}

// The navy banner shows the most useful thing right now (the bus takes this slot in phase 2).
function bannerFor(c) {
  const n = childName(c);
  const f = c.gender === 'f'; // Arabic agrees with the child's gender
  const b = state.home?.modules?.bus !== false && c.bus?.trip;
  if (b && b.status === 'running' && ['on_way', 'near'].includes(b.stage)) return { icon: 'bus', title: b.kind === 'morning' ? tt('The bus is coming', 'الباص قادم') : tt('The bus is on its way home', 'الباص في طريق العودة'), sub: b.minutes == null ? tt('On the way · tap to follow it', 'في الطريق · اضغط للمتابعة') : tt(`Arrives in ${b.minutes} min`, `يصل خلال ${b.minutes === 1 ? 'دقيقة واحدة' : b.minutes === 2 ? 'دقيقتين' : b.minutes <= 10 ? b.minutes + ' دقائق' : b.minutes + ' دقيقة'}`), href: `#/track/${c.id}` };
  if (b && b.status === 'running' && b.stage === 'on_board') return { icon: 'bus', title: tt(`${n} is on the bus`, f ? `${n} في الباص` : `${n} في الباص`), sub: tt('On the way to school', 'في الطريق إلى المدرسة'), href: `#/track/${c.id}` };
  if (c.todayAttendance === 'absent') return { icon: 'calendar', title: tt(`${n} is absent today`, `${n} ${f ? 'غائبة' : 'غائب'} اليوم`), sub: tt('Recorded by the class teacher', 'سجّله معلم الصف'), href: `#/attendance/${c.id}` };
  if (c.todayAttendance) return { icon: 'checkCircle', title: tt(`${n} is at school`, `${n} في المدرسة`), sub: c.todayAttendance === 'late' ? tt('Arrived late today', f ? 'وصلت متأخرةً اليوم' : 'وصل متأخراً اليوم') : tt('Attendance recorded today', 'تم تسجيل الحضور اليوم'), href: `#/attendance/${c.id}` };
  if (c.nextDue && c.nextDue.status === 'overdue') return { icon: 'wallet', title: tt('An instalment is overdue', 'قسط مستحق'), sub: `${c.nextDue.title} · ${money(c.nextDue.remaining)}`, href: `#/finance/${c.id}` };
  if (c.homeworkDue) return { icon: 'book', title: tt(`${c.homeworkDue} homework due`, `${c.homeworkDue} وظائف قادمة`), sub: tt('Tap to see what is due', 'اضغط لعرض الوظائف'), href: `#/homework/${c.id}` };
  return { icon: 'sparkle', title: tt('All caught up', 'كل شيء على ما يرام'), sub: classLabel(c), href: `#/marks/${c.id}` };
}

/* ================================================================ FINANCE (slide 7) */
const STATUS = {
  paid: ['ok', 'Paid', 'مدفوع'], due: ['warn', 'Due', 'مستحق'], overdue: ['bad', 'Overdue', 'متأخر'], upcoming: ['plain', 'Upcoming', 'قادم'],
};
export async function finance(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Finance record', 'السجل المالي'))}${skeleton(1, 150)}${skeleton(3)}</div>`;
  const d = await api(`/app/finance/${id}`);
  const cur = d.currency;
  const next = d.invoices.find(i => i.status === 'overdue') || d.invoices.find(i => i.remaining > 0);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Finance record', 'السجل المالي'), { sub: `${esc(childName(d.student))} · ${esc(classLabel(d.student))}` })}
    <div class="card navy">
      <div class="muted small">${tt('Remaining fees', 'المتبقي من الرسوم')}</div>
      <div class="big-num num" style="margin:6px 0 12px">${money(d.remaining, cur)}</div>
      <div class="bar"><i style="width:${d.paidPct}%"></i></div>
      <div class="row" style="margin-top:10px;justify-content:space-between"><span style="color:var(--gold-lit);font-weight:700">${tt(`${d.paidPct}% paid`, `تم سداد ${d.paidPct}%`)}</span><span class="muted small">${tt('Total', 'الإجمالي')} ${money(d.billed, cur)}</span></div>
    </div>
    <h2 class="section-title">${tt('Instalments', 'الأقساط')}</h2>
    <div class="list">${d.invoices.map(i => { const [k, en, ar] = STATUS[i.status]; return `<div class="inst">
      <span class="ico sm">${ic(i.status === 'paid' ? 'check' : 'wallet')}</span>
      <div class="grow"><b>${esc(i.title)}</b><small>${i.due_date ? `${tt('Due', 'الاستحقاق')} ${date(i.due_date, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</small></div>
      <div class="amt"><span class="pill ${k}">${tt(en, ar)}</span><br><small class="num">${money(i.status === 'paid' ? i.amount : i.remaining, cur)}</small></div></div>`; }).join('') || emptyState('wallet', tt('No fees have been issued yet.', 'لم تصدر أي رسوم بعد.'))}</div>
    ${next ? `<button class="btn" data-pay style="margin-top:16px">${ic('card')}${tt('Pay instalment now', 'ادفع القسط الآن')}</button>` : ''}
    <h2 class="section-title">${tt('Payments & receipts', 'الدفعات والإيصالات')}</h2>
    <div class="list">${d.payments.map(p => `<a class="item" href="#/receipt/${p.id}"><span class="ico sm">${ic('receipt')}</span><div class="grow"><b class="num">${money(p.amount, cur)}</b><small>${esc(p.title)} · ${date(p.paid_on, { day: 'numeric', month: 'short', year: 'numeric' })}</small></div><span class="pill plain">${tt('Receipt', 'إيصال')}</span></a>`).join('') || emptyState('receipt', tt('No payments yet.', 'لا توجد دفعات بعد.'))}</div>
  </div>`;
  root.querySelector('[data-pay]')?.addEventListener('click', () => { location.hash = `#/pay/${id}?invoice=${next.id}`; });
}

/* ================================================================ RECEIPT */
const METHOD = { cash: ['Cash', 'نقداً'], transfer: ['Bank transfer', 'حوالة بنكية'], card: ['Card', 'بطاقة'], cheque: ['Cheque', 'شيك'], wallet: ['E-wallet', 'محفظة إلكترونية'] };
export async function receipt(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Receipt', 'إيصال'))}${skeleton(1, 320)}</div>`;
  const d = await api(`/app/receipt/${id}`);
  const p = d.payment;
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Receipt', 'إيصال'))}
    <div class="receipt">
      <div class="head"><img src="${esc(logo())}" alt=""><div class="grow"><b>${esc(tt(d.school?.name_en, d.school?.name_ar))}</b><br><small class="muted">${tt('Payment receipt', 'إيصال دفع')}</small></div></div>
      <dl>
        <dt>${tt('Receipt no.', 'رقم الإيصال')}</dt><dd dir="ltr">${esc(p.receipt_no || '–')}</dd>
        <dt>${tt('Student', 'الطالب')}</dt><dd>${esc(tt(`${d.student.first_name} ${d.student.last_name}`, d.student.name_ar || d.student.first_name))}</dd>
        <dt>${tt('Class', 'الشعبة')}</dt><dd>${esc(classLabel(d.student))}</dd>
        <dt>${tt('For', 'عن')}</dt><dd>${esc(p.title)}</dd>
        <dt>${tt('Invoice', 'الفاتورة')}</dt><dd dir="ltr">${esc(p.invoice_no)}</dd>
        <dt>${tt('Date', 'التاريخ')}</dt><dd>${date(p.paid_on, { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
        <dt>${tt('Method', 'طريقة الدفع')}</dt><dd>${esc(tt(...(METHOD[p.method] || [p.method, p.method])))}</dd>
        <dt>${tt('Left on this instalment', 'المتبقي من القسط')}</dt><dd class="num">${money(d.remainingAfter)}</dd>
      </dl>
      <div class="total"><span class="muted">${tt('Amount paid', 'المبلغ المدفوع')}</span><b class="num">${money(p.amount)}</b></div>
    </div>
    <div class="btn-row no-print" style="margin-top:16px">${canPrint ? `<button class="btn navy-btn" data-print>${ic('print')}${tt('Save as PDF', 'حفظ PDF')}</button>` : ''}${navigator.share ? `<button class="btn ghost" data-share>${ic('share')}${tt('Share', 'مشاركة')}</button>` : ''}</div>
  </div>`;
  root.querySelector('[data-print]')?.addEventListener('click', printPage);
  root.querySelector('[data-share]')?.addEventListener('click', () => navigator.share({ title: tt('Payment receipt', 'إيصال دفع'), text: `${p.receipt_no} · ${money(p.amount)} · ${p.title}` }).catch(() => {}));
}

/* ================================================================ MARKS (slide 8) */
const stars = key => { const n = { excellent: 5, very_good: 4, good: 3, developing: 2, support: 1 }[key] || 0; return `<span class="level" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => ic('star', i <= n ? '' : 'off')).join('')}</span>`; };
export async function marks(root, id, params) {
  const term = Number(params.get('term')) || 1;
  root.innerHTML = `<div class="screen">${topbar(tt('Marks', 'علامات الطالب'))}${skeleton(1, 110)}${skeleton(4, 44)}</div>`;
  const d = await api(`/app/marks/${id}?term=${term}`);
  const kid = state.home?.children?.find(k => k.id === +id);
  const termSel = `<select class="term-sel" data-term aria-label="${tt('Term', 'الفصل')}">${[1, 2].map(t => `<option value="${t}" ${t === term ? 'selected' : ''}>${tt(`Term ${t}`, t === 1 ? 'الفصل الأول' : 'الفصل الثاني')}</option>`).join('')}</select>`;
  const hasMarks = d.overall != null;
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Marks & results', 'علامات الطالب'), { sub: kid ? `${esc(childName(kid))} · ${esc(tt(d.class_label.en, d.class_label.ar))}` : '', action: termSel })}
    ${!hasMarks ? emptyState('chart', tt('No published results for this term yet. You will get a notification as soon as a teacher publishes one.', 'لا توجد نتائج منشورة لهذا الفصل بعد. سيصلك إشعار فور نشر أي نتيجة.')) : d.kg ? `
      <div class="card navy"><div class="muted small">${tt('Overall progress', 'التقدم العام')}</div><div class="row" style="margin-top:6px"><b style="font-size:26px" class="grow">${esc(tt(d.level.en, d.level.ar))}</b>${stars(d.level.key)}</div>
        <p class="muted small" style="margin-top:8px">${tt('In KG we report skills and growth rather than numbers.', 'في الروضة نعرض المهارات والنمو بدلاً من الدرجات.')}</p></div>
      <div class="card" style="margin-top:12px">${d.subjects.filter(s => s.level).map(s => `<div class="subj"><div class="row"><b class="grow">${esc(pick(s, 'name'))}</b>${stars(s.level.key)}</div><small class="muted">${esc(tt(s.level.en, s.level.ar))}</small></div>`).join('')}</div>` : `
      <div class="card navy"><div class="row">
        <div class="grow"><div class="muted small">${tt('Overall average', 'المعدل العام')}</div><div class="big-num num">${pct(d.overall)}</div></div>
        ${d.rank ? `<div style="text-align:end"><div class="muted small">${tt('Class rank', 'ترتيب الصف')}</div><div style="color:var(--gold-lit);font-size:22px;font-weight:800">${tt(`${d.rank} of ${d.classSize}`, `${d.rank} من ${d.classSize}`)}</div></div>` : ''}
      </div><div class="muted small" style="margin-top:8px">${tt('Class average', 'معدل الصف')} ${pct(d.classAvg)} · ${esc(tt(d.level.en, d.level.ar))}</div></div>
      <div class="card" style="margin-top:12px">${d.subjects.filter(s => s.avg != null).map(s => `<div class="subj ${s.avg < 70 ? 'low' : ''}"><div class="row"><b class="grow">${esc(pick(s, 'name'))}</b><b class="num">${num(s.avg)}</b></div><div class="bar"><i style="width:${s.avg}%"></i></div>${s.class_avg != null ? `<span class="cmp">${tt('Class average', 'معدل الصف')} ${num(s.class_avg)}</span>` : ''}</div>`).join('')}</div>`}
    ${d.note ? `<div class="card" style="margin-top:12px"><div class="row"><span class="ico sm">${ic('msg')}</span><div class="grow"><b style="color:var(--gold-deep)">${tt('Teacher\'s note', 'ملاحظة المعلم')}</b><div>${esc(d.note.comment)}</div><small class="muted">${esc(pick(d.note, 'teacher') || '')} · ${esc(pick(d.note, 'subject'))}</small></div></div></div>` : ''}
    ${hasMarks && !d.kg ? `<h2 class="section-title">${tt('Progress', 'متابعة التطور')}</h2><div class="card"><div class="spark">${d.terms.map(t => `<div>${t.avg != null ? `<b class="num">${num(t.avg)}</b>` : '<span>–</span>'}<i style="height:${Math.max(6, t.avg || 0)}%"></i>${tt(`Term ${t.term}`, t.term === 1 ? 'الفصل 1' : 'الفصل 2')}</div>`).join('')}<div><b class="num">${num(d.classAvg)}</b><i style="height:${Math.max(6, d.classAvg || 0)}%"></i>${tt('Class', 'الصف')}</div></div></div>` : ''}
    ${d.recent.length && !d.kg ? `<h2 class="section-title">${tt('Latest results', 'آخر النتائج')}</h2><div class="list">${d.recent.map(r => `<div class="item"><span class="ico sm" style="background:${esc(r.color)}22;color:${esc(r.color)}">${ic('chart')}</span><div class="grow"><b>${esc(r.title)}</b><small>${esc(pick(r, 'subject'))} · ${date(r.date, { day: 'numeric', month: 'short' })}</small></div><b class="num">${num(r.score)} / ${num(r.max_score)}</b></div>`).join('')}</div>` : ''}
  </div>`;
  root.querySelector('[data-term]').addEventListener('change', e => { location.hash = `#/marks/${id}?term=${e.target.value}`; });
}

/* ================================================================ HOMEWORK */
export async function homework(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Homework', 'الوظائف'))}${skeleton(4)}</div>`;
  const rows = await api(`/app/homework/${id}`);
  const t = today();
  const upcoming = rows.filter(h => h.due_date >= t).reverse(), past = rows.filter(h => h.due_date < t);
  const card = h => `<div class="item"><span class="ico sm" style="background:${esc(h.color || '#e3a625')}22;color:${esc(h.color || '#16223b')}">${ic('book')}</span><div class="grow"><b>${esc(h.title)}</b><small>${esc(pick(h, 'subject'))}${h.description ? ' · ' + esc(h.description) : ''}</small>${h.attachment ? `<br><a href="${esc(API_BASE + h.attachment)}" target="_blank" rel="noopener" class="small" style="color:var(--gold-deep)">${tt('Attachment', 'مرفق')}</a>` : ''}</div><span class="pill ${h.due_date === t ? 'warn' : 'plain'}">${h.due_date === t ? tt('Today', 'اليوم') : date(h.due_date, { weekday: 'short', day: 'numeric' })}</span></div>`;
  root.innerHTML = `<div class="screen">${topbar(tt('Homework', 'الوظائف'))}
    <h2 class="section-title">${tt('Due', 'القادمة')}</h2><div class="list">${upcoming.map(card).join('') || emptyState('book', tt('Nothing due. Well done!', 'لا توجد وظائف قادمة. أحسنت!'))}</div>
    ${past.length ? `<h2 class="section-title">${tt('Last two weeks', 'آخر أسبوعين')}</h2><div class="list" style="opacity:.75">${past.map(card).join('')}</div>` : ''}</div>`;
}

/* ================================================================ ATTENDANCE */
const ATT = { present: ['ok', 'Present', 'حاضر'], absent: ['bad', 'Absent', 'غائب'], late: ['warn', 'Late', 'متأخر'], excused: ['plain', 'Excused', 'بعذر'] };
export async function attendance(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Attendance', 'الحضور'))}${skeleton(1, 90)}${skeleton(5, 56)}</div>`;
  const d = await api(`/app/attendance/${id}`);
  root.innerHTML = `<div class="screen">${topbar(tt('Attendance', 'الحضور'), { sub: tt('Last 90 days', 'آخر 90 يوماً') })}
    <div class="counters"><div class="c-ok"><b class="num">${d.present}</b>${tt('Present', 'حاضر')}</div><div class="c-bad"><b class="num">${d.absent}</b>${tt('Absent', 'غائب')}</div><div class="c-warn"><b class="num">${d.late}</b>${tt('Late', 'متأخر')}</div></div>
    <div class="card"><div class="row"><span class="grow muted">${tt('Attendance, last 30 days', 'نسبة الحضور، آخر 30 يوماً')}</span><b class="num">${pct(d.rate30)}</b></div><div class="bar" style="margin-top:8px"><i style="width:${d.rate30 || 0}%"></i></div></div>
    <h2 class="section-title">${tt('Day by day', 'يوماً بيوم')}</h2>
    <div class="list">${d.days.slice(0, 40).map(a => { const [k, en, ar] = ATT[a.status]; return `<div class="item"><span class="ico sm">${ic('calendar')}</span><div class="grow"><b>${date(a.date, { weekday: 'long', day: 'numeric', month: 'long' })}</b>${a.note ? `<small>${esc(a.note)}</small>` : ''}</div><span class="pill ${k}">${tt(en, ar)}</span></div>`; }).join('') || emptyState('calendar', tt('No attendance recorded yet.', 'لم يُسجّل أي حضور بعد.'))}</div></div>`;
}

/* ================================================================ TIMETABLE */
const DAYS = [['Sunday', 'الأحد'], ['Monday', 'الاثنين'], ['Tuesday', 'الثلاثاء'], ['Wednesday', 'الأربعاء'], ['Thursday', 'الخميس']];
export async function timetable(root, id, params) {
  const kid = state.home?.children?.find(k => k.id === +id) || (await api('/app/home')).children.find(k => k.id === +id);
  const now = new Date().getDay();
  const day = params.has('day') ? Number(params.get('day')) : (now <= 4 ? now : 0);
  root.innerHTML = `<div class="screen">${topbar(tt('Timetable', 'برنامج الدوام'))}${skeleton(6, 56)}</div>`;
  const rows = await api(`/timetable?class_id=${kid.class_id}`);
  const today_ = rows.filter(r => r.day === day).sort((a, b) => a.period - b.period);
  root.innerHTML = `<div class="screen">${topbar(tt('Timetable', 'برنامج الدوام'), { sub: esc(classLabel(kid)) })}
    <div class="chips" role="group">${DAYS.map((d, i) => `<button data-day="${i}" aria-pressed="${i === day}">${tt(...d)}</button>`).join('')}</div>
    <div class="list">${today_.map(r => `<div class="item"><span class="ico sm" style="background:${esc(r.color)};color:#fff;font-weight:700">${r.period}</span><div class="grow"><b>${esc(pick(r, 'name'))}</b><small>${esc(pick(r, 'teacher') || '')}</small></div></div>`).join('') || emptyState('grid', tt('No lessons on this day.', 'لا حصص في هذا اليوم.'))}</div></div>`;
  root.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { location.replace(`#/timetable/${id}?day=${b.dataset.day}`); }));
}

/* ================================================================ ANNOUNCEMENTS */
// Opening the list records that the family read each one; some ask them to agree (slide 17).
export async function announcements(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Announcements', 'التعاميم'))}${skeleton(4, 80)}</div>`;
  const rows = await api('/parent/announcements');
  const card = a => `<div class="card" style="margin:0${a.needs_consent && !a.my_consent ? ';border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)' : ''}">
    <div class="row" style="margin-bottom:6px"><span class="ico sm">${ic(a.needs_consent ? 'bell' : 'megaphone')}</span><b class="grow">${esc(a.title)}</b>${a.pinned ? `<span class="pill warn">${tt('Pinned', 'مثبت')}</span>` : ''}</div>
    <p style="white-space:pre-line">${esc(a.body || '')}</p><small class="muted">${esc(a.author_name || tt('School office', 'إدارة المدرسة'))}${a.label_en ? ' · ' + esc(pick(a, 'label')) : ''} · ${date(a.created_at, { day: 'numeric', month: 'short' })}</small>
    ${a.needs_consent ? (a.my_consent ? `<p class="pill ok" style="margin-top:10px">${ic('check')}${tt('You agreed', 'تمت الموافقة')} · ${date(a.my_consent, { day: 'numeric', month: 'short' })}</p>`
      : `<button class="btn" data-consent="${a.id}" style="margin-top:12px;min-height:48px">${ic('check')}${tt('I agree and confirm I read this', 'أوافق وأؤكد الاطلاع')}</button>`) : ''}</div>`;
  root.innerHTML = `<div class="screen">${topbar(tt('Announcements', 'التعاميم'))}<div class="list">${rows.map(card).join('') || emptyState('megaphone', tt('No announcements yet.', 'لا توجد تعاميم بعد.'))}</div></div>`;
  rows.filter(a => !a.my_read).forEach(a => api(`/app/announcements/${a.id}/read`, { method: 'POST' }).catch(() => {}));
  root.querySelectorAll('[data-consent]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await api(`/app/announcements/${b.dataset.consent}/consent`, { method: 'POST' }); toast(tt('Thank you', 'شكراً لكم'), tt('The school has your agreement.', 'تم تسجيل موافقتكم لدى المدرسة.')); announcements(root); }
    catch (e) { toast(errorText(e), '', 'x'); b.disabled = false; }
  }));
}

/* ================================================================ NOTIFICATIONS (slide 17) */
const KIND_ICON = { attendance: 'calendar', marks: 'chart', announcement: 'bell', fees: 'wallet', document: 'doc', bus: 'bus', general: 'bell' };
export async function notifications(root, _id, params) {
  const tab = params.get('tab') || 'all';
  root.innerHTML = `<div class="screen">${topbar(tt('Notifications', 'الإشعارات'), { back: false })}${skeleton(5, 64)}</div>`;
  const d = await api(`/app/notifications${tab === 'all' ? '' : `?kind=${tab}`}`);
  root.innerHTML = `<div class="screen">${topbar(tt('Notifications', 'الإشعارات'), { back: false, action: d.unread ? `<span class="pill warn">${tt(`${d.unread} new`, `${d.unread} جديدة`)}</span>` : '' })}
    <div class="seg" role="group">${[['all', 'All', 'الكل'], ['announcement', 'Announcements', 'تعميمات'], ['fees', 'Fees', 'الرسوم']].map(([k, en, ar]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${tt(en, ar)}</button>`).join('')}</div>
    <div class="list">${d.items.map(n => `<button class="item ${n.read_at ? '' : 'unread'}" data-n="${n.id}" data-link="${esc(n.link || '')}"><span class="ico sm">${ic(KIND_ICON[n.kind] || 'bell')}</span><div class="grow"><b>${esc(pick(n, 'title'))}</b>${n.body_en ? `<small>${esc(pick(n, 'body'))}</small><br>` : ''}<small class="faint">${ago(n.created_at)}</small></div></button>`).join('') || emptyState('bell', tt('You are all caught up.', 'لا توجد إشعارات جديدة.'))}</div>
    ${d.unread ? `<button class="btn ghost" data-all style="margin-top:14px">${ic('check')}${tt('Mark all as read', 'تحديد الكل كمقروء')}</button>` : ''}</div>`;
  root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => location.replace(`#/notifications?tab=${b.dataset.tab}`)));
  root.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', async () => {
    await api('/app/notifications/read', { method: 'POST', body: { ids: [Number(b.dataset.n)] } }).catch(() => {});
    if (b.dataset.link) location.hash = '#/' + b.dataset.link; else notifications(root, null, params);
  }));
  root.querySelector('[data-all]')?.addEventListener('click', async () => {
    await api('/app/notifications/read', { method: 'POST', body: {} });
    toast(tt('All caught up', 'تم تحديد الكل كمقروء'));
    notifications(root, null, params);
  });
}

export { errorText };

/* ================================================================ BEHAVIOUR */
const CONDUCT = { good: ['ok', 'Praise', 'سلوك إيجابي', 'star'], note: ['plain', 'Note', 'ملاحظة', 'msg'], warning: ['bad', 'Warning', 'إنذار', 'x'], late: ['warn', 'Lateness', 'تأخر', 'clock'], incident: ['bad', 'Incident', 'حادثة', 'x'] };
export async function behaviour(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Behaviour', 'السلوك'))}${skeleton(3, 80)}</div>`;
  const rows = await api(`/app/behaviour/${id}`), kid = state.home?.children?.find(k => k.id === +id);
  root.innerHTML = `<div class="screen">${topbar(tt('Behaviour', 'السلوك'), { sub: kid ? esc(childName(kid)) : '' })}
    <div class="list">${rows.map(r => { const [k, en, ar, icon] = CONDUCT[r.kind] || CONDUCT.note; return `<div class="card" style="margin:0"><div class="row"><span class="ico sm">${ic(icon)}</span><span class="pill ${k}">${tt(en, ar)}</span><span class="grow"></span><small class="muted">${date(r.created_at, { day: 'numeric', month: 'long' })}</small></div><p style="margin-top:10px;white-space:pre-wrap">${esc(r.body)}</p></div>`; }).join('')
      || emptyState('star', tt('No notes from the school. All is well.', 'لا ملاحظات من المدرسة. الأمور على ما يرام.'))}</div></div>`;
}
