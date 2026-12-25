// Teacher screens (proposal slide 9): today's lessons, one-minute attendance,
// and marks entered as a draft, then approved and published to families.
import { api, tt, pick, esc, ic, num, date, today, first, topbar, avatar, skeleton, emptyState, toast, sheet, errorText, showPosters } from './core.js';

let home_ = null;
const classById = id => home_?.classes.find(c => c.id === Number(id));

/* ================================================================ HOME */
export async function home(root) {
  root.innerHTML = `<div class="screen">${skeleton(1, 60)}${skeleton(4, 64)}</div>`;
  const d = home_ = await api('/app/home');
  const unmarked = d.classes.filter(c => !c.marked_today), on = m => d.modules?.[m] !== false;
  root.innerHTML = `<div class="screen">
    <div class="hello">${avatar(d.user.name)}<div class="grow"><h1>${tt('Good day', 'يوم سعيد')}${tt(', ', '، ')}${esc(first(d.user.name))}</h1><div class="sub">${date(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
      <a class="icon-btn" href="#/notifications" aria-label="${tt('Notifications', 'الإشعارات')}">${ic('bell')}${d.unread ? `<span class="dot">${d.unread}</span>` : ''}</a></div>
    <div data-posters></div>
    <a class="banner" href="#/t/attendance${unmarked[0] ? `?class=${unmarked[0].id}` : ''}"><span class="ico gold">${ic('calendar')}</span><div class="grow">
      <b>${unmarked.length ? tt(`${unmarked.length} classes still to mark`, `${unmarked.length} شعب بانتظار تسجيل الحضور`) : tt('Attendance done for today', 'تم تسجيل الحضور لكل شعبك اليوم')}</b>
      <span>${tt('Present, absent or late in one tap', 'حاضر أو غائب أو متأخر بلمسة واحدة')}</span></div>${ic('chevron')}</a>
    <div class="tiles" style="margin-top:12px">
      <a class="tile" href="#/t/attendance"><span class="ico">${ic('calendar')}</span><b>${tt('Take attendance', 'تسجيل الحضور')}</b></a>
      ${on('kg') && d.classes.some(c => c.stage === 'kg') ? `<a class="tile" href="#/t/kg"><span class="ico">${ic('sparkle')}</span><b>${tt('Nursery report', 'تقرير الروضة')}</b></a>` : ''}
      ${on('pickup') ? `<a class="tile" href="#/gate"><span class="ico">${ic('key')}</span><b>${tt('Pickup gate', 'بوابة الاستلام')}</b></a>` : ''}
      ${on('chat') ? `<a class="tile" href="#/t/messages"><span class="ico">${ic('msg')}</span><b>${tt('Messages', 'الرسائل')}</b></a>` : ''}
      ${on('chat') ? `<a class="tile" href="#/t/meetings"><span class="ico">${ic('calendar')}</span><b>${tt('Meetings', 'مواعيد اللقاءات')}</b></a>` : ''}
      <a class="tile" href="#/t/marks"><span class="ico">${ic('chart')}</span>${d.drafts ? `<span class="soon" style="background:var(--gold-soft);color:var(--warn)">${tt(`${d.drafts} drafts`, `${d.drafts} مسودة`)}</span>` : ''}<b>${tt('Enter marks', 'رصد العلامات')}</b></a>
    </div>
    <h2 class="section-title">${tt('Today', 'حصص اليوم')}</h2>
    <div class="list">${d.today.map(l => `<a class="item" href="#/t/attendance?class=${l.class_id}"><span class="ico sm" style="background:${esc(l.color)};color:#fff;font-weight:700">${l.period}</span><div class="grow"><b>${esc(pick(l, 'name'))}</b><small>${esc(pick(l, 'label'))}</small></div>${ic('chevron')}</a>`).join('') || emptyState('grid', tt('No lessons today.', 'لا حصص اليوم.'))}</div>
    <h2 class="section-title">${tt('My classes', 'شعبي')}</h2>
    <div class="list">${d.classes.map(c => `<a class="item" href="#/t/attendance?class=${c.id}"><span class="ico sm">${ic('users')}</span><div class="grow"><b>${esc(pick(c, 'label'))}</b><small>${c.students} ${tt('students', 'طالب')}${c.is_homeroom ? ' · ' + tt('Homeroom', 'مربي الصف') : ''}</small></div><span class="pill ${c.marked_today ? 'ok' : 'warn'}">${c.marked_today ? tt('Marked', 'مُسجّل') : tt('Not yet', 'لم يُسجّل')}</span></a>`).join('')}</div>
  </div>`;
  showPosters(root);
}

// Brings the selected class chip into view (the row scrolls sideways).
const showActiveChip = root => root.querySelector('.chips [aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
const classChips = (active, key = 'class') => `<div class="chips" role="group" aria-label="${tt('Class', 'الشعبة')}">${home_.classes.map(c => `<button data-${key}="${c.id}" aria-pressed="${c.id === Number(active)}">${esc(pick(c, 'label'))}</button>`).join('')}</div>`;
async function ensureHome() { if (!home_) home_ = await api('/app/home'); }

/* ================================================================ ATTENDANCE (slide 9, right phone) */
const ORDER = ['present', 'absent', 'late', 'excused'];
const LABEL = { present: ['Present', 'حاضر'], absent: ['Absent', 'غائب'], late: ['Late', 'متأخر'], excused: ['Excused', 'بعذر'] };
export async function attendance(root, _id, params) {
  await ensureHome();
  const cls = Number(params.get('class')) || home_.classes.find(c => !c.marked_today)?.id || home_.classes[0]?.id;
  if (!cls) { root.innerHTML = `<div class="screen">${topbar(tt('Attendance', 'تسجيل الحضور'))}${emptyState('users', tt('You have no classes yet.', 'لا توجد شعب مسندة إليك بعد.'))}</div>`; return; }
  root.innerHTML = `<div class="screen">${topbar(tt('Take attendance', 'تسجيل الحضور'))}${skeleton(1, 80)}${skeleton(6, 60)}</div>`;
  const rows = await api(`/attendance?class_id=${cls}&date=${today()}`);
  const already = rows.some(r => r.status);
  const marks = new Map(rows.map(r => [r.id, r.status || 'present'])); // everyone starts present
  const c = classById(cls);
  const draw = () => {
    const count = k => [...marks.values()].filter(v => v === k).length;
    root.querySelector('[data-counters]').innerHTML = `<div class="c-ok"><b class="num">${count('present')}</b>${tt('Present', 'حاضر')}</div><div class="c-bad"><b class="num">${count('absent')}</b>${tt('Absent', 'غائب')}</div><div class="c-warn"><b class="num">${count('late')}</b>${tt('Late', 'متأخر')}</div>`;
  };
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Take attendance', 'تسجيل الحضور'), { sub: `${esc(pick(c, 'label'))} · ${date(today(), { weekday: 'long' })}` })}
    ${classChips(cls)}
    <div class="counters" data-counters></div>
    ${already ? `<p class="pill ok" style="margin-bottom:12px">${ic('check')}${tt('Already saved today. Changes update the families.', 'تم الحفظ اليوم. أي تعديل يُرسل للأهالي.')}</p>` : ''}
    <div class="list">${rows.map(s => `<div class="item"><span class="avatar" style="width:40px;height:40px;font-size:16px;background:var(--gold-soft)">${esc(tt(s.first_name, s.name_ar || s.first_name)[0])}</span>
      <div class="grow"><b>${esc(tt(`${s.first_name} ${s.last_name}`, s.name_ar || s.first_name))}</b></div>
      <button class="mark-btn ${marks.get(s.id)}" data-s="${s.id}" aria-label="${esc(s.first_name)}">${tt(...LABEL[marks.get(s.id)])}</button></div>`).join('')}</div>
    <div class="sticky-foot"><button class="btn" data-save>${ic('check')}${tt('Save and notify parents', 'حفظ وإشعار الأهل')}</button></div>
  </div>`;
  draw();
  showActiveChip(root);
  root.querySelectorAll('[data-class]').forEach(b => b.addEventListener('click', () => location.replace(`#/t/attendance?class=${b.dataset.class}`)));
  root.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
    const id = Number(b.dataset.s);
    const next = ORDER[(ORDER.indexOf(marks.get(id)) + 1) % ORDER.length];
    marks.set(id, next);
    b.className = `mark-btn ${next}`; b.textContent = tt(...LABEL[next]);
    navigator.vibrate?.(8);
    draw();
  }));
  root.querySelector('[data-save]').addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const r = await api('/attendance', { method: 'POST', body: { class_id: cls, date: today(), records: [...marks].map(([student_id, status]) => ({ student_id, status })) } });
      toast(tt('Attendance saved', 'تم حفظ الحضور'), r.notified ? tt(`${r.notified} family notifications sent`, `أُرسل ${r.notified} إشعاراً للأهالي`) : tt('No changes to send', 'لا تغييرات جديدة للإرسال'));
      home_ = null; await ensureHome();
      const next = home_.classes.find(x => !x.marked_today);
      location.replace(next ? `#/t/attendance?class=${next.id}` : '#/home');
    } catch (err) { toast(errorText(err), '', 'x'); btn.disabled = false; }
  });
}

/* ================================================================ MARKS (slide 9, left phone) */
export async function marks(root, _id, params) {
  await ensureHome();
  const cls = Number(params.get('class')) || home_.classes[0]?.id;
  root.innerHTML = `<div class="screen">${topbar(tt('Enter marks', 'رصد العلامات'))}${skeleton(5, 64)}</div>`;
  const d = await api(`/app/teacher/assessments?class_id=${cls}`);
  const c = classById(cls);
  const subj = id => d.subjects.find(s => s.id === id);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Enter marks', 'رصد العلامات'), { sub: esc(pick(c, 'label')) })}
    ${classChips(cls)}
    ${d.subjects.length ? `<button class="btn navy-btn" data-new style="margin-bottom:14px">${ic('plus')}${tt('New assessment', 'تقييم جديد')}</button>` : ''}
    <div class="list">${d.assessments.map(a => `<a class="item" href="#/t/grade/${a.id}?class=${cls}"><span class="ico sm" style="background:${esc(subj(a.subject_id)?.color || '#e3a625')}22">${ic('chart')}</span>
      <div class="grow"><b>${esc(a.title)}</b><small>${esc(pick(subj(a.subject_id), 'name'))} · ${tt('out of', 'من')} ${num(a.max_score)} · ${a.scored}/${a.students}</small></div>
      <span class="pill ${a.published ? 'ok' : 'warn'}">${a.published ? tt('Published', 'منشور') : tt('Draft', 'مسودة')}</span></a>`).join('') || emptyState('chart', d.subjects.length ? tt('No assessments yet. Create one to start.', 'لا تقييمات بعد. أنشئ تقييماً للبدء.') : tt('You do not teach a subject in this class.', 'لا تدرّس مادة في هذه الشعبة.'))}</div>
  </div>`;
  showActiveChip(root);
  root.querySelectorAll('[data-class]').forEach(b => b.addEventListener('click', () => location.replace(`#/t/marks?class=${b.dataset.class}`)));
  root.querySelector('[data-new]')?.addEventListener('click', () => {
    const s = sheet(`<h2>${tt('New assessment', 'تقييم جديد')}</h2><p class="muted small" style="margin-bottom:14px">${esc(pick(c, 'label'))}</p>
      <form data-f novalidate>
        <label class="label" for="t">${tt('Title', 'العنوان')}</label><div class="field"><input id="t" name="title" required placeholder="${tt('e.g. Quiz 2', 'مثال: اختبار قصير 2')}"></div>
        <label class="label" for="s">${tt('Subject', 'المادة')}</label><div class="field"><select id="s" name="subject_id">${d.subjects.map(x => `<option value="${x.id}">${esc(pick(x, 'name'))}</option>`).join('')}</select></div>
        <div class="btn-row"><div style="flex:1"><label class="label" for="m">${tt('Out of', 'العلامة العظمى')}</label><div class="field"><input id="m" name="max_score" type="number" inputmode="numeric" value="20" min="1"></div></div>
        <div style="flex:1"><label class="label" for="tm">${tt('Term', 'الفصل')}</label><div class="field"><select id="tm" name="term"><option value="1">${tt('Term 1', 'الفصل الأول')}</option><option value="2">${tt('Term 2', 'الفصل الثاني')}</option></select></div></div></div>
        <button class="btn">${tt('Create and enter marks', 'إنشاء ورصد العلامات')}</button></form>`);
    s.el.querySelector('[data-f]').addEventListener('submit', async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      if (!f.title.trim()) return e.target.title.focus();
      try {
        const r = await api('/r/assessments', { method: 'POST', body: { ...f, class_id: cls, type: 'quiz', weight: 1, date: today(), published: 0 } });
        s.close(); location.hash = `#/t/grade/${r.id}?class=${cls}`;
      } catch (err) { toast(errorText(err), '', 'x'); }
    });
  });
}

export async function grade(root, id, params) {
  await ensureHome();
  const cls = Number(params.get('class'));
  root.innerHTML = `<div class="screen">${topbar(tt('Enter marks', 'رصد العلامات'))}${skeleton(6, 60)}</div>`;
  const list = await api(`/app/teacher/assessments?class_id=${cls}`);
  const a = list.assessments.find(x => x.id === Number(id));
  if (!a) { root.innerHTML = `<div class="screen">${topbar(tt('Enter marks', 'رصد العلامات'))}${emptyState('chart', tt('This assessment was not found.', 'لم يُعثر على هذا التقييم.'))}</div>`; return; }
  const gb = await api(`/gradebook?class_id=${cls}&subject_id=${a.subject_id}&term=${a.term}`);
  const val = new Map(gb.scores.filter(s => s.assessment_id === a.id).map(s => [s.student_id, s.score]));
  const sub = list.subjects.find(s => s.id === a.subject_id);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Enter marks', 'رصد العلامات'))}
    <div class="card navy"><b style="font-size:17px">${esc(pick(sub, 'name'))} · ${esc(a.title)}</b><div class="muted small">${esc(pick(classById(cls), 'label'))} · ${tt('out of', 'من')} ${num(a.max_score)}</div></div>
    <div class="list" style="margin-top:12px">${gb.students.map(s => `<div class="item"><span class="avatar" style="width:40px;height:40px;font-size:16px;background:var(--gold-soft)">${esc(tt(s.first_name, s.name_ar || s.first_name)[0])}</span>
      <div class="grow"><b>${esc(tt(`${s.first_name} ${s.last_name}`, s.name_ar || s.first_name))}</b></div>
      <input class="score-in num" data-st="${s.id}" type="number" inputmode="decimal" min="0" max="${a.max_score}" step="0.5" value="${val.get(s.id) ?? ''}" aria-label="${esc(s.first_name)}"></div>`).join('')}</div>
    <div class="sticky-foot">
      <div class="row" style="margin-bottom:10px"><span class="grow muted">${tt('Current average', 'المعدل الحالي')}</span><b class="num" data-avg style="color:var(--ok);font-size:20px"></b></div>
      <div class="btn-row"><button class="btn ghost" data-draft>${tt('Save draft', 'مسودة')}</button><button class="btn" data-pub ${a.published ? 'disabled' : ''}>${a.published ? tt('Published', 'منشور') : tt('Approve & publish', 'اعتماد ونشر')}</button></div>
    </div></div>`;
  const inputs = [...root.querySelectorAll('[data-st]')];
  const avg = () => {
    const v = inputs.map(i => i.value).filter(x => x !== '').map(Number);
    root.querySelector('[data-avg]').textContent = v.length ? `${num(v.reduce((p, x) => p + x, 0) / v.length)} / ${num(a.max_score)}` : '–';
  };
  inputs.forEach(i => i.addEventListener('input', () => {
    if (Number(i.value) > a.max_score) i.value = a.max_score;
    i.classList.toggle('changed', String(val.get(Number(i.dataset.st)) ?? '') !== i.value);
    avg();
  }));
  inputs.forEach((i, n) => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inputs[n + 1]?.focus(); } }));
  avg();
  const save = () => api('/scores', { method: 'POST', body: { assessment_id: a.id, scores: inputs.map(i => ({ student_id: Number(i.dataset.st), score: i.value })) } });
  root.querySelector('[data-draft]').addEventListener('click', async () => {
    try { await save(); inputs.forEach(i => { val.set(Number(i.dataset.st), i.value === '' ? null : Number(i.value)); i.classList.remove('changed'); }); toast(tt('Draft saved', 'تم حفظ المسودة'), tt('Families will not see it until you publish.', 'لن يراها الأهالي حتى تنشرها.')); }
    catch (err) { toast(errorText(err), '', 'x'); }
  });
  root.querySelector('[data-pub]').addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      await save();
      const r = await api(`/assessments/${a.id}/publish`, { method: 'POST' });
      toast(tt('Published', 'تم الاعتماد والنشر'), tt(`${r.notified} family notifications sent`, `أُرسل ${r.notified} إشعاراً للأهالي`));
      location.replace(`#/t/marks?class=${cls}`);
    } catch (err) { toast(errorText(err), '', 'x'); btn.disabled = false; }
  });
}
