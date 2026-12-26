// The owner's office, decisions, permissions, subscription and emergency controls,
// plus "My permissions", which every member of staff can open.
import { sep, api, esc, L, pick, t, tt, ic, state, can, isOwner, roleName, stageName, STAGE, fmtDate, fmtDateTime, money, pct, today, avatar, pill, toast, confirmBox, drawer, errText, lang } from './core.js';
import { head, actText } from './views.js';

const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
export const refresh = () => dispatchEvent(new Event('hashchange'));
const STEP = [1, 2, 3, 4].map(i => `var(--step-${i})`);
const perCent = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const short = v => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })} ${tt('M', 'مليون')}` : Number(v).toLocaleString('en'));

// The four sections as rising steps, youngest first.
export const steps = list => `<div class="steps">${list.map((s, i) => `<${s.href ? `a href="${s.href}"` : 'div'} class="step" style="--i:${i};--g:${STEP[i + 4 - list.length] || STEP[3]}"><b>${stageName(s.stage)}</b><span class="n">${s.students}</span><small>${tt(`of ${s.capacity || '–'} places`, `من ${s.capacity || '–'} مقعداً`)}</small>
  ${s.rows ? `<dl>${s.rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}</${s.href ? 'a' : 'div'}>`).join('')}</div>`;

/* ========================================================= OWNER'S OFFICE */
const RISK = {
  subscription: r => (r.n < 0 ? tt('The AHSCHOOLS subscription has ended', 'انتهى اشتراك AHSCHOOLS') : tt(`The subscription ends in ${r.n} days`, `ينتهي الاشتراك خلال ${r.n} يوماً`)),
  seats: r => tt(`${r.n} students above the subscription`, `${r.n} طالب فوق عدد الاشتراك`),
  overdue30: r => tt(`${r.n} students are more than a month late: ${money(r.amount)}`, `${r.n} طالب متأخرون أكثر من شهر، بمجموع ${money(r.amount)}`),
  approvals: r => tt(`${r.n} requests wait for your decision`, `${r.n} طلبات بانتظار قرارك`),
  unmarked: r => tt(`Attendance not taken today in ${r.n} classes`, `لم يُسجَّل حضور اليوم في ${r.n} شعبة`),
  no_manager: r => tt(`No section manager: ${r.stages.map(stageName).join(', ')}`, `بلا مدير قسم: ${r.stages.map(stageName).join(sep())}`),
  custom: r => tt(`${r.n} people have personal permissions`, `${r.n} أشخاص لهم صلاحيات خاصة تختلف عن دورهم`),
  backup: () => tt('No backup in the last two days', 'لا نسخة احتياطية منذ يومين'),
};
export async function office(root) {
  const d = await api('/owner/office'), m = d.money, s = state.settings, p = perCent(m.collected, m.billed), max = Math.max(1, ...m.monthly.map(x => x.total));
  root.innerHTML = `<section class="office"><div class="office__top">
      <div><h1>${tt("Owner's office", 'مكتب المالك')}</h1><p>${esc(pick(s.school, 'name'))}${sep()}${tt('school year', 'العام الدراسي')} <span dir="ltr">${esc(s.academic_year?.name || '')}</span><br>${fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="office__money"><div class="row"><b class="num">${money(m.collected)}</b><small>${tt(`collected, of ${money(m.billed)}`, `محصّل من أصل ${money(m.billed)}`)}</small></div><div class="bar"><i style="width:${p}%"></i></div>
        <div class="row"><small>${tt(`${p}% of this year's fees`, `${p}% من أقساط العام`)}</small><small>${tt('This month', 'هذا الشهر')}: ${money(m.thisMonth)}</small></div></div></div>
      ${steps(d.stages.map(x => ({ ...x, rows: [[tt('Classes', 'الشعب'), x.classes], [tt('Attendance', 'الحضور'), pct(x.attendance)], [tt('Average', 'المعدل'), pct(x.average)], [tt('Manager', 'المدير'), esc(x.managers.map(h => h.name).join(sep()) || tt('none', 'لا يوجد'))]] })))}</section>
    <div class="two"><div>
      <section class="sec"><header><h2>${tt('Waiting for your decision', 'بانتظار قرارك')}</h2><a href="#/approvals">${tt('All decisions', 'كل القرارات')}</a></header><div data-papers>${d.approvals.map(paper).join('') || `<p class="muted">${tt('Nothing is waiting for you.', 'لا شيء بانتظارك الآن.')}</p>`}</div></section>
      <section class="sec"><h2>${tt('Collected by section', 'التحصيل حسب القسم')}</h2><div class="card card__b">${m.byStage.map(x => `<div class="hb"><span>${stageName(x.stage)}</span><div class="bar"><i style="width:${perCent(x.collected, x.billed)}%"></i></div><b class="num">${perCent(x.collected, x.billed)}%</b></div>`).join('')}
        <dl class="facts" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line-2)"><div><dt>${tt('Overdue', 'متأخر')}</dt><dd style="color:var(--bad)">${money(m.overdue)}</dd></div><div><dt>${tt('Families late', 'عائلات متأخرة')}</dt><dd>${m.overdueFamilies}</dd></div><div><dt>${tt('Discounts given', 'حسومات ممنوحة')}</dt><dd>${money(m.discounts)}</dd></div><div><dt>${tt('Reversed receipts', 'إيصالات معكوسة')}</dt><dd>${money(m.reversed)}</dd></div></dl></div></section>
      <section class="sec"><h2>${tt('Received each month', 'المقبوض كل شهر')}</h2><div class="card card__b">${m.monthly.map(x => `<div class="hb"><span>${fmtDate(x.month + '-01', { month: 'long' })}</span><div class="bar"><i style="width:${(x.total / max) * 100}%"></i></div><b class="num">${short(x.total)}</b></div>`).join('')}</div></section>
    </div><div>
      <section class="sec"><h2>${tt('Worth your attention', 'يستحق انتباهك')}</h2><div class="card card__b" style="padding-block:6px">${d.risks.map(r => `<a class="risk ${r.level}" href="#/${r.link}"><i></i><span>${RISK[r.key](r)}</span></a>`).join('') || `<p class="muted" style="padding:12px 0;margin:0">${tt('All clear.', 'كل شيء على ما يرام.')}</p>`}</div></section>
      <section class="sec"><h2>${tt('School leadership', 'قيادة المدرسة')}</h2><div class="card card__b" style="padding-block:6px"><div class="list">${d.leaders.map(u => `<div style="align-items:center">${avatar(u.name)}<div class="grow"><b>${esc(u.name)}</b><br><small>${roleName(u.role)}${u.last_login ? `${sep()}${tt('last seen', 'آخر دخول')} ${fmtDateTime(u.last_login)}` : `${sep()}${tt('has not signed in', 'لم يدخل بعد')}`}</small></div>${u.role === 'owner' ? '' : `<button class="icon-btn" data-as="${u.id}" title="${tt('See the system as', 'شاهد النظام بعين')} ${esc(u.name)}" aria-label="${tt('See the system as', 'شاهد النظام بعين')} ${esc(u.name)}">${ic('eye')}</button>`}</div>`).join('')}</div></div></section>
      <section class="sec"><header><h2>${tt('Sensitive actions', 'عمليات حساسة')}</h2><a href="#/activity">${tt('Full record', 'السجل الكامل')}</a></header><div class="card card__b" style="padding-block:6px"><div class="list">${d.sensitive.map(a => `<div><div class="grow"><b>${esc(a.user_name || '')}</b><br><small>${esc(actText(a))}</small></div><small>${fmtDateTime(a.created_at)}</small></div>`).join('') || `<p class="muted">${t('nothing')}</p>`}</div></div></section>
    </div></div>`;
  bindPapers(root); bindViewAs(root);
}
export async function viewAs(id) {
  try { await api('/owner/view-as', { method: 'POST', body: { user_id: id } }); location.hash = '#/'; location.reload(); } catch (e) { toast(errText(e), true); }
}
export const bindViewAs = root => $$(root, '[data-as]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); viewAs(+b.dataset.as); }));

/* ============================================================== DECISIONS */
const KIND = { discount: ['Discount', 'حسم'], reverse_payment: ['Reverse a receipt', 'عكس إيصال'], cancel_invoice: ['Cancel an invoice', 'إلغاء فاتورة'], delete_student: ['Delete a student file', 'حذف ملف طالب'] };
const STATUS = { pending: ['warn', 'Waiting for the owner', 'بانتظار المالك'], approved: ['ok', 'Approved', 'موافَق عليه'], rejected: ['bad', 'Declined', 'مرفوض'], withdrawn: ['', 'Withdrawn', 'مسحوب'] };
const seal = yes => `<svg class="stamp ${yes ? '' : 'no'}" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="60" cy="60" r="56" stroke-width="4"/><circle cx="60" cy="60" r="47" stroke-width="1.5"/><path d="M38 47h44M38 78h44" stroke-width="2"/><text x="60" y="69" text-anchor="middle" fill="currentColor" stroke="none" font-size="21" font-weight="800" font-family="Alexandria">${yes ? tt('AGREED', 'موافق') : tt('DECLINED', 'مرفوض')}</text></svg>`;
function paper(a) {
  const s = a.summary, [tone, en, ar] = STATUS[a.status];
  const facts = [[tt('Class', 'الشعبة'), esc(pick(s, 'class') || '–')], s.invoice_no && [tt('For', 'عن'), esc(s.title)], s.invoice_amount && [tt('Invoice', 'الفاتورة'), money(s.invoice_amount)], s.new_amount != null && [tt('Becomes', 'تصبح'), money(s.new_amount)], s.receipt_no && [tt('Receipt', 'الإيصال'), `<span dir="ltr">${esc(s.receipt_no)}</span>${sep()}${fmtDate(s.paid_on)}`]].filter(Boolean);
  return `<article class="paper" data-id="${a.id}" ${a.status === 'pending' ? '' : `data-state="${a.status}"`}><header><h3>${tt(...KIND[a.kind])}: ${esc(tt(s.student, s.student_ar))}</h3>${a.amount ? `<span class="amt num">${money(a.amount)}</span>` : ''}</header>
    <p class="why">${esc(a.reason)}</p><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="meta" style="margin:10px 0 0">${tt('Asked by', 'الطلب من')} ${esc(a.requested_name || '')}${sep()}${fmtDateTime(a.requested_at)}${a.status !== 'pending' ? `${sep()}<span class="pill ${tone}">${tt(en, ar)}</span>${a.decision_note ? ` ${esc(a.decision_note)}` : ''}` : ''}</p>
    ${a.status !== 'pending' ? '' : can('approvals.decide') ? `<footer><button class="btn" data-yes>${ic('stamp')}${tt('Approve', 'موافقة')}</button><button class="btn btn--ghost" data-no>${tt('Decline', 'رفض')}</button></footer>` : a.requested_by === state.user.id ? `<footer><span class="pill warn">${tt(en, ar)}</span><button class="btn btn--ghost btn--sm" data-back>${tt('Withdraw', 'سحب الطلب')}</button></footer>` : ''}</article>`;
}
function bindPapers(root) {
  const decide = async (el, approve, note) => {
    try { await api(`/approvals/${el.dataset.id}/decide`, { method: 'POST', body: { approve, note } }); el.querySelector('footer')?.remove(); el.insertAdjacentHTML('beforeend', seal(approve)); setTimeout(refresh, 1300); }
    catch (e) { toast(errText(e), true); }
  };
  $$(root, '.paper').forEach(el => {
    $(el, '[data-yes]')?.addEventListener('click', e => { e.currentTarget.disabled = true; decide(el, true); });
    $(el, '[data-no]')?.addEventListener('click', () => {
      const d = drawer({ title: tt('Decline the request', 'رفض الطلب'), body: `<label class="lbl">${tt('Reason (the person who asked will see it)', 'السبب (يراه صاحب الطلب)')}<textarea class="textarea" data-note></textarea></label>`, footer: `<span></span><button class="btn btn--danger" data-go>${tt('Decline', 'رفض')}</button>` });
      $(d.el, '[data-go]').addEventListener('click', () => { const v = $(d.el, '[data-note]').value; d.close(); decide(el, false, v); });
    });
    $(el, '[data-back]')?.addEventListener('click', async () => { try { await api(`/approvals/${el.dataset.id}/withdraw`, { method: 'POST' }); toast(tt('Withdrawn', 'تم سحب الطلب')); refresh(); } catch (e) { toast(errText(e), true); } });
  });
}
export async function approvals(root) {
  const rows = await api('/approvals'), own = can('approvals.decide'), wait = rows.filter(r => r.status === 'pending'), done = rows.filter(r => r.status !== 'pending');
  root.innerHTML = `${head(own ? tt('Decisions', 'القرارات') : tt('My requests to the owner', 'طلباتي إلى المالك'), own ? tt('Nothing here takes effect without your approval.', 'لا يُنفَّذ أي شيء هنا قبل موافقتك.') : tt('Discounts, reversed receipts, cancelled invoices and deleted files need the owner.', 'الحسم وعكس الإيصال وإلغاء الفاتورة وحذف الملف تحتاج موافقة المالك.'))}
    <section class="sec">${wait.map(paper).join('') || `<p class="muted">${tt('Nothing is waiting.', 'لا طلبات بالانتظار.')}</p>`}</section>
    ${done.length ? `<section class="sec"><h2>${tt('Decided', 'طلبات منتهية')}</h2>${done.map(paper).join('')}</section>` : ''}`;
  bindPapers(root);
}
// Staff send the request; the owner's own request takes effect at once.
export function ask(kind, id, { who = '', max = null, onDone } = {}) {
  const own = isOwner();
  const d = drawer({ title: tt(...KIND[kind]), body: `<div class="alert" style="margin-bottom:16px">${own ? tt('You are the owner: this takes effect at once and is recorded.', 'أنت المالك: يُنفَّذ القرار فوراً ويُسجَّل باسمك.') : tt('The owner decides. Nothing changes until then.', 'القرار للمالك، ولا يتغيّر شيء قبل موافقته.')}</div>
    <p><b>${esc(who)}</b></p><form class="form-grid">${kind === 'discount' ? `<label class="lbl full">${tt('Discount amount', 'مبلغ الحسم')}${max ? ` <small class="muted">${tt('up to', 'حتى')} ${money(max)}</small>` : ''}<input class="input" name="amount" type="number" min="1" max="${max || ''}"></label>` : ''}<label class="lbl full">${tt('Reason', 'السبب')}<textarea class="textarea" name="reason"></textarea></label></form>`,
    footer: `<span></span><button class="btn" data-go>${own ? tt('Carry out', 'تنفيذ القرار') : tt('Send to the owner', 'إرسال إلى المالك')}</button>` });
  $(d.el, '[data-go]').addEventListener('click', async e => {
    const b = e.currentTarget, f = $(d.el, 'form'); b.disabled = true;
    try { await api('/approvals', { method: 'POST', body: { kind, entity_id: id, amount: f.amount?.value, reason: f.reason.value } }); d.close(); toast(own ? tt('Done and recorded', 'تم التنفيذ والتسجيل') : tt('Sent to the owner', 'أُرسل إلى المالك')); onDone?.(); }
    catch (err) { toast(errText(err), true); b.disabled = false; }
  });
}

/* ============================================================ PERMISSIONS */
const SCOPE = { school: ['The whole school', 'المدرسة كلها'], stages: ['Only the sections set on their account', 'الأقسام المحددة في حسابه فقط'], classes: ['Only the classes they teach', 'الشعب التي يدرّسها فقط'], bus: ['Only their own bus', 'باصه فقط'], self: ['Only their own children', 'أبناؤه فقط'] };
const row = (p, on, { locked = false, note = '' } = {}) => `<div class="perm__row ${on ? '' : 'off'}"><span id="p-${p.key.replace('.', '-')}">${tt(p.en, p.ar)}${p.sensitive ? ` <span class="pill warn">${tt('sensitive', 'حساسة')}</span>` : ''}${note}</span><button class="sw" role="switch" aria-checked="${on}" aria-labelledby="p-${p.key.replace('.', '-')}" data-p="${p.key}" ${locked ? 'disabled' : ''}></button></div>`;
export async function permissions(root, params) {
  let m = await api('/owner/matrix'), mode = params.get('person') ? 'person' : 'role', role = params.get('role') || 'admin', person = params.get('person');
  root.innerHTML = `${head(tt('Permissions', 'الصلاحيات'), tt('Changes take effect at once, on every device. Only you see this page.', 'كل تغيير يسري فوراً على كل الأجهزة. هذه الصفحة لا يراها غيرك.'))}
    <div class="tabs" role="tablist">${[['role', tt('By role', 'حسب الدور')], ['person', tt('By person', 'حسب الشخص')], ['table', tt('Full table', 'الجدول الكامل')]].map(([k, l]) => `<button role="tab" data-m="${k}" aria-selected="${k === mode}">${l}</button>`).join('')}</div><div data-body></div>`;
  const body = $(root, '[data-body]');
  const roleView = () => {
    const r = m.roles.find(x => x.key === role), changed = r.perms.length !== r.defaults.length || r.perms.some(p => !r.defaults.includes(p));
    body.innerHTML = `<div class="perm"><div class="perm__roles">${m.roles.map(x => `<button data-k="${x.key}" aria-current="${x.key === role}"><span>${tt(x.en, x.ar)}</span><small>${x.people}</small></button>`).join('')}</div>
      <div><div class="perm__intro"><h2 style="font-size:1.4rem">${tt(r.en, r.ar)}</h2><p>${tt(r.does_en, r.does_ar)}</p>${lang() === 'ar' ? `<p class="muted">${r.not_ar}</p>` : ''}<p class="muted">${tt('Reaches', 'النطاق')}: ${tt(...SCOPE[r.scope])}${changed ? ` <button class="linky" data-reset>${tt('Return to the original permissions', 'العودة إلى الصلاحيات الأصلية')}</button>` : ''}</p></div>
      ${r.key === 'owner' ? `<div class="alert">${tt('The owner has everything. Nobody can take any of it away, not even by mistake.', 'المالك له كل شيء، ولا يستطيع أحد سحب أي صلاحية منه ولو بالخطأ.')}</div><br>` : r.family ? `<div class="alert">${tt('Families are not in the table: they only ever reach their own children.', 'الأهل والطلاب خارج الجدول: لا يصلون إلا إلى أبنائهم أو ملفهم.')}</div>` : ''}
      ${r.family ? '' : m.groups.filter(g => !g.ownerOnly || r.key === 'owner').map(g => `<section class="perm__group"><h3>${tt(g.en, g.ar)}</h3>${g.perms.map(p => { const on = r.perms.includes(p.key), def = r.defaults.includes(p.key); return row(p, on, { locked: r.fixed, note: on !== def ? ` <span class="pill info">${on ? tt('added by you', 'أضفتها أنت') : tt('removed by you', 'سحبتها أنت')}</span>` : '' }); }).join('')}</section>`).join('')}</div></div>`;
    $$(body, '[data-k]').forEach(b => b.addEventListener('click', () => { role = b.dataset.k; roleView(); }));
    $$(body, '[data-p]').forEach(b => b.addEventListener('click', async () => {
      try { const x = await api('/owner/matrix', { method: 'PUT', body: { role, perm: b.dataset.p, allow: b.getAttribute('aria-checked') !== 'true' } }); r.perms = x.perms; roleView(); $(body, `[data-p="${b.dataset.p}"]`).focus(); } catch (e) { toast(errText(e), true); }
    }));
    $(body, '[data-reset]')?.addEventListener('click', async () => { r.perms = (await api(`/owner/matrix/${role}/reset`, { method: 'POST' })).perms; roleView(); toast(t('saved')); });
  };
  const personView = async () => {
    const list = await api('/owner/people'); if (!list.some(p => p.id == person)) person = list[0]?.id;
    const draw = async () => {
      const u = await api(`/owner/people/${person}`), own = new Map(u.own.map(o => [o.perm, o.allow]));
      $(body, '[data-one]').innerHTML = `<div class="perm__intro"><h2 style="font-size:1.4rem">${esc(u.name)}</h2><p>${roleName(u.role)}${u.stages.length ? `: ${u.stages.map(stageName).join(sep())}` : ''}</p><p class="muted">${tt('Follows the role unless you change something here for this person alone.', 'يتبع صلاحيات دوره، إلا ما تغيّره هنا له وحده.')}</p><button class="btn btn--ghost btn--sm" data-as="${u.id}">${ic('eye')}${tt('See the system as this person', 'شاهد النظام بعينه')}</button></div>
        ${m.groups.filter(g => !g.ownerOnly).map(g => `<section class="perm__group"><h3>${tt(g.en, g.ar)}</h3>${g.perms.map(p => row(p, u.perms.includes(p.key), { locked: u.fixed, note: own.has(p.key) ? ` <span class="pill info">${tt('personal', 'خاصة به')}</span> <button class="linky" data-follow="${p.key}">${tt('follow the role', 'اتبع الدور')}</button>` : '' })).join('')}</section>`).join('')}`;
      const put = async (perm, allow) => { try { await api(`/owner/people/${u.id}`, { method: 'PUT', body: { perm, allow } }); await draw(); $(body, `[data-p="${perm}"]`)?.focus(); } catch (e) { toast(errText(e), true); } };
      $$(body, '[data-one] [data-p]').forEach(b => b.addEventListener('click', () => put(b.dataset.p, b.getAttribute('aria-checked') !== 'true')));
      $$(body, '[data-follow]').forEach(b => b.addEventListener('click', () => put(b.dataset.follow, null)));
      bindViewAs($(body, '[data-one]'));
    };
    const names = l => l.map(p => `<button data-u="${p.id}" aria-current="${p.id == person}"><span>${esc(p.name)}</span><small>${p.custom ? tt('personal', 'خاصة') : roleName(p.role)}</small></button>`).join('');
    body.innerHTML = `<div class="perm"><div><div class="search" style="margin-bottom:8px">${ic('search')}<input class="input" type="search" data-q placeholder="${tt('Name', 'ابحث بالاسم')}" aria-label="${tt('Name', 'الاسم')}"></div><div class="perm__roles" data-list>${names(list)}</div></div><div data-one></div></div>`;
    $(body, '[data-list]').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (!b) return; person = b.dataset.u; $$(body, '[data-u]').forEach(x => x.setAttribute('aria-current', x === b)); draw(); });
    $(body, '[data-q]').addEventListener('input', async e => { $(body, '[data-list]').innerHTML = names(await api(`/owner/people?q=${encodeURIComponent(e.target.value)}`)); });
    draw();
  };
  const tableView = () => {
    const rs = m.roles.filter(r => !r.family);
    body.innerHTML = `<p class="muted">${tt('Tick: allowed within the scope of the role. Star: the owner alone.', '✓ مسموح ضمن نطاق الدور. ★ للمالك وحده.')} <button class="btn btn--ghost btn--sm" onclick="print()">${ic('print')}${tt('Print', 'طباعة')}</button></p><div class="table-wrap"><table class="t mx"><thead><tr><th></th>${rs.map(r => `<th scope="col">${tt(r.en, r.ar)}</th>`).join('')}</tr></thead><tbody>
      ${m.groups.map(g => `<tr class="g"><td>${tt(g.en, g.ar)}</td><td colspan="${rs.length}"></td></tr>${g.perms.map(p => `<tr><td>${tt(p.en, p.ar)}</td>${rs.map(r => (r.perms.includes(p.key) ? (g.ownerOnly ? '<td class="own">★</td>' : '<td class="y">✓</td>') : '<td></td>')).join('')}</tr>`).join('')}`).join('')}</tbody></table></div>`;
  };
  const show = async () => { if (mode === 'role') roleView(); else if (mode === 'person') await personView(); else { m = await api('/owner/matrix'); tableView(); } };
  $$(root, '[data-m]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.m; $$(root, '[data-m]').forEach(x => x.setAttribute('aria-selected', x === b)); show(); }));
  await show();
}

/* ========================================================= MY PERMISSIONS */
export async function access(root) {
  const a = await api('/my/access');
  root.innerHTML = `${head(tt('My permissions', 'صلاحياتي'), `${L(a.name)}: ${L(a.does)}`)}
    <div class="card card__b" style="margin-bottom:18px"><dl class="facts"><div><dt>${tt('Reaches', 'النطاق')}</dt><dd>${a.stages?.length ? a.stages.map(stageName).join(sep()) : tt(...SCOPE[a.scope])}</dd></div>${lang() === 'ar' ? `<div style="grid-column:span 2"><dt>خارج صلاحياته</dt><dd>${a.not.ar}</dd></div>` : ''}</dl></div>
    <div class="grid g-2" style="align-items:start">${a.groups.filter(g => g.perms.some(p => p.allowed)).map(g => `<section class="perm__group" style="margin:0"><h3>${L(g)}</h3>${g.perms.filter(p => p.allowed).map(p => `<div class="perm__row"><span>${L(p)}${p.personal ? ` <span class="pill info">${tt('given to you personally', 'مُنحت لك شخصياً')}</span>` : ''}</span><span style="flex:none;color:var(--ok)">${ic('check', 'width="18"')}</span></div>`).join('')}</section>`).join('')}</div>
    ${isOwner() ? '' : `<p class="muted" style="margin-top:18px">${tt('Need something else? Only the owner can change permissions.', 'تحتاج صلاحية أخرى؟ المالك وحده يستطيع تغييرها.')}</p>`}`;
}

/* =========================================================== SUBSCRIPTION */
// Where a school reaches AHSCHOOLS. The guide (public/help/index.html, #contact) shows the same details.
const CONTACT = { email: 'alihussinakil@gmail.com', phones: ['+963 997 185 649', '+963 952 802 282'] };
export async function subscription(root) {
  const l = await api('/subscription'), used = perCent(l.total_days - Math.max(0, l.days_left), l.total_days);
  const S = { active: ['ok', tt('Active', 'فعّال')], grace: ['warn', tt('Ended: grace period', 'منتهٍ: فترة سماح')], readonly: ['bad', tt('Ended: reading only', 'منتهٍ: قراءة فقط')] }[l.state];
  const school = l.school || pick(state.settings.school, 'name') || '';
  const letter = `mailto:${CONTACT.email}?subject=${encodeURIComponent(tt(`AHSCHOOLS subscription: ${school}`, `اشتراك AHSCHOOLS: ${school}`))}&body=${encodeURIComponent(tt(`School: ${school}\nInstallation number: ${l.site}\nStudents: ${l.used}\nPackage we want: `, `المدرسة: ${school}\nرقم النسخة: ${l.site}\nعدد الطلاب: ${l.used}\nالباقة المطلوبة: `))}`;
  const contact = `<div class="card card__b" style="margin-top:18px"><h2>${tt('Contact AHSCHOOLS', 'التواصل مع AHSCHOOLS')}</h2><p class="muted">${tt('To subscribe, renew or get help. The email opens with your installation number already written.', 'للاشتراك أو التجديد أو المساعدة. يفتح الإيميل ورقم نسختكم مكتوب فيه.')}</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn" href="${esc(letter)}">${ic('mail')}<span dir="ltr">${CONTACT.email}</span></a>${CONTACT.phones.map(p => `<a class="btn btn--ghost" href="tel:${p.replace(/\s/g, '')}"><span dir="ltr">${p}</span></a>`).join('')}</div></div>`;
  root.innerHTML = `${head(tt('AHSCHOOLS subscription', 'اشتراك AHSCHOOLS'), tt('For the whole school, with no limit on staff or parents.', 'للمدرسة كلها، بلا حد لعدد الموظفين والأهالي.'))}
    <section class="office"><div class="office__top"><div><h1>${l.term ? tt(l.term_en, l.term_ar) : tt(l.plan_en, l.plan_ar)}</h1><p>${esc(l.school || pick(state.settings.school, 'name'))}</p></div>${l.owned ? `<div class="office__money"><div class="row"><b>${tt("Yours for good", "ملك المدرسة بلا تاريخ انتهاء")}</b></div><small>${tt("Since", "منذ")} ${fmtDate(l.start)}</small></div>` : `<div class="office__money"><div class="row"><b class="num">${l.days_left >= 0 ? tt(`${l.days_left} days left`, `باقي ${l.days_left} يوماً`) : tt('Ended', 'انتهى')}</b><span class="pill ${S[0]}">${S[1]}</span></div><div class="bar"><i style="width:${used}%"></i></div><div class="row"><small>${tt('From', 'من')} ${fmtDate(l.start)}</small><small>${tt('to', 'إلى')} ${fmtDate(l.end)}</small></div></div>`}</div></section>
    <div class="grid g-2" style="align-items:start"><div><div class="card card__b"><h2>${tt('Students', 'عدد الطلاب')}</h2><div class="hb" style="grid-template-columns:1fr auto"><div class="bar"><i style="width:${Math.min(100, perCent(l.used, l.seats))}%"></i></div><b class="num">${l.used} / ${l.seats}</b></div>
      ${l.owned ? '' : `<h2 style="margin-top:18px">${tt('If the subscription ends', 'إذا انتهى الاشتراك')}</h2><p>${tt(`The system keeps working until ${fmtDate(l.readonly_on)}, then it becomes reading only.`, `يبقى النظام يعمل كاملاً حتى ${fmtDate(l.readonly_on)}${sep()}ثم يصبح للقراءة فقط.`)}</p><p class="muted" style="margin:0">${tt('The gate, the buses, the clinic and exporting your data never stop.', 'البوابة والباصات والعيادة وتصدير بياناتكم لا تتوقف أبداً.')}</p>`}</div>${contact}</div>
    <div class="card card__b"><h2>${tt('Installation number', 'رقم النسخة')}</h2><p class="muted" style="margin-bottom:6px">${tt('Send it to AHSCHOOLS to receive your code.', 'أرسله إلى AHSCHOOLS لتستلم الرمز.')}</p><p><b dir="ltr" style="font-size:1.3rem;letter-spacing:.06em;user-select:all">${esc(l.site)}</b></p><h2>${tt('Activate or renew', 'التفعيل أو التجديد')}</h2><p class="muted">${tt('Paste the licence code you received from AHSCHOOLS.', 'ألصق رمز الترخيص الذي وصلك من AHSCHOOLS.')}</p><textarea class="textarea" dir="ltr" data-code aria-label="${tt('Licence code', 'رمز الترخيص')}" placeholder="AHS1.…"></textarea><button class="btn" style="margin-top:12px" data-go>${tt('Activate', 'تفعيل')}</button></div></div>`;
  $(root, '[data-go]').addEventListener('click', async () => { try { await api('/subscription/activate', { method: 'POST', body: { code: $(root, '[data-code]').value } }); toast(tt('Subscription activated', 'تم تفعيل الاشتراك')); setTimeout(() => location.reload(), 900); } catch (e) { toast(errText(e), true); } });
}

/* ============================================================== EMERGENCY */
export async function security(root) {
  const s = await api('/owner/state'), on = s.lock.on;
  root.innerHTML = `${head(tt('Emergency', 'الطوارئ'), tt('For a lost phone, a leaked password or a dispute. Only you can do this.', 'لجوال ضائع أو كلمة مرور مسرّبة أو أي حالة طارئة. لا يستطيع ذلك غيرك.'))}
    <div class="grid g-2" style="align-items:start"><div class="card card__b"><h2>${on ? tt('The system is locked', 'النظام مقفل الآن') : tt('Lock the system', 'قفل النظام')}</h2>
      ${on ? `<div class="alert bad">${esc(s.lock.reason || tt('No reason given', 'بلا سبب مكتوب'))}<br>${fmtDateTime(s.lock.at)}</div><button class="btn" style="margin-top:14px" data-lock="0">${ic('lock')}${tt('Open the system', 'فتح النظام')}</button>`
        : `<p>${tt('Everyone stops at once except you. The gate and the buses keep working for the children.', 'يتوقف الجميع فوراً ما عداك. وتبقى البوابة والباصات تعمل لأجل الأطفال.')}</p><label class="lbl">${tt('Reason (people will see it)', 'السبب (يراه المستخدمون)')}<input class="input" data-reason maxlength="200"></label><button class="btn btn--danger" style="margin-top:14px" data-lock="1">${ic('lock')}${tt('Lock now', 'قفل الآن')}</button>`}</div>
    <div class="card card__b"><h2>${tt('Sign everyone out', 'إخراج الجميع')}</h2><p>${tt(`${s.sessions} devices are signed in. Everyone will need their password again.`, `${s.sessions} أجهزة مسجّلة الدخول. سيحتاج كل شخص إلى كلمة مروره من جديد.`)}</p><p class="muted">${tt('Your device, the gate and the buses stay signed in.', 'يبقى جهازك والبوابة والباصات مسجّلين.')}</p><button class="btn btn--ghost" data-out>${ic('out')}${tt('Sign everyone out', 'إخراج الجميع')}</button></div>
    <div class="card card__b"><h2>${tt('Your recovery code', 'رمز استعادة حسابك')}</h2><p>${tt('Nobody can reset your password for you. Print this code and keep it in a safe place: it opens your account once if you forget the password.', 'لا أحد يستطيع إعادة كلمة مرورك. اطبع هذا الرمز واحفظه في مكان آمن: يعيد حسابك مرة واحدة إذا نسيتها.')}</p><p class="muted">${s.recovery ? tt(`You have a code from ${fmtDate(s.recovery)}. A new one cancels it.`, `لديك رمز منذ ${fmtDate(s.recovery)}. الرمز الجديد يلغيه.`) : tt('You do not have one yet.', 'ليس لديك رمز بعد.')}</p><div data-code></div><label class="lbl">${tt('Your password', 'كلمة مرورك')}<input class="input" type="password" dir="ltr" autocomplete="current-password" data-pw></label><button class="btn" style="margin-top:12px" data-newcode>${ic('key')}${tt('Make a code', 'إنشاء رمز')}</button></div></div>`;
  $(root, '[data-newcode]').addEventListener('click', async () => {
    try {
      const { code } = await api('/owner/recovery-code', { method: 'POST', body: { password: $(root, '[data-pw]').value } });
      $(root, '[data-pw]').value = '';
      $(root, '[data-code]').innerHTML = `<div class="recovery"><small>${tt('AHSCHOOLS: the owner’s recovery code', 'AHSCHOOLS: رمز استعادة حساب المالك')}</small><b dir="ltr">${esc(code)}</b><small>${esc(pick(state.settings.school, 'name'))}</small></div><p class="muted">${tt('It is shown only now. Print it or write it down.', 'يظهر الآن فقط. اطبعه أو اكتبه.')}</p><button class="btn btn--ghost" data-pr style="margin-bottom:14px">${ic('print')}${tt('Print', 'طباعة')}</button>`;
      $(root, '[data-pr]').addEventListener('click', () => { document.body.classList.add('print-code'); print(); document.body.classList.remove('print-code'); });
    } catch (e) { toast(errText(e), true); }
  });
  $(root, '[data-lock]').addEventListener('click', async e => {
    const go = e.currentTarget.dataset.lock === '1', reason = $(root, '[data-reason]')?.value;
    if (go && !(await confirmBox(tt('Lock the system for everyone now?', 'قفل النظام على الجميع الآن؟'), tt('Lock', 'قفل')))) return;
    try { await api('/owner/lock', { method: 'POST', body: { on: go, reason } }); toast(go ? tt('Locked', 'تم القفل') : tt('Open again', 'فُتح النظام')); refresh(); } catch (err) { toast(errText(err), true); }
  });
  $(root, '[data-out]').addEventListener('click', async () => { if (await confirmBox(tt('Sign everyone out?', 'إخراج الجميع من كل الأجهزة؟'), tt('Sign out', 'إخراج'))) { const r = await api('/owner/sign-out-all', { method: 'POST' }); toast(tt(`${r.count} devices signed out`, `تم إخراج ${r.count} جهازاً`)); refresh(); } });
}
