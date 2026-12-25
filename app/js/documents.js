// Student documents (proposal slide 13): request, "my requests", and the issued
// certificate with its QR stamp. Office approvals (slide 19) live here too.
import { canPrint, printPage, api, tt, esc, ic, num, date, topbar, skeleton, emptyState, toast, sheet, errorText, logo } from './core.js';
import { state } from './family.js';

export const DOCS = {
  transcript: ['Transcript', 'تسلسل دراسي', 'Your child\'s classes by year', 'الصفوف التي درسها الطالب في كل عام'],
  enrolment: ['Enrolment certificate', 'إفادة قيد', 'Confirms your child studies here this year', 'تثبت أن الطالب مسجّل في المدرسة هذا العام'],
  marksheet: ['Mark sheet', 'كشف درجات', 'Published results by term', 'النتائج المنشورة لكل فصل'],
  conduct: ['Conduct certificate', 'شهادة سلوك', 'Good conduct and attendance', 'حسن السيرة والسلوك والمواظبة'],
};
const STATUS = {
  pending: ['warn', 'In review', 'قيد المراجعة', 'clock'],
  ready: ['ok', 'Ready to download', 'جاهزة للتحميل', 'checkCircle'],
  rejected: ['bad', 'Declined', 'لم يُعتمد', 'x'],
  revoked: ['plain', 'Withdrawn', 'مسحوبة', 'x'],
};
const kidName = k => (k ? tt(k.first_name, (k.name_ar || '').split(' ')[0] || k.first_name) : '');

/* ================================================================ REQUEST + MY REQUESTS */
export async function documents(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Request a document', 'طلب وثيقة'))}${skeleton(4, 60)}</div>`;
  const list = await api(`/app/documents/${id}`);
  let chosen = 'enrolment';
  const kid = state.home?.children?.find(k => k.id === +id);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Request a document', 'طلب وثيقة'), { sub: esc(kidName(kid)) })}
    <div class="list" role="radiogroup" aria-label="${tt('Document type', 'نوع الوثيقة')}">${Object.entries(DOCS).map(([k, [en, ar, den, dar]]) => `
      <button class="item choice" role="radio" data-type="${k}" aria-checked="${k === chosen}"><span class="ico sm">${ic('doc')}</span><div class="grow"><b>${tt(en, ar)}</b><small>${tt(den, dar)}</small></div><span class="radio" aria-hidden="true">${ic('check')}</span></button>`).join('')}</div>
    <label class="label" for="purpose" style="margin-top:14px">${tt('What is it for? (optional)', 'الغرض من الوثيقة (اختياري)')}</label>
    <div class="field"><input id="purpose" maxlength="200" placeholder="${tt('e.g. for the embassy', 'مثال: لتقديمها إلى السفارة')}"></div>
    <button class="btn" data-send>${ic('doc')}${tt('Send request', 'إرسال الطلب')}</button>
    <h2 class="section-title">${tt('My requests', 'طلباتي')}</h2>
    <div class="list">${list.map(d => {
      const [k, en, ar, icon] = STATUS[d.status]; const [ten, tar] = DOCS[d.type]; const open = d.status === 'ready';
      const inner = `<span class="ico sm ${k === 'ok' ? 'ok' : ''}">${ic(icon)}</span><div class="grow"><b>${tt(ten, tar)}</b><small>${esc(d.ref)} · ${date(d.requested_at, { day: 'numeric', month: 'short' })}${d.reject_reason ? ' · ' + esc(d.reject_reason) : ''}</small></div><span class="pill ${k}">${tt(en, ar)}</span>`;
      return open ? `<a class="item" href="#/document/${d.id}">${inner}</a>` : `<div class="item">${inner}</div>`;
    }).join('') || emptyState('doc', tt('No requests yet.', 'لا توجد طلبات بعد.'))}</div>
  </div>`;
  const radios = [...root.querySelectorAll('[data-type]')];
  radios.forEach(b => b.addEventListener('click', () => { chosen = b.dataset.type; radios.forEach(r => r.setAttribute('aria-checked', String(r === b))); }));
  root.querySelector('[data-send]').addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const r = await api('/app/documents', { method: 'POST', body: { student_id: Number(id), type: chosen, purpose: root.querySelector('#purpose').value } });
      toast(tt('Request sent', 'تم إرسال الطلب'), tt(`Reference ${r.ref}. You will be notified when it is ready.`, `الرقم المرجعي ${r.ref}. سيصلك إشعار عند جاهزيتها.`));
      documents(root, id);
    } catch (err) {
      toast(err.code === 'already_requested' ? tt('This request is already in review', 'لديك طلب قيد المراجعة لهذه الوثيقة') : errorText(err), '', 'x');
      btn.disabled = false;
    }
  });
}

/* ================================================================ THE ISSUED DOCUMENT */
function certificateText(type, c) {
  const s = c.student, f = s.gender === 'f';
  const name = tt(s.name_en, s.name_ar || s.name_en), cls = tt(s.class_en, s.class_ar || s.class_en);
  const who = f ? 'الطالبة' : 'الطالب';
  return {
    enrolment: tt(`This is to certify that ${name} (student no. ${s.student_no}) is enrolled at ${c.school.name_en} in ${cls} for the academic year ${c.year}. Issued at the request of the family.`,
      `تشهد إدارة ${c.school.name_ar} بأن ${who} ${name} ${f ? 'ذات' : 'ذا'} الرقم المدرسي ${s.student_no} ${f ? 'مسجّلة' : 'مسجّل'} لدينا في ${cls} للعام الدراسي ${c.year}، وقد أُعطيت ${f ? 'لها' : 'له'} هذه الإفادة بناءً على طلب ${f ? 'وليّ أمرها' : 'وليّ أمره'}.`),
    conduct: tt(`This is to certify that ${name}, of ${cls}, is known to us for good conduct and behaviour.${c.attendance?.rate != null ? ` Attendance this year: ${c.attendance.rate}%.` : ''}`,
      `تشهد إدارة ${c.school.name_ar} بأن ${who} ${name} في ${cls} ${f ? 'حسنة' : 'حسن'} السيرة والسلوك.${c.attendance?.rate != null ? ` نسبة المواظبة هذا العام ${c.attendance.rate}%.` : ''}`),
    transcript: tt(`Study record of ${name} (student no. ${s.student_no}), enrolled on ${s.enrolled_on || '–'}.`,
      `السجل الدراسي ${f ? 'للطالبة' : 'للطالب'} ${name} ${f ? 'ذات' : 'ذي'} الرقم المدرسي ${s.student_no}، تاريخ التسجيل ${s.enrolled_on || '–'}.`),
    marksheet: tt(`Published results of ${name}, ${cls}, academic year ${c.year}.`,
      `النتائج المنشورة ${f ? 'للطالبة' : 'للطالب'} ${name}، ${cls}، العام الدراسي ${c.year}.`),
  }[type];
}
function certificateTable(type, c) {
  if (type === 'transcript') return `<table class="doc-table"><tr><th>${tt('Year', 'العام')}</th><th>${tt('Class', 'الصف')}</th></tr>${c.history.map(h => `<tr><td>${esc(h.year)}</td><td>${esc(tt(h.class_en, h.class_ar))}</td></tr>`).join('')}</table>`;
  if (type === 'marksheet') return c.terms.map(t => `<p class="doc-sub">${tt(`Term ${t.term}`, t.term === 1 ? 'الفصل الأول' : 'الفصل الثاني')}</p>
    <table class="doc-table">${t.subjects.map(r => `<tr><td>${esc(tt(r.name_en, r.name_ar))}</td><td class="num">${num(r.avg)}</td></tr>`).join('')}<tr class="tot"><td>${tt('Average', 'المعدل')}</td><td class="num">${num(t.overall)}</td></tr></table>`).join('')
    || `<p class="muted">${tt('No published results yet.', 'لا توجد نتائج منشورة بعد.')}</p>`;
  return '';
}

export async function document_(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Document', 'الوثيقة'))}${skeleton(1, 420)}</div>`;
  const { doc, content: c, qr, url } = await api(`/app/documents/view/${id}`);
  const [ten, tar] = DOCS[doc.type];
  root.innerHTML = `<div class="screen">
    ${topbar(tt(ten, tar))}
    <article class="doc">
      <header><img src="${esc(logo())}" alt=""><div><b>${esc(tt(c.school.name_en, c.school.name_ar))}</b><small>${esc(tt(c.school.address_en, c.school.address_ar) || '')}</small></div></header>
      <h2>${tt(ten, tar)}</h2>
      <p class="doc-body">${esc(certificateText(doc.type, c))}</p>
      ${certificateTable(doc.type, c)}
      <div class="doc-sign"><div><small>${tt('School director', 'مديرة المدرسة')}</small><b>${esc(tt(c.school.director_en, c.school.director_ar))}</b></div><div><small>${tt('Issued on', 'تاريخ الإصدار')}</small><b dir="ltr">${esc(c.issued_on)}</b></div></div>
      <footer><div class="qr" role="img" aria-label="${tt('QR code to verify this document', 'رمز QR للتحقق من الوثيقة')}">${qr}</div>
        <div><b style="color:var(--ok)">${tt('Verified document', 'وثيقة موثّقة')}</b><small>${tt('Scan the code to check it is genuine', 'امسح الرمز للتحقق من صحة الوثيقة')}</small><small dir="ltr">${esc(doc.ref)} · ${esc(doc.verify_code)}</small></div></footer>
    </article>
    <div class="btn-row no-print" style="margin-top:16px">${canPrint ? `<button class="btn navy-btn" data-print>${ic('print')}${tt('Save as PDF', 'حفظ PDF')}</button>` : ''}<a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">${ic('checkCircle')}${tt('Check', 'تحقق')}</a></div>
  </div>`;
  root.querySelector('[data-print]')?.addEventListener('click', printPage);
}

/* ================================================================ OFFICE APPROVALS (slide 19: "approve in one tap") */
export async function approvals(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Approvals', 'بانتظار الاعتماد'))}${skeleton(4, 70)}</div>`;
  const [rows, bus] = await Promise.all([api('/documents').catch(() => []), api('/transport/requests').catch(() => [])]);
  const pending = rows.filter(r => r.status === 'pending'), done = rows.filter(r => r.status !== 'pending').slice(0, 10);
  const busPending = bus.filter(r => r.status === 'pending');
  const PLAN = { monthly: ['Monthly', 'شهري'], term: ['Per term', 'فصلي'], yearly: ['Yearly', 'سنوي'] };
  const who = r => esc(tt(`${r.first_name} ${r.last_name}`, r.name_ar || r.first_name));
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Approvals', 'بانتظار الاعتماد'), { sub: tt(`${pending.length + busPending.length} waiting`, `${pending.length + busPending.length} بانتظار الاعتماد`) })}
    ${busPending.length ? `<h2 class="section-title">${tt('Bus registrations', 'التسجيل في الباص')}</h2><div class="list" style="margin-bottom:8px">${busPending.map(r => `<div class="card" style="margin:0"><div class="row"><span class="ico sm">${ic('bus')}</span><div class="grow"><b>${who(r)} · ${tt(`Bus ${r.bus_no}`, `الباص ${r.bus_no}`)}</b><small class="muted">${esc(tt(r.label_en, r.label_ar))} · ${esc(tt(r.stop_en, r.stop_ar))} · ${tt(...PLAN[r.plan])}</small></div></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-bus-no="${r.id}" style="min-height:44px">${tt('Decline', 'رفض')}</button><button class="btn" data-bus-ok="${r.id}" style="min-height:44px">${ic('check')}${tt('Approve', 'اعتماد')}</button></div></div>`).join('')}</div>` : ''}
    ${pending.length || !busPending.length ? `<h2 class="section-title">${tt('Documents', 'الوثائق')}</h2>` : ''}
    <div class="list">${pending.map(r => `<div class="card" style="margin:0" data-row="${r.id}">
      <div class="row"><span class="ico sm">${ic('doc')}</span><div class="grow"><b>${tt(DOCS[r.type][0], DOCS[r.type][1])} · ${who(r)}</b><small class="muted">${esc(tt(r.label_en, r.label_ar))} · ${esc(r.ref)} · ${date(r.requested_at, { day: 'numeric', month: 'short' })}</small>${r.purpose ? `<br><small>${esc(r.purpose)}</small>` : ''}</div></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-reject="${r.id}" style="min-height:44px">${tt('Decline', 'رفض')}</button><button class="btn" data-approve="${r.id}" style="min-height:44px">${ic('check')}${tt('Approve', 'اعتماد')}</button></div></div>`).join('')
      || (busPending.length ? '' : emptyState('checkCircle', tt('Nothing waiting. All caught up.', 'لا شيء بانتظار الاعتماد.')))}</div>
    ${done.length ? `<h2 class="section-title">${tt('Recently handled', 'تمت معالجتها مؤخراً')}</h2><div class="list">${done.map(r => { const [k, en, ar] = STATUS[r.status]; return `<div class="item"><div class="grow"><b>${tt(DOCS[r.type][0], DOCS[r.type][1])} · ${who(r)}</b><small>${esc(r.ref)}</small></div><span class="pill ${k}">${tt(en, ar)}</span></div>`; }).join('')}</div>` : ''}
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
    try { await api(`/documents/${b.dataset.approve}/approve`, { method: 'POST' }); toast(tt('Approved', 'تم الاعتماد'), tt('The family has been notified.', 'تم إشعار العائلة.')); approvals(root); }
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
