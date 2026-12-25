// Parent–teacher messages and meeting booking (proposal slides 9 and 20).
import { api, tt, esc, ic, date, time, ago, topbar, skeleton, emptyState, toast, sheet, errorText, first, avatar } from './core.js';
import { state } from './family.js';

const kid = c => tt(c.first_name, first(c.child_ar || c.name_ar) || c.first_name);
const PLACE = { school: ['At school', 'في المدرسة'], phone: ['By phone', 'عبر الهاتف'], online: ['Online', 'عبر الإنترنت'] };
// "2026-10-08T13:15" is school-local time; show it as written, not shifted by the phone's time zone.
const slotDay = s => date(s.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' });
const slotTime = s => s.slice(11, 16);

/* ================================================================ PARENT: the child's teachers */
export async function teachers(root, sid) {
  root.innerHTML = `<div class="screen">${topbar(tt('Teachers', 'المعلمون'))}${skeleton(4, 70)}</div>`;
  const [list, meetings] = await Promise.all([api(`/app/chat/teachers/${sid}`), api('/app/meetings')]);
  const child = state.home?.children?.find(k => k.id === +sid);
  const mine = meetings.filter(m => m.student_id === +sid);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Teachers & messages', 'المعلمون والرسائل'), { sub: child ? esc(tt(child.first_name, first(child.name_ar) || child.first_name)) : '' })}
    ${mine.length ? `<h2 class="section-title">${tt('Your meetings', 'مواعيدك')}</h2><div class="list" style="margin-bottom:6px">${mine.map(m => `<div class="item"><span class="ico sm ok">${ic('calendar')}</span><div class="grow"><b>${esc(tt(m.teacher_name, m.teacher_ar || m.teacher_name))}</b><small>${slotDay(m.starts_at)} · <span dir="ltr">${slotTime(m.starts_at)}</span> · ${tt(...PLACE[m.place])}</small></div><button class="btn ghost" data-cancel="${m.id}" style="min-height:38px;width:auto;padding:0 12px;font-size:13px">${tt('Cancel', 'إلغاء')}</button></div>`).join('')}</div>` : ''}
    <div class="list">${list.map(t => `<div class="card" style="margin:0">
      <div class="row">${avatar(tt(t.name_en, t.name_ar || t.name_en), t.photo)}<div class="grow"><b>${esc(tt(t.name_en, t.name_ar || t.name_en))}</b><div class="muted small">${t.is_homeroom ? tt('Homeroom teacher', 'مربي الصف') + (t.subjects_ar ? ' · ' : '') : ''}${esc(tt(t.subjects_en || '', t.subjects_ar || ''))}</div></div></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-chat="${t.user_id}" style="min-height:44px">${ic('msg')}${tt('Message', 'مراسلة')}</button>
      <button class="btn ${t.open_slots ? '' : 'ghost'}" data-book="${t.user_id}" style="min-height:44px" ${t.open_slots ? '' : 'disabled'}>${ic('calendar')}${t.open_slots ? tt('Book a meeting', 'حجز موعد') : tt('No free times', 'لا مواعيد متاحة')}</button></div></div>`).join('') || emptyState('users', tt('No teachers found for this class yet.', 'لم يُضف معلمون لهذه الشعبة بعد.'))}</div>
  </div>`;
  root.querySelectorAll('[data-chat]').forEach(b => b.addEventListener('click', async () => {
    try { const r = await api('/app/chat/start', { method: 'POST', body: { student_id: +sid, teacher_id: +b.dataset.chat } }); location.hash = `#/chat/${r.id}`; } catch (e) { toast(errorText(e), '', 'x'); }
  }));
  root.querySelectorAll('[data-book]').forEach(b => b.addEventListener('click', () => bookSheet(+b.dataset.book, +sid, () => teachers(root, sid))));
  root.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => {
    try { await api(`/app/meetings/${b.dataset.cancel}/cancel`, { method: 'POST' }); toast(tt('Meeting cancelled', 'تم إلغاء الموعد'), tt('The teacher was told.', 'تم إبلاغ المعلم.')); teachers(root, sid); } catch (e) { toast(errorText(e), '', 'x'); }
  }));
}

async function bookSheet(teacherId, sid, done) {
  const slots = await api(`/app/meetings/teacher/${teacherId}?student_id=${sid}`);
  const days = [...new Set(slots.map(s => s.starts_at.slice(0, 10)))];
  let picked = null;
  const sh = sheet(`<h2>${tt('Book a meeting', 'حجز موعد لقاء')}</h2>
    ${days.map(d => `<p class="label" style="margin-top:10px">${slotDay(d + 'T00:00')}</p><div class="chips" style="margin:0;padding:0;flex-wrap:wrap">${slots.filter(s => s.starts_at.startsWith(d)).map(s => `<button type="button" data-slot="${s.id}" aria-pressed="false" dir="ltr">${slotTime(s.starts_at)}</button>`).join('')}</div>`).join('') || `<p class="muted">${tt('No free times right now.', 'لا مواعيد متاحة حالياً.')}</p>`}
    <div class="field" style="margin-top:14px"><input data-note maxlength="300" placeholder="${tt('What would you like to discuss? (optional)', 'موضوع اللقاء (اختياري)')}"></div>
    <button class="btn" data-go disabled>${ic('calendar')}${tt('Confirm booking', 'تأكيد الحجز')}</button>`);
  sh.el.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => {
    picked = +b.dataset.slot; sh.el.querySelectorAll('[data-slot]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); sh.el.querySelector('[data-go]').disabled = false;
  }));
  sh.el.querySelector('[data-go]').addEventListener('click', async () => {
    try { await api(`/app/meetings/${picked}/book`, { method: 'POST', body: { student_id: sid, note: sh.el.querySelector('[data-note]').value } }); sh.close(); toast(tt('Meeting booked', 'تم حجز الموعد'), tt('The teacher was told.', 'تم إبلاغ المعلم.')); done(); }
    catch (e) { toast(e.code === 'slot_taken' ? tt('Someone just booked that time', 'حُجز هذا الموعد للتو') : errorText(e), '', 'x'); }
  });
}

/* ================================================================ CONVERSATIONS */
export async function inbox(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Messages', 'الرسائل'))}${skeleton(5, 64)}</div>`;
  const list = await api('/app/chat');
  const teacher = state.me?.role === 'teacher';
  root.innerHTML = `<div class="screen">${topbar(tt('Messages', 'الرسائل'))}
    <div class="list">${list.map(c => `<a class="item ${c.unread ? 'unread' : ''}" href="#/chat/${c.id}">${avatar(teacher ? c.parent_name : tt(c.teacher_name, c.teacher_ar || c.teacher_name))}
      <div class="grow"><b>${esc(teacher ? c.parent_name : tt(c.teacher_name, c.teacher_ar || c.teacher_name))}</b><small>${tt('About', 'بخصوص')} ${esc(kid(c))} · ${esc((c.last_body || '').slice(0, 60))}</small></div>
      <small class="faint">${ago(c.last_at)}</small></a>`).join('') || emptyState('msg', teacher ? tt('No messages yet. Parents can write to you from the app.', 'لا رسائل بعد. يمكن للأهالي مراسلتك من التطبيق.') : tt('No messages yet. Open a teacher from your child\'s page to write.', 'لا رسائل بعد. افتح صفحة المعلمين لمراسلتهم.'))}</div></div>`;
}

export async function conversation(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('Messages', 'الرسائل'))}${skeleton(5, 50)}</div>`;
  let d = await api(`/app/chat/${id}`);
  const meId = state.me?.id;
  const bubbles = () => d.messages.map(m => `<div class="bubble ${m.sender_id === meId ? 'me' : ''}"><p>${esc(m.body)}</p><small>${time(m.created_at)}${m.sender_id === meId && m.read_at ? ' · ' + tt('Read', 'مقروءة') : ''}</small></div>`).join('')
    || `<p class="muted small" style="text-align:center;margin:30px 0">${tt('Write the first message.', 'اكتب أول رسالة.')}</p>`;
  root.innerHTML = `<div class="screen chat-screen">
    ${topbar(tt(d.other.name, d.other.name_ar || d.other.name), { sub: `${tt('About', 'بخصوص')} ${esc(tt(d.child.first_name, first(d.child.name_ar) || d.child.first_name))}` })}
    <div class="bubbles" data-list>${bubbles()}</div>
    <form class="composer" data-form><input data-body maxlength="2000" autocomplete="off" placeholder="${tt('Write a message…', 'اكتب رسالة…')}" aria-label="${tt('Message', 'الرسالة')}"><button class="icon-btn" aria-label="${tt('Send', 'إرسال')}" style="background:var(--gold)">${ic('back', 'send')}</button></form>
  </div>`;
  const list = root.querySelector('[data-list]');
  const scroll = () => { const last = list.lastElementChild; last?.scrollIntoView({ block: 'end' }); };
  scroll();
  const input = root.querySelector('[data-body]');
  root.querySelector('[data-form]').addEventListener('submit', async e => {
    e.preventDefault();
    const body = input.value.trim(); if (!body) return;
    input.value = '';
    try { await api(`/app/chat/${id}`, { method: 'POST', body: { body } }); d = await api(`/app/chat/${id}`); list.innerHTML = bubbles(); scroll(); }
    catch (err) { input.value = body; toast(errorText(err), '', 'x'); }
  });
  // New replies appear while the conversation is open.
  const timer = setInterval(async () => {
    if (!document.body.contains(list)) return clearInterval(timer);
    const fresh = await api(`/app/chat/${id}`).catch(() => null);
    if (fresh && fresh.messages.length !== d.messages.length) { d = fresh; list.innerHTML = bubbles(); scroll(); }
  }, 6000);
}

/* ================================================================ TEACHER: meeting slots */
export async function teacherMeetings(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Meetings', 'مواعيد اللقاءات'))}${skeleton(5, 60)}</div>`;
  const slots = await api('/app/meetings');
  const days = [...new Set(slots.map(s => s.starts_at.slice(0, 10)))];
  const booked = slots.filter(s => s.status === 'booked').length;
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Meetings', 'مواعيد اللقاءات'), { sub: tt(`${booked} booked · ${slots.length - booked} free`, `${booked} محجوزة · ${slots.length - booked} متاحة`) })}
    <button class="btn navy-btn" data-new style="margin-bottom:14px">${ic('plus')}${tt('Publish free times', 'إضافة مواعيد متاحة')}</button>
    ${days.map(d => `<h2 class="section-title">${slotDay(d + 'T00:00')}</h2><div class="list">${slots.filter(s => s.starts_at.startsWith(d)).map(s => `<div class="item">
      <span class="ico sm ${s.status === 'booked' ? 'ok' : ''}"><b dir="ltr" style="font-size:11px">${slotTime(s.starts_at)}</b></span>
      <div class="grow">${s.status === 'booked' ? `<b>${esc(s.parent_name)} · ${esc(tt(s.first_name, first(s.name_ar) || s.first_name))}</b><small>${esc(s.note || tt(...PLACE[s.place]))}</small>` : `<b class="muted">${tt('Free', 'متاح')}</b><small>${tt(...PLACE[s.place])} · ${s.minutes} ${tt('min', 'د')}</small>`}</div>
      <button class="icon-btn" data-cancel="${s.id}" aria-label="${tt('Cancel', 'إلغاء')}" style="width:36px;height:36px">${ic('x')}</button></div>`).join('')}</div>`).join('') || emptyState('calendar', tt('No meeting times yet. Publish a few so parents can book.', 'لا مواعيد بعد. أضف بعض المواعيد ليحجز الأهالي.'))}
  </div>`;
  root.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => {
    try { await api(`/app/meetings/${b.dataset.cancel}/cancel`, { method: 'POST' }); toast(tt('Done', 'تم')); teacherMeetings(root); } catch (e) { toast(errorText(e), '', 'x'); }
  }));
  root.querySelector('[data-new]').addEventListener('click', () => {
    const next = new Date(Date.now() + 864e5); while (next.getDay() === 5 || next.getDay() === 6) next.setDate(next.getDate() + 1);
    const sh = sheet(`<h2>${tt('Publish free times', 'إضافة مواعيد متاحة')}</h2>
      <label class="label" for="md">${tt('Day', 'اليوم')}</label><div class="field"><input id="md" type="date" value="${next.toISOString().slice(0, 10)}"></div>
      <div class="btn-row"><div style="flex:1"><label class="label" for="mf">${tt('From', 'من')}</label><div class="field"><input id="mf" type="time" value="13:00"></div></div><div style="flex:1"><label class="label" for="mt">${tt('To', 'إلى')}</label><div class="field"><input id="mt" type="time" value="14:00"></div></div></div>
      <div class="btn-row"><div style="flex:1"><label class="label" for="ml">${tt('Each meeting', 'مدة اللقاء')}</label><div class="field"><select id="ml">${[10, 15, 20, 30].map(m => `<option value="${m}" ${m === 15 ? 'selected' : ''}>${m} ${tt('min', 'دقيقة')}</option>`).join('')}</select></div></div>
      <div style="flex:1"><label class="label" for="mp">${tt('Where', 'المكان')}</label><div class="field"><select id="mp">${Object.entries(PLACE).map(([k, v]) => `<option value="${k}">${tt(...v)}</option>`).join('')}</select></div></div></div>
      <button class="btn" data-go>${tt('Publish', 'نشر المواعيد')}</button>`);
    sh.el.querySelector('[data-go]').addEventListener('click', async () => {
      try {
        const r = await api('/app/meetings/slots', { method: 'POST', body: { date: sh.el.querySelector('#md').value, from: sh.el.querySelector('#mf').value, to: sh.el.querySelector('#mt').value, minutes: +sh.el.querySelector('#ml').value, place: sh.el.querySelector('#mp').value } });
        sh.close(); toast(tt(`${r.created} times published`, `تم نشر ${r.created} مواعيد`)); teacherMeetings(root);
      } catch (e) { toast(errorText(e), '', 'x'); }
    });
  });
}
