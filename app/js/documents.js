// Student documents (proposal slide 13): request, "my requests", and the issued
// certificate with its QR stamp. Office approvals (slide 19) live here too.
import { canPrint, printPage, api, tt, esc, ic, num, date, topbar, skeleton, emptyState, toast, sheet, errorText, logo, API_BASE } from './core.js';
import { state } from './family.js';
import { DOCS, docTitle, certificate } from './certificate.js';

const STATUS = {
  pending: ['warn', 'With the director', 'عند الإدارة', 'clock'],
  approved: ['warn', 'Being prepared', 'قيد التجهيز', 'doc'],
  ready: ['ok', 'Ready', 'جاهزة', 'checkCircle'],
  rejected: ['bad', 'Declined', 'لم يُعتمد', 'x'],
  revoked: ['plain', 'Withdrawn', 'مسحوبة', 'x'],
};
// Where the paper is now: asked, approved by the director, sent.
const road = s => (['pending', 'approved'].includes(s) ? `<ol class="road" data-at="${s === 'pending' ? 1 : 2}">${[tt('Asked', 'أُرسل الطلب'), tt('Director', 'موافقة الإدارة'), tt('Stamped and sent', 'ختم وإرسال')].map((x, i) => `<li class="${i < (s === 'pending' ? 1 : 2) ? 'done' : i === (s === 'pending' ? 1 : 2) ? 'now' : ''}">${x}</li>`).join('')}</ol>` : '');
const kidName = k => (k ? tt(k.first_name, (k.name_ar || '').split(' ')[0] || k.first_name) : '');

/* ================================================================ REQUEST + MY REQUESTS */
export async function documents(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Request a document', 'طلب وثيقة'))}${skeleton(4, 60)}</div>`;
  const list = await api(`/app/documents/${id}`);
  let chosen = 'enrolment';
  const kid = state.home?.children?.find(k => k.id === +id);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Request a document', 'طلب وثيقة'), { sub: esc(kidName(kid)) })}
    <div class="list" role="radiogroup" aria-label="${tt('Document type', 'نوع الوثيقة')}">${Object.entries(DOCS).filter(([k]) => k !== 'fees' || state.home?.user?.role === 'parent').map(([k, [en, ar, den, dar]]) => `
      <button class="item choice" role="radio" data-type="${k}" aria-checked="${k === chosen}"><span class="ico sm">${ic('doc')}</span><div class="grow"><b>${tt(en, ar)}</b><small>${tt(den, dar)}</small></div><span class="radio" aria-hidden="true">${ic('check')}</span></button>`).join('')}</div>
    <label class="label" for="purpose" data-why style="margin-top:14px"></label>
    <div class="field"><input id="purpose" maxlength="200"></div>
    <button class="btn" data-send>${ic('doc')}${tt('Send request', 'إرسال الطلب')}</button>
    <h2 class="section-title">${tt('My requests', 'طلباتي')}</h2>
    <div class="list">${list.map(d => {
      const [k, en, ar, icon] = STATUS[d.status]; const open = d.status === 'ready';
      const inner = `<span class="ico sm ${k === 'ok' ? 'ok' : ''}">${ic(icon)}</span><div class="grow"><b>${esc(docTitle(d, tt))}</b><small>${esc(d.ref)} · ${date(d.requested_at, { day: 'numeric', month: 'short' })}${d.reject_reason ? ' · ' + esc(d.reject_reason) : ''}</small></div><span class="pill ${k}">${tt(en, ar)}</span>`;
      return open ? `<a class="item" href="#/document/${d.id}">${inner}</a>` : `<div class="item${road(d.status) ? ' tall' : ''}">${inner}${road(d.status)}</div>`;
    }).join('') || emptyState('doc', tt('No requests yet.', 'لا توجد طلبات بعد.'))}</div>
  </div>`;
  const why = () => {
    root.querySelector('[data-why]').textContent = chosen === 'other' ? tt('Which paper do you need?', 'ما الورقة المطلوبة؟') : tt('What is it for? (optional)', 'الغرض من الوثيقة (اختياري)');
    root.querySelector('#purpose').placeholder = chosen === 'other' ? tt('e.g. a letter for the scholarship office', 'مثال: كتاب إلى مكتب المنح') : tt('e.g. for the embassy', 'مثال: لتقديمها إلى السفارة');
  }; why();
  const radios = [...root.querySelectorAll('[data-type]')];
  radios.forEach(b => b.addEventListener('click', () => { chosen = b.dataset.type; radios.forEach(r => r.setAttribute('aria-checked', String(r === b))); why(); }));
  root.querySelector('[data-send]').addEventListener('click', async e => {
    const btn = e.currentTarget, box = root.querySelector('#purpose');
    if (chosen === 'other' && !box.value.trim()) { toast(tt('Write which paper you need', 'اكتبوا الورقة المطلوبة'), '', 'x'); return box.focus(); }
    btn.disabled = true;
    try {
      const r = await api('/app/documents', { method: 'POST', body: { student_id: Number(id), type: chosen, purpose: root.querySelector('#purpose').value } });
      toast(tt('Request sent', 'تم إرسال الطلب'), tt(`Reference ${r.ref}. The director sees it first, then the office sends it here.`, `الرقم المرجعي ${r.ref}. توافق الإدارة أولاً، ثم يرسلها القسم المختص إليكم هنا.`));
      documents(root, id);
    } catch (err) {
      toast(err.code === 'already_requested' ? tt('This request is already in review', 'لديك طلب قيد المراجعة لهذه الوثيقة') : errorText(err), '', 'x');
      btn.disabled = false;
    }
  });
}

/* ================================================================ THE ISSUED DOCUMENT */
export async function document_(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Document', 'الوثيقة'))}${skeleton(1, 420)}</div>`;
  const { doc, content: c, qr, url } = await api(`/app/documents/view/${id}`);
  root.innerHTML = `<div class="screen">
    ${topbar((docTitle({ ...doc, title: c.title }, tt)))}
    ${certificate(doc, c, { tt, base: API_BASE, logo: logo(), qr })}
    <div class="btn-row no-print" style="margin-top:16px">${canPrint ? `<button class="btn navy-btn" data-print>${ic('print')}${tt('Save as PDF', 'حفظ PDF')}</button>` : ''}<a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">${ic('checkCircle')}${tt('Check', 'تحقق')}</a></div>
  </div>`;
  root.querySelector('[data-print]')?.addEventListener('click', printPage);
}

/* ================================================================ OFFICE APPROVALS (slide 19: "approve in one tap") */
export async function approvals(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Approvals', 'بانتظار الاعتماد'))}${skeleton(4, 70)}</div>`;
  const [rows, bus] = await Promise.all([api('/documents').catch(() => []), api('/transport/requests').catch(() => [])]);
  const pending = rows.filter(r => r.can_approve), prepare = rows.filter(r => r.can_issue), done = rows.filter(r => !r.can_approve && !r.can_issue).slice(0, 10);
  const busPending = bus.filter(r => r.status === 'pending');
  const PLAN = { monthly: ['Monthly', 'شهري'], term: ['Per term', 'فصلي'], yearly: ['Yearly', 'سنوي'] };
  const who = r => esc(tt(`${r.first_name} ${r.last_name}`, r.name_ar || r.first_name));
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Approvals', 'بانتظار الاعتماد'), { sub: tt(`${pending.length + busPending.length} waiting`, `${pending.length + busPending.length} بانتظار الاعتماد`) })}
    ${busPending.length ? `<h2 class="section-title">${tt('Bus registrations', 'التسجيل في الباص')}</h2><div class="list" style="margin-bottom:8px">${busPending.map(r => `<div class="card" style="margin:0"><div class="row"><span class="ico sm">${ic('bus')}</span><div class="grow"><b>${who(r)} · ${tt(`Bus ${r.bus_no}`, `الباص ${r.bus_no}`)}</b><small class="muted">${esc(tt(r.label_en, r.label_ar))} · ${esc(tt(r.stop_en, r.stop_ar))} · ${tt(...PLAN[r.plan])}</small></div></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-bus-no="${r.id}" style="min-height:44px">${tt('Decline', 'رفض')}</button><button class="btn" data-bus-ok="${r.id}" style="min-height:44px">${ic('check')}${tt('Approve', 'اعتماد')}</button></div></div>`).join('')}</div>` : ''}
    ${pending.length || !busPending.length ? `<h2 class="section-title">${tt('Documents', 'الوثائق')}</h2>` : ''}
    <div class="list">${pending.map(r => `<div class="card" style="margin:0" data-row="${r.id}">
      <div class="row"><span class="ico sm">${ic('doc')}</span><div class="grow"><b>${esc(docTitle(r, tt))} · ${who(r)}</b><small class="muted">${esc(tt(r.label_en, r.label_ar))} · ${esc(r.ref)} · ${date(r.requested_at, { day: 'numeric', month: 'short' })}</small>${r.purpose ? `<br><small>${esc(r.purpose)}</small>` : ''}</div></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-reject="${r.id}" style="min-height:44px">${tt('Decline', 'رفض')}</button><button class="btn" data-approve="${r.id}" style="min-height:44px">${ic('check')}${tt('Approve', 'اعتماد')}</button></div></div>`).join('')
      || (busPending.length || prepare.length ? '' : emptyState('checkCircle', tt('Nothing waiting. All caught up.', 'لا شيء بانتظار الاعتماد.')))}</div>
    ${prepare.length ? `<h2 class="section-title">${tt('Approved, waiting to be prepared', 'وافقت الإدارة عليها، بانتظار التجهيز')}</h2><div class="list">${prepare.map(r => `<a class="item" href="${esc(API_BASE)}/portal/#/documents?prepare=${r.id}" target="_blank" rel="noopener"><span class="ico sm">${ic('doc')}</span><div class="grow"><b>${esc(docTitle(r, tt))} · ${who(r)}</b><small>${tt('Open in the full system to stamp and send', 'افتحها في النظام الكامل للختم والإرسال')}</small></div>${ic('chevron')}</a>`).join('')}</div>` : ''}
    ${done.length ? `<h2 class="section-title">${tt('Recently handled', 'تمت معالجتها مؤخراً')}</h2><div class="list">${done.map(r => { const [k, en, ar] = STATUS[r.status]; return `<div class="item"><div class="grow"><b>${esc(docTitle(r, tt))} · ${who(r)}</b><small>${esc(r.ref)}</small></div><span class="pill ${k}">${tt(en, ar)}</span></div>`; }).join('')}</div>` : ''}
  </div>`;
  root.querySelectorAll('[data-bus-ok]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await api(`/transport/${b.dataset.busOk}/approve`, { method: 'POST' }); toast(tt('Approved', 'تم الاعتماد'), tt('The fee was added to the family finance record.', 'أُضيفت الرسوم إلى السجل المالي للعائلة.')); approvals(root); }
    catch (err) { toast(errorText(err), '', 'x'); b.disabled = false; }
  }));
  root.querySelectorAll('[data-bus-no]').forEach(b => b.addEventListener('click', async () => {
    try { await api(`/transport/${b.dataset.busNo}/reject`, { method: 'POST', body: {} }); toast(tt('Declined', 'تم الرفض')); approvals(root); } catch (err) { toast(errorText(err), '', 'x'); }
  }));
  root.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await api(`/documents/${b.dataset.approve}/approve`, { method: 'POST' }); toast(tt('Approved', 'تمت الموافقة'), tt('The department was told to prepare it.', 'وصلت إلى القسم المختص لتجهيزها.')); approvals(root); }
    catch (err) { toast(errorText(err), '', 'x'); b.disabled = false; }
  }));
  root.querySelectorAll('[data-reject]').forEach(b => b.addEventListener('click', () => {
    const s = sheet(`<h2>${tt('Decline request', 'رفض الطلب')}</h2><p class="muted" style="margin-bottom:12px">${tt('The family will see this reason.', 'ستظهر هذه الملاحظة للعائلة.')}</p>
      <div class="field"><input data-reason maxlength="300" placeholder="${tt('Reason (optional)', 'السبب (اختياري)')}"></div>
      <button class="btn danger" data-go>${tt('Decline', 'رفض')}</button>`);
    s.el.querySelector('[data-go]').addEventListener('click', async () => {
      try { await api(`/documents/${b.dataset.reject}/reject`, { method: 'POST', body: { reason: s.el.querySelector('[data-reason]').value } }); s.close(); toast(tt('Declined', 'تم الرفض')); approvals(root); }
      catch (err) { toast(errorText(err), '', 'x'); }
    });
  }));
}
