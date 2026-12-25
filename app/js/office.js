// Everyone who is not a teacher or family. Each home screen is built from the person's own
// permissions, so it holds what they can act on from a phone; the full tools are in the portal.
import { sep, shortMoney, api, tt, pick, esc, ic, num, pct, money, date, time, first, topbar, avatar, skeleton, emptyState, toast, sheet, errorText, showPosters, API_BASE } from './core.js';
import * as B from './bus.js';
import { roleName } from './app.js';

const STAGES = { kg: ['Nursery and KG', 'الحضانة والروضة'], primary: ['Primary', 'الابتدائي'], middle: ['Middle', 'الإعدادي'], secondary: ['Secondary', 'الثانوي'] };
const GOLD = [1, 2, 3, 4].map(i => `var(--step-${i})`);
const who = r => esc(tt(`${r.first_name} ${r.last_name}`, r.name_ar || `${r.first_name} ${r.last_name}`));
const link = (href, icon, title, sub = '', n = 0) => `<a class="item" href="${href}"><span class="ico sm">${ic(icon)}</span><div class="grow"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${n ? `<span class="pill warn">${n}</span>` : ''}${ic('chevron')}</a>`;
const hello = d => `<div class="hello">${avatar(d.user.name)}<div class="grow"><h1>${tt('Hello', 'أهلاً')} ${esc(first(d.user.name.replace(/^(Dr\.?|د\.)\s*/, '')))}</h1><div class="sub">${roleName(d.user.role)}</div></div>
  <a class="icon-btn" href="#/notifications" aria-label="${tt('Notifications', 'الإشعارات')}">${ic('bell')}${d.unread ? `<span class="dot">${d.unread}</span>` : ''}</a></div>`;
const portal = () => `<a class="item" href="${esc(API_BASE || '')}/portal/" target="_blank" rel="noopener"><span class="ico sm">${ic('web')}</span><div class="grow"><b>${tt('Open the full system', 'فتح النظام الكامل')}</b><small>${tt('All your tools, best on a larger screen', 'كل أدواتك، والأفضل على شاشة أكبر')}</small></div>${ic('chevron')}</a>`;
const facts = l => `<div class="stats">${l.map(([n, t]) => `<div class="stat"><b>${n}</b><span>${t}</span></div>`).join('')}</div>`;

export async function officeHome(root, me) {
  if (me.role === 'supervisor') return B.supervisorHome(root, me);
  root.innerHTML = `<div class="screen">${skeleton(1, 60)}${skeleton(4, 64)}</div>`;
  const d = await api('/app/home'), has = p => d.perms.includes(p), on = m => d.modules?.[m] !== false;
  if (me.role === 'owner') return ownerHome(root, d);
  const o = await api('/overview').catch(() => ({ kpis: {} })), k = o.kpis || {}, f = o.fees;
  const items = [
    has('clinic.edit') && on('clinic') && link('#/clinic', 'sparkle', tt('Record a clinic visit', 'تسجيل زيارة عيادة'), tt('The family is told at once', 'يصل الخبر إلى الأهل فوراً')),
    has('pickup.scan') && on('pickup') && link('#/gate', 'key', tt('Gate', 'البوابة'), tt('Scan a pickup code', 'امسح رمز الاستلام')),
    has('transport.view') && on('bus') && link('#/buses', 'bus', tt('Buses now', 'الباصات الآن'), tt('Trips, riders and phone numbers', 'الرحلات والركاب وأرقام المشرفين')),
    (has('documents.approve') || has('documents.issue') || has('documents.issue_fees') || has('transport.approve')) && link('#/approvals', 'doc', tt('Requests to approve', 'طلبات بانتظار الاعتماد'), tt('Documents and bus registrations', 'الوثائق والتسجيل في الباص'), d.pendingDocuments),
  ].filter(Boolean).join('');
  const nums = [f && [shortMoney(f.today), tt('received today', 'قُبض اليوم')], f && [shortMoney(f.overdue), tt('overdue', 'متأخر')], f && [num(k.pendingPayments ?? 0), tt('transfers to check', 'حوالات للتحقق')],
    !f && k.students != null && o.perGrade && [num(k.students), tt('students', 'طالب')], !f && k.attendance30 != null && [pct(k.attendance30), tt('attendance', 'الحضور')], !f && k.newApplications != null && [num(k.newApplications), tt('new applications', 'طلبات تسجيل')],
    !f && o.drafts && [num(o.drafts.length), tt('marks to approve', 'علامات للاعتماد')]].filter(Boolean).slice(0, 4);
  root.innerHTML = `<div class="screen">${hello(d)}<div data-posters></div>
    ${nums.length ? facts(nums) : ''}
    <div class="list" style="margin-top:12px">${items}${portal()}</div>
    ${d.upcoming?.length ? `<h2 class="section-title">${tt('Coming up', 'قريباً في المدرسة')}</h2><div class="list">${d.upcoming.map(e => `<div class="item"><span class="ico sm">${ic('calendar')}</span><div class="grow"><b>${esc(pick(e, 'title'))}</b><small>${date(e.start_date)}</small></div></div>`).join('')}</div>` : ''}</div>`;
  showPosters(root);
}

/* ================================================================ OWNER */
async function ownerHome(root, d) {
  const o = await api('/owner/office'), m = o.money, p = m.billed ? Math.round((m.collected / m.billed) * 100) : 0;
  root.innerHTML = `<div class="screen">${hello(d)}<div data-posters></div>
    <section class="owner"><div class="owner__top"><small>${tt('Collected this year', 'المحصّل هذا العام')}</small><b>${money(m.collected)}</b><div class="bar"><i style="width:${p}%"></i></div><small>${tt(`${p}% of ${money(m.billed)}`, `${p}% من ${money(m.billed)}`)}</small></div>
      <div class="owner__steps">${o.stages.map((s, i) => `<div style="--i:${i};--g:${GOLD[i]}"><b>${s.students}</b><span>${tt(...STAGES[s.stage])}</span></div>`).join('')}</div></section>
    <a class="banner" href="#/decisions" style="margin-top:12px;background:var(--gold);color:var(--on-gold)"><span class="ico" style="background:var(--navy);color:var(--gold-lit)">${ic('checkCircle')}</span><div class="grow"><b>${d.pendingApprovals ? tt(`${d.pendingApprovals} decisions waiting`, `${d.pendingApprovals} قرارات بانتظارك`) : tt('No decisions waiting', 'لا قرارات بانتظارك')}</b><span style="color:var(--navy)">${tt('Discounts, reversals and deletions', 'حسومات وعكس إيصالات وحذف ملفات')}</span></div>${ic('chevron')}</a>
    <div class="list" style="margin-top:12px">
      ${link('#/approvals', 'doc', tt('Documents and bus requests', 'الوثائق وطلبات الباص'), '', d.pendingDocuments)}
      ${d.modules?.bus === false ? '' : link('#/buses', 'bus', tt('Buses now', 'الباصات الآن'))}
      <button class="item" data-lock style="width:100%;text-align:start"><span class="ico sm" style="${o.lock?.on ? 'background:var(--bad-bg);color:var(--bad)' : ''}">${ic('lock')}</span><div class="grow"><b>${o.lock?.on ? tt('The system is locked: open it', 'النظام مقفل: افتحه') : tt('Lock the system', 'قفل النظام')}</b><small>${tt('For emergencies. The gate and buses keep working.', 'للطوارئ. البوابة والباصات تبقى تعمل.')}</small></div></button>
      ${portal()}</div></div>`;
  showPosters(root);
  root.querySelector('[data-lock]').addEventListener('click', () => {
    const on = !o.lock?.on;
    const s = sheet(`<h2>${on ? tt('Lock the system for everyone?', 'قفل النظام على الجميع؟') : tt('Open the system?', 'فتح النظام للجميع؟')}</h2>${on ? `<label class="field" style="margin-top:12px"><input data-reason maxlength="200" placeholder="${tt('Reason (people will see it)', 'السبب (يراه المستخدمون)')}" aria-label="${tt('Reason', 'السبب')}"></label>` : ''}<button class="btn ${on ? 'danger' : ''}" data-go style="margin-top:12px">${on ? tt('Lock now', 'قفل الآن') : tt('Open', 'فتح')}</button><button class="btn ghost" data-close style="margin-top:10px">${tt('Cancel', 'إلغاء')}</button>`);
    s.el.querySelector('[data-go]').addEventListener('click', async () => { try { await api('/owner/lock', { method: 'POST', body: { on, reason: s.el.querySelector('[data-reason]')?.value } }); s.close(); toast(on ? tt('Locked', 'تم القفل') : tt('Open again', 'فُتح النظام')); ownerHome(root, d); } catch (e) { toast(errorText(e), '', 'x'); } });
  });
}
const KIND = { discount: ['Discount', 'حسم'], reverse_payment: ['Reverse a receipt', 'عكس إيصال'], cancel_invoice: ['Cancel an invoice', 'إلغاء فاتورة'], delete_student: ['Delete a file', 'حذف ملف طالب'] };
export async function decisions(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Decisions', 'القرارات'))}${skeleton(3, 120)}</div>`;
  const rows = await api('/approvals'), wait = rows.filter(r => r.status === 'pending'), done = rows.filter(r => r.status !== 'pending').slice(0, 10);
  const name = a => esc(tt(a.summary.student, a.summary.student_ar || a.summary.student));
  root.innerHTML = `<div class="screen">${topbar(tt('Decisions', 'القرارات'), { sub: tt(`${wait.length} waiting`, `${wait.length} بانتظارك`) })}
    ${wait.map(a => `<div class="card" style="border-top:3px solid var(--gold)" data-id="${a.id}"><b style="font-size:16px">${tt(...KIND[a.kind])}: ${name(a)}</b><p style="margin:4px 0">${esc(a.reason)}</p>
      <p class="muted small">${a.amount ? `<b>${money(a.amount)}</b> ` : ''}${esc(a.summary.title || '')}${a.summary.new_amount != null ? `${sep()}${tt('becomes', 'تصبح')} ${money(a.summary.new_amount)}` : ''}<br>${tt('Asked by', 'الطلب من')} ${esc(a.requested_name || '')}</p>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-no>${tt('Decline', 'رفض')}</button><button class="btn" data-yes>${tt('Approve', 'موافقة')}</button></div></div>`).join('') || emptyState('checkCircle', tt('Nothing is waiting for you.', 'لا شيء بانتظارك.'))}
    ${done.length ? `<h2 class="section-title">${tt('Decided', 'طلبات منتهية')}</h2><div class="list">${done.map(a => `<div class="item"><div class="grow"><b>${tt(...KIND[a.kind])}: ${name(a)}</b><small>${a.amount ? money(a.amount) : ''}</small></div><span class="pill ${a.status === 'approved' ? 'ok' : 'bad'}">${{ approved: tt('Approved', 'موافَق عليه'), rejected: tt('Declined', 'مرفوض'), withdrawn: tt('Withdrawn', 'مسحوب') }[a.status]}</span></div>`).join('')}</div>` : ''}</div>`;
  const send = async (id, approve, note) => { try { await api(`/approvals/${id}/decide`, { method: 'POST', body: { approve, note } }); toast(approve ? tt('Approved', 'تمت الموافقة') : tt('Declined', 'تم الرفض')); decisions(root); } catch (e) { toast(errorText(e), '', 'x'); } };
  root.querySelectorAll('[data-id]').forEach(c => {
    c.querySelector('[data-yes]').addEventListener('click', e => { e.currentTarget.disabled = true; send(c.dataset.id, true); });
    c.querySelector('[data-no]').addEventListener('click', () => { const s = sheet(`<h2>${tt('Decline', 'رفض الطلب')}</h2><label class="field" style="margin-top:12px"><input data-n placeholder="${tt('Reason', 'السبب')}" aria-label="${tt('Reason', 'السبب')}"></label><button class="btn danger" data-go>${tt('Decline', 'رفض')}</button>`); s.el.querySelector('[data-go]').addEventListener('click', () => { const v = s.el.querySelector('[data-n]').value; s.close(); send(c.dataset.id, false, v); }); });
  });
}

/* ================================================================ BUSES */
export async function buses(root) {
  const rows = await api('/transport/live');
  root.innerHTML = `<div class="screen">${topbar(tt('Buses now', 'الباصات الآن'))}<div class="list">${rows.map(r => `<div class="card" style="margin:0"><div class="row"><span class="ico sm">${ic('bus')}</span><div class="grow"><b>${tt('Bus', 'باص')} ${esc(r.bus_no)}: ${esc(pick(r, 'name'))}</b><div class="muted small">${tt(`${r.riders} riders`, `${r.riders} راكباً`)}${r.trip ? `${sep()}${tt(`${r.trip.boarded} on board`, `صعد ${r.trip.boarded}`)}` : ''}</div></div><span class="pill ${r.trip?.status === 'running' ? 'ok' : 'plain'}">${r.trip?.status === 'running' ? tt('On the way', 'في الطريق') : r.trip ? tt('Finished', 'انتهت') : tt('Not started', 'لم ينطلق')}</span></div>${r.supervisor_phone || r.driver_phone ? `<a class="btn ghost" style="margin-top:12px;min-height:46px" href="tel:${esc((r.supervisor_phone || r.driver_phone).replace(/\s/g, ''))}">${ic('phone')}${tt('Call', 'اتصال')} ${esc(r.supervisor_phone ? r.supervisor_name : r.driver_name || '')}</a>` : ''}</div>`).join('')}</div></div>`;
}

/* ================================================================ CLINIC */
const OUT = { back_to_class: ['Back to class', 'عاد إلى الصف'], rest: ['Resting', 'يستريح'], sent_home: ['Sent home', 'أُرسل إلى البيت'], hospital: ['Hospital', 'مستشفى'] };
export async function clinic(root) {
  const rows = await api('/clinic/visits'); let kid = null, timer;
  root.innerHTML = `<div class="screen">${topbar(tt('Clinic', 'العيادة'))}
    <form class="card" novalidate><label class="field">${ic('user')}<input data-q autocomplete="off" placeholder="${tt('Student name', 'اسم الطالب')}" aria-label="${tt('Student name', 'اسم الطالب')}"></label><div class="list" data-hits></div><div data-warn></div>
      <label class="field"><input name="complaint" maxlength="300" placeholder="${tt('Complaint', 'الشكوى')}" aria-label="${tt('Complaint', 'الشكوى')}"></label>
      <label class="field"><input name="temperature" inputmode="decimal" placeholder="${tt('Temperature (optional)', 'الحرارة (اختياري)')}" aria-label="${tt('Temperature', 'الحرارة')}"></label>
      <label class="field"><input name="action" maxlength="500" placeholder="${tt('What was done', 'ما تم فعله')}" aria-label="${tt('What was done', 'ما تم فعله')}"></label>
      <div class="chips" data-out>${Object.entries(OUT).map(([k, v], i) => `<button type="button" data-o="${k}" aria-pressed="${i === 0}">${tt(...v)}</button>`).join('')}</div>
      <label class="row" style="margin:14px 0"><input type="checkbox" name="tell_family" style="width:22px;height:22px" checked> ${tt('Tell the family', 'إبلاغ الأهل')}</label><button class="btn">${tt('Save visit', 'حفظ الزيارة')}</button></form>
    <h2 class="section-title">${tt('Latest visits', 'آخر الزيارات')}</h2><div class="list">${rows.slice(0, 15).map(v => `<div class="item"><div class="grow"><b>${who(v)}</b><small>${esc(v.complaint)}${sep()}${date(v.at)} ${time(v.at)}</small></div><span class="pill plain">${tt(...OUT[v.outcome])}</span></div>`).join('')}</div></div>`;
  const form = root.querySelector('form'), hits = root.querySelector('[data-hits]'); let outcome = 'back_to_class';
  root.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { outcome = b.dataset.o; root.querySelectorAll('[data-o]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  form.querySelector('[data-q]').addEventListener('input', e => { clearTimeout(timer); kid = null; timer = setTimeout(async () => {
    const q = e.target.value.trim(); if (q.length < 2) { hits.innerHTML = ''; return; }
    const r = await api(`/r/students?size=5&q=${encodeURIComponent(q)}`);
    hits.innerHTML = r.rows.map(s => `<button type="button" class="item" data-id="${s.id}"><div class="grow"><b>${who(s)}</b><small>${esc(pick(s, 'class_label') || '')}</small></div></button>`).join('');
    hits.querySelectorAll('button').forEach(b => b.addEventListener('click', async () => { kid = r.rows.find(s => s.id === +b.dataset.id); e.target.value = tt(`${kid.first_name} ${kid.last_name}`, kid.name_ar || kid.first_name); hits.innerHTML = ''; const n = (await api(`/clinic/students/${kid.id}`)).student.medical_notes; root.querySelector('[data-warn]').innerHTML = n ? `<p class="pill bad" style="white-space:normal;margin:10px 0">${esc(n)}</p>` : ''; }));
  }, 250); });
  form.addEventListener('submit', async e => { e.preventDefault(); if (!kid) return toast(tt('Choose the student first', 'اختر الطالب أولاً'), '', 'x');
    const f = Object.fromEntries(new FormData(form)); try { const r = await api('/clinic/visits', { method: 'POST', body: { ...f, tell_family: !!f.tell_family, outcome, student_id: kid.id } }); toast(r.told ? tt('Saved, and the family was told', 'تم الحفظ وإبلاغ الأهل') : tt('Saved', 'تم الحفظ')); clinic(root); } catch (err) { toast(errorText(err), '', 'x'); } });
}
