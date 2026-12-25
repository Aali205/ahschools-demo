// Tools built for one job each: clinic, counselling, gate, buses, canteen day.
import { sep, api, esc, pick, t, tt, ic, can, nm, fmtDate, fmtDateTime, money, today, avatar, toast, drawer, errText, lookup, state } from './core.js';
import { head } from './views.js';

const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
const time = d => new Date(String(d).replace(' ', 'T') + 'Z').toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Damascus' });
const none = m => `<p class="muted" style="padding:14px 0;margin:0">${m}</p>`;

// A search box that returns one child from the lists this person may see.
function pickStudent(box, onPick) {
  box.innerHTML = `<div class="search-pick"><div class="search">${ic('search')}<input class="input" placeholder="${tt('Student name or number', 'اسم الطالب أو رقمه')}" aria-label="${tt('Student', 'الطالب')}" autocomplete="off"></div><div class="drop" hidden></div></div>`;
  const inp = $(box, 'input'), drop = $(box, '.drop'); let timer;
  inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => {
    const q = inp.value.trim(); if (q.length < 2) { drop.hidden = true; return; }
    const { rows } = await api(`/r/students?size=8&q=${encodeURIComponent(q)}`);
    drop.innerHTML = rows.map(s => `<button type="button" data-id="${s.id}">${esc(nm(s))} <small class="muted">${esc(pick(s, 'class_label') || '')}</small></button>`).join('') || `<div style="padding:10px 14px" class="muted">${tt('No match', 'لا نتائج')}</div>`; drop.hidden = false;
    $$(drop, 'button').forEach(b => b.addEventListener('click', () => { const s = rows.find(x => x.id == b.dataset.id); inp.value = nm(s); drop.hidden = true; onPick(s); }));
  }, 220); });
}

/* ================================================================= CLINIC */
const OUT = { back_to_class: ['ok', 'Back to class', 'عاد إلى الصف'], rest: ['info', 'Resting', 'يستريح'], sent_home: ['warn', 'Sent home', 'أُرسل إلى البيت'], hospital: ['bad', 'Hospital', 'مستشفى'] };
export async function clinic(root) {
  const [rows, alerts] = await Promise.all([api('/clinic/visits'), can('medical.view') ? api('/clinic/alerts') : []]), edit = can('clinic.edit');
  root.innerHTML = `${head(tt('Clinic', 'العيادة'), tt('Each visit stays in the child’s file. Families are told when it matters.', 'كل زيارة تُحفظ في ملف الطالب، ويُبلَّغ الأهل عند الحاجة.'))}
    <div class="two"><div>
      ${edit ? `<section class="sec card card__b"><h2 style="margin-bottom:12px">${tt('New visit', 'زيارة جديدة')}</h2><form class="form-grid"><div class="full" data-kid></div><div class="full" data-warn></div>
        <label class="lbl full">${tt('Complaint', 'الشكوى')}<input class="input" name="complaint" maxlength="300"></label><label class="lbl">${tt('Temperature', 'الحرارة')}<input class="input" name="temperature" type="number" step="0.1" min="30" max="45"></label><label class="lbl">${tt('Result', 'النتيجة')}<select class="select" name="outcome">${Object.entries(OUT).map(([k, v]) => `<option value="${k}">${tt(v[1], v[2])}</option>`).join('')}</select></label>
        <label class="lbl full">${tt('What was done', 'ما تم فعله')}<input class="input" name="action" maxlength="500"></label><label class="check full"><input type="checkbox" name="tell_family"> ${tt('Tell the family', 'إبلاغ الأهل')}</label><div class="full"><button class="btn">${tt('Save visit', 'حفظ الزيارة')}</button></div></form></section>` : ''}
      <section class="sec"><h2>${tt('Visits', 'الزيارات')}</h2><div class="card card__b" style="padding-block:4px"><div class="list">${rows.map(v => `<div><div class="grow"><b>${esc(nm(v))}</b> <small>${esc(pick(v, 'label') || '')}</small><br>${esc(v.complaint)}${v.temperature ? `${sep()}${v.temperature}°` : ''}${v.action ? `<br><small>${esc(v.action)}</small>` : ''}</div><div style="text-align:end"><span class="pill ${OUT[v.outcome][0]}">${tt(OUT[v.outcome][1], OUT[v.outcome][2])}</span><br><small>${fmtDateTime(v.at)}${v.family_told ? `<br>${tt('family told', 'أُبلغ الأهل')}` : ''}</small></div></div>`).join('') || none(tt('No visits yet.', 'لا زيارات بعد.'))}</div></div></section></div>
    <section class="sec"><h2>${tt('Children to watch', 'حالات صحية دائمة')}</h2><div class="card card__b" style="padding-block:4px"><div class="list">${alerts.map(s => `<div><div class="grow"><b>${esc(nm(s))}</b> <small>${esc(pick(s, 'label') || '')}</small><br>${esc(s.medical_notes)}</div>${edit ? `<button class="btn btn--ghost btn--sm" data-notes="${s.id}">${t('edit')}</button>` : ''}</div>`).join('') || none(t('nothing'))}</div></div></section></div>`;
  const form = $(root, 'form'); let kid = null;
  if (form) {
    pickStudent($(root, '[data-kid]'), async s => { kid = s; const d = await api(`/clinic/students/${s.id}`); $(root, '[data-warn]').innerHTML = `${d.student.medical_notes ? `<div class="alert bad">${esc(d.student.medical_notes)}</div>` : ''}<p style="margin:8px 0 0"><small class="muted">${esc(d.student.guardian_name || '')} <a href="tel:${esc(String(d.student.guardian_phone || '').replace(/\s/g, ''))}" dir="ltr">${esc(d.student.guardian_phone || '')}</a>${sep()}${tt(`${d.visits.length} earlier visits`, `${d.visits.length} زيارات سابقة`)}</small> <button type="button" class="linky" data-notes="${s.id}">${tt('Health notes', 'الملاحظات الصحية')}</button></p>`; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!kid) return toast(tt('Choose the student first', 'اختر الطالب أولاً'), true);
      const f = Object.fromEntries(new FormData(form));
      try { const r = await api('/clinic/visits', { method: 'POST', body: { ...f, tell_family: Boolean(f.tell_family), student_id: kid.id } }); toast(r.told ? tt('Saved, and the family was told', 'تم الحفظ وإبلاغ الأهل') : t('saved')); clinic(root); } catch (err) { toast(errText(err), true); }
    });
  }
  root.onclick = async e => {
    const b = e.target.closest('[data-notes]'); if (!b) return;
    const { student: s } = await api(`/clinic/students/${b.dataset.notes}`);
    const d = drawer({ title: tt('Health notes', 'الملاحظات الصحية'), body: `<p><b>${esc(nm(s))}</b></p><textarea class="textarea" data-t aria-label="${tt('Health notes', 'الملاحظات الصحية')}">${esc(s.medical_notes || '')}</textarea>`, footer: `<span></span><button class="btn" data-go>${t('save')}</button>` });
    $(d.el, '[data-go]').addEventListener('click', async () => { try { await api(`/clinic/students/${s.id}/notes`, { method: 'PUT', body: { medical_notes: $(d.el, '[data-t]').value } }); d.close(); toast(t('saved')); clinic(root); } catch (err) { toast(errText(err), true); } });
  };
}

/* ============================================================ COUNSELLING */
const PRI = { urgent: ['bad', 'Urgent', 'عاجل'], watch: ['warn', 'Watch', 'متابعة'], normal: ['', 'Normal', 'عادي'] };
export async function counsel(root) {
  const rows = await api('/counsel/cases'), edit = can('counsel.edit');
  root.innerHTML = `${head(tt('Counselling', 'الإرشاد النفسي'), tt('Confidential: only the counsellor and the owner. Every opening is recorded.', 'ملفات سرّية لا يراها إلا المرشد والمالك، وكل فتح لملف يُسجَّل.'), edit ? `<button class="btn" data-new>${ic('plus')}${tt('Open a case', 'فتح ملف')}</button>` : '')}
    <div class="card card__b" style="padding-block:4px"><div class="list">${rows.map(k => `<button class="linkrow" data-k="${k.id}" style="border:0;border-bottom:1px solid var(--line-2);background:none;text-align:start;cursor:pointer;width:100%;${k.status === 'closed' ? 'opacity:.6' : ''}">${avatar(nm(k))}<div class="grow"><b>${esc(nm(k))}</b> <small>${esc(pick(k, 'label') || '')}</small><br>${esc(k.topic)}</div><div style="text-align:end"><span class="pill ${k.status === 'closed' ? '' : PRI[k.priority][0]}">${k.status === 'closed' ? tt('Closed', 'مغلق') : tt(PRI[k.priority][1], PRI[k.priority][2])}</span><br><small>${k.next_session ? `${tt('Next', 'الجلسة القادمة')} ${fmtDate(k.next_session)}` : tt(`${k.notes} notes`, `${k.notes} ملاحظات`)}</small></div></button>`).join('') || none(tt('No cases.', 'لا ملفات.'))}</div></div>`;
  const open = async id => {
    const { case: k, notes } = await api(`/counsel/cases/${id}`), live = edit && k.status === 'open';
    const d = drawer({ wide: true, title: esc(nm(k)), onClose: () => counsel(root), body: `<p style="font-size:1.1rem"><b>${esc(k.topic)}</b></p><dl class="facts" style="margin-bottom:18px"><div><dt>${tt('Class', 'الشعبة')}</dt><dd>${esc(pick(k, 'label') || '')}</dd></div><div><dt>${tt('Guardian', 'ولي الأمر')}</dt><dd>${esc(k.guardian_name || '')} <span dir="ltr">${esc(k.guardian_phone || '')}</span></dd></div><div><dt>${tt('Opened', 'فُتح')}</dt><dd>${fmtDate(k.opened_at)}</dd></div></dl>
      ${live ? `<div class="form-grid" style="margin-bottom:16px"><label class="lbl">${tt('Priority', 'الأولوية')}<select class="select" data-pri>${Object.entries(PRI).map(([v, x]) => `<option value="${v}" ${v === k.priority ? 'selected' : ''}>${tt(x[1], x[2])}</option>`).join('')}</select></label><label class="lbl">${tt('Next session', 'الجلسة القادمة')}<input class="input" type="date" data-next value="${esc((k.next_session || '').slice(0, 10))}"></label><label class="lbl full">${tt('New note', 'ملاحظة جديدة')}<textarea class="textarea" data-note></textarea></label></div><button class="btn" data-add>${tt('Add note', 'إضافة الملاحظة')}</button>` : ''}
      <div class="list" style="margin-top:14px">${notes.map(n => `<div><div class="grow" style="white-space:pre-line">${esc(n.body)}<br><small>${esc(n.author_name || '')}${sep()}${fmtDateTime(n.at)}</small></div></div>`).join('')}</div>`,
      footer: edit ? `<span></span><button class="btn btn--ghost" data-st>${k.status === 'open' ? tt('Close the case', 'إغلاق الملف') : tt('Reopen', 'إعادة فتح')}</button>` : '' });
    const put = async body => { try { await api(`/counsel/cases/${id}`, { method: 'PUT', body }); toast(t('saved')); } catch (e) { toast(errText(e), true); } };
    $(d.el, '[data-pri]')?.addEventListener('change', e => put({ priority: e.target.value })); $(d.el, '[data-next]')?.addEventListener('change', e => put({ next_session: e.target.value }));
    $(d.el, '[data-add]')?.addEventListener('click', async () => { try { await api(`/counsel/cases/${id}/notes`, { method: 'POST', body: { body: $(d.el, '[data-note]').value } }); open(id); } catch (e) { toast(errText(e), true); } });
    $(d.el, '[data-st]')?.addEventListener('click', async () => { await put({ status: k.status === 'open' ? 'closed' : 'open' }); d.close(); });
  };
  $$(root, '[data-k]').forEach(b => b.addEventListener('click', () => open(b.dataset.k)));
  $(root, '[data-new]')?.addEventListener('click', () => {
    let kid = null;
    const d = drawer({ title: tt('Open a case', 'فتح ملف إرشاد'), body: `<form class="form-grid"><div class="full" data-kid></div><label class="lbl full">${tt('Topic', 'الموضوع')}<input class="input" name="topic" maxlength="200"></label><label class="lbl">${tt('Priority', 'الأولوية')}<select class="select" name="priority"><option value="normal">${tt('Normal', 'عادي')}</option><option value="watch">${tt('Watch', 'متابعة')}</option><option value="urgent">${tt('Urgent', 'عاجل')}</option></select></label><label class="lbl">${tt('Next session', 'الجلسة القادمة')}<input class="input" type="date" name="next_session"></label><label class="lbl full">${tt('First note', 'الملاحظة الأولى')}<textarea class="textarea" name="note"></textarea></label></form>`, footer: `<span></span><button class="btn" data-go>${tt('Open', 'فتح الملف')}</button>` });
    pickStudent($(d.el, '[data-kid]'), s => { kid = s; });
    $(d.el, '[data-go]').addEventListener('click', async () => { try { await api('/counsel/cases', { method: 'POST', body: { ...Object.fromEntries(new FormData($(d.el, 'form'))), student_id: kid?.id } }); d.close(); toast(t('saved')); counsel(root); } catch (e) { toast(errText(e), true); } });
  });
}

/* =================================================================== GATE */
export async function gate(root) {
  root.innerHTML = `${head(tt('Gate', 'البوابة'), tt('Scan the pickup code or type it. Hand over only after checking the ID.', 'امسح رمز الاستلام أو اكتبه، ولا تسلّم إلا بعد التحقق من الهوية.'))}
    <div class="two"><div><div class="scan"><video data-v playsinline muted hidden></video><form style="display:flex;gap:10px"><input class="input" data-code dir="ltr" autocomplete="off" aria-label="${tt('Pickup code', 'رمز الاستلام')}" placeholder="${tt('Pickup code', 'رمز الاستلام')}"><button class="btn" style="min-height:56px">${tt('Check', 'تحقق')}</button></form><button class="btn btn--ghost" style="margin-top:12px" data-cam hidden>${ic('qr')}${tt('Use the camera', 'استخدم الكاميرا')}</button></div><div data-out style="margin-top:16px" aria-live="polite"></div></div>
    <section class="sec"><h2>${tt('Handed over today', 'سُلّموا اليوم')}</h2><div class="card card__b" style="padding-block:4px" data-log></div></section></div>`;
  const inp = $(root, '[data-code]'), out = $(root, '[data-out]'); inp.focus();
  const log = async () => { if (!can('pickup.log')) { $(root, '[data-log]').innerHTML = none(tt('The record is kept by the office.', 'السجل لدى الإدارة.')); return; } const d = await api('/pickup/log'); $(root, '[data-log]').innerHTML = `<div class="list">${d.rows.slice(0, 30).map(r => `<div><div class="grow"><b>${esc(nm(r))}</b> <small>${esc(pick(r, 'label') || '')}</small><br><small>${tt('with', 'مع')} ${esc(r.person_name)}</small></div><small dir="ltr">${time(r.at)}</small></div>`).join('') || none(tt('Nobody yet.', 'لا أحد بعد.'))}</div>`; };
  const check = async code => {
    try {
      const r = await api('/pickup/scan', { method: 'POST', body: { code } });
      out.innerHTML = `<div class="scan-ok"><h2 style="font-size:1.5rem">${esc(r.person.name)}</h2><p>${r.person.relation === 'self' ? tt('Parent', 'وليّ الأمر') : `${esc(r.person.relation || '')}${sep()}${tt('authorised by', 'بتفويض من')} ${esc(r.parent.name)}`}</p>${r.children.map(k => `<label class="check" style="display:flex;padding:8px 0;font-size:1.05rem"><input type="checkbox" value="${k.id}" ${k.collected ? 'disabled' : 'checked'}> ${avatar(nm(k), k.photo)} <span><b>${esc(nm(k))}</b> <small class="muted">${esc(pick(k, 'label') || '')}${k.collected ? `${sep()}${tt('already left with', 'غادر مع')} ${esc(k.collected.person_name)}` : ''}</small></span></label>`).join('')}<button class="btn" style="width:100%;min-height:54px;margin-top:10px;font-size:1rem" data-hand>${tt('Hand over', 'تسليم')}</button></div>`;
      $(out, '[data-hand]').addEventListener('click', async e => { e.currentTarget.disabled = true; try { const x = await api('/pickup/handover', { method: 'POST', body: { code, student_ids: $$(out, 'input:checked').map(i => +i.value) } }); toast(tt(`${x.count} handed over, the parent was told`, `تم التسليم وإشعار وليّ الأمر`)); out.innerHTML = ''; inp.value = ''; inp.focus(); log(); } catch (err) { toast(errText(err), true); e.target.disabled = false; } });
    } catch (e) { out.innerHTML = `<div class="scan-bad" role="alert"><h2 style="font-size:1.4rem">${e.status === 410 ? tt('This code is no longer valid', 'هذا الرمز لم يعد سارياً') : e.status === 404 ? tt('Unknown code: do not hand over', 'رمز غير معروف: لا تسلّم الطالب') : esc(errText(e))}</h2><p style="margin:6px 0 0">${tt('Call the parent or the office.', 'اتصل بوليّ الأمر أو بالإدارة.')}</p></div>`; }
  };
  $(root, 'form').addEventListener('submit', e => { e.preventDefault(); if (inp.value.trim()) check(inp.value.trim()); });
  const cam = $(root, '[data-cam]');
  if ('BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia) { cam.hidden = false; cam.addEventListener('click', async () => {
    const v = $(root, '[data-v]');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }), det = new window.BarcodeDetector({ formats: ['qr_code'] }); let last = '';
      v.srcObject = st; v.hidden = false; cam.hidden = true; await v.play();
      const tick = setInterval(async () => { if (!v.isConnected) { clearInterval(tick); st.getTracks().forEach(x => x.stop()); return; } const hit = (await det.detect(v).catch(() => []))[0]?.rawValue; if (hit && hit !== last) { last = hit; check(hit); setTimeout(() => { last = ''; }, 5000); } }, 450);
    } catch { toast(tt('The camera is not available. Type the code.', 'الكاميرا غير متاحة. اكتب الرمز.'), true); }
  }); }
  log();
}
export async function pickupLog(root, params) {
  const d = await api(`/pickup/log?date=${params.get('date') || today()}`);
  root.innerHTML = `${head(tt('Pickup record', 'سجل التسليم'), tt('Who left, with whom, and who handed them over.', 'من غادر، ومع من، ومن سلّمه.'), `<input class="input" type="date" value="${d.date}" max="${today()}" aria-label="${tt('Date', 'التاريخ')}">`)}
    <div class="table-wrap"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th><th>${tt('Class', 'الشعبة')}</th><th>${tt('Collected by', 'استلمه')}</th><th>${tt('Handed over by', 'سلّمه')}</th><th>${tt('Time', 'الوقت')}</th></tr></thead><tbody>${d.rows.map(r => `<tr><td>${esc(nm(r))}</td><td>${esc(pick(r, 'label') || '')}</td><td>${esc(r.person_name)}${r.relation && r.relation !== 'self' ? ` <small class="muted">${esc(r.relation)}</small>` : ''}</td><td>${esc(r.handed_name || '')}</td><td dir="ltr">${time(r.at)}</td></tr>`).join('') || `<tr><td colspan="5" class="muted">${tt('No handovers on this day.', 'لا عمليات تسليم في هذا اليوم.')}</td></tr>`}</tbody></table></div>`;
  $(root, 'input[type=date]').addEventListener('change', e => { location.hash = `#/pickup-log?date=${e.target.value}`; });
}

/* ================================================================== BUSES */
export async function buses(root) {
  const rows = await api('/transport/live');
  root.innerHTML = `${head(tt('Buses now', 'الباصات الآن'), tt('Refreshes by itself every 20 seconds.', 'تتحدث وحدها كل 20 ثانية.'), can('transport.approve') ? `<a class="btn" href="#/transport">${tt('Registrations', 'طلبات التسجيل')}</a>` : '')}
    <div class="grid g-2">${rows.map(r => { const x = r.trip; return `<section class="card card__b"><header style="display:flex;justify-content:space-between;gap:10px"><h2>${tt('Bus', 'باص')} ${esc(r.bus_no)}: ${esc(pick(r, 'name'))}</h2><span class="pill ${x?.status === 'running' ? 'ok' : ''}">${x?.status === 'running' ? (x.kind === 'morning' ? tt('Going to school', 'في الطريق إلى المدرسة') : tt('Going home', 'في الطريق إلى البيوت')) : x ? tt('Trip finished', 'انتهت الرحلة') : tt('Not started', 'لم ينطلق')}</span></header>
      <div class="hb" style="grid-template-columns:auto 1fr auto"><span>${tt('Riders', 'الركاب')}</span><div class="bar"><i style="width:${Math.min(100, (r.riders / (r.capacity || 1)) * 100)}%"></i></div><b class="num">${r.riders} / ${r.capacity}</b></div>
      <dl class="facts"><div><dt>${tt('Supervisor', 'المشرف')}</dt><dd>${esc(r.supervisor_name || tt('not set', 'غير معيّن'))}${r.supervisor_phone ? ` <a href="tel:${esc(r.supervisor_phone.replace(/\s/g, ''))}" dir="ltr">${esc(r.supervisor_phone)}</a>` : ''}</dd></div><div><dt>${tt('Driver', 'السائق')}</dt><dd>${esc(r.driver_name || '–')}</dd></div>${x ? `<div><dt>${tt('On board / dropped / absent', 'صعد / نزل / غائب')}</dt><dd class="num">${x.boarded} / ${x.dropped} / ${x.absent}</dd></div>` : `<div><dt>${tt('Stops', 'المحطات')}</dt><dd>${r.stops}</dd></div>`}</dl></section>`; }).join('') || none(t('nothing'))}</div>`;
  const el = root.firstElementChild; setTimeout(() => { if (el?.isConnected && !document.querySelector('.drawer')) buses(root).catch(() => {}); }, 20000);
}

/* ================================================================ CANTEEN */
export async function canteenDay(root) {
  const d = await api('/canteen/today');
  root.innerHTML = `${head(tt('Canteen today', 'مبيعات المقصف اليوم'), `${money(d.total)}${sep()}${tt(`${d.count} sales`, `${d.count} عملية بيع`)}`)}
    <div class="two"><div class="table-wrap"><table class="t"><thead><tr><th>${tt('Student', 'الطالب')}</th><th>${tt('Items', 'الأصناف')}</th><th>${tt('Total', 'المجموع')}</th><th>${tt('Time', 'الوقت')}</th></tr></thead><tbody>${d.sales.map(s => `<tr><td>${esc(nm(s))}</td><td>${s.items.map(i => `${esc(pick(i, 'name'))} × ${i.qty}`).join(sep())}</td><td class="money">${money(s.total)}</td><td dir="ltr">${time(s.created_at)}</td></tr>`).join('') || `<tr><td colspan="4" class="muted">${tt('No sales yet today.', 'لا مبيعات اليوم بعد.')}</td></tr>`}</tbody></table></div>
    <section class="sec"><h2>${tt('Most sold', 'الأكثر مبيعاً')}</h2><div class="card card__b">${d.top.map(i => `<div class="hb"><span>${esc(pick(i, 'name'))}</span><div class="bar"><i style="width:${(i.qty / d.top[0].qty) * 100}%"></i></div><b>${i.qty}</b></div>`).join('') || none(t('nothing'))}</div></section></div>`;
}
