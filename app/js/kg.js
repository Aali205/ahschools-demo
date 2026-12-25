// Nursery daily report (proposal slide 18): teachers fill it in a few taps; families see their
// child's day. Photos reach only families who switched photo sharing on.
import { api, upload, tt, pick, esc, ic, date, today, topbar, skeleton, emptyState, toast, sheet, errorText, first, API_BASE } from './core.js';
import { state } from './family.js';

const MEAL = { all: ['Finished the whole meal', 'أنهى الوجبة كاملة', 'أنهت الوجبة كاملة'], most: ['Ate most of it', 'أكل معظمها', 'أكلت معظمها'], some: ['Ate a little', 'أكل القليل', 'أكلت القليل'], none: ['Did not eat', 'لم يأكل', 'لم تأكل'] };
const MOOD = { happy: ['Happy and lively', 'سعيد ومتحمّس', 'سعيدة ومتحمّسة', '😊'], calm: ['Calm', 'هادئ', 'هادئة', '🙂'], tired: ['A bit tired', 'متعب قليلاً', 'متعبة قليلاً', '😴'], upset: ['Upset', 'منزعج', 'منزعجة', '😟'] };
const ACTIVITIES = [['Colouring', 'تلوين'], ['Movement games', 'ألعاب حركية'], ['Story time', 'قصة'], ['Music', 'موسيقى'], ['Garden', 'الحديقة'], ['Letters', 'الحروف']];
const g = (arr, f) => tt(arr[0], f ? arr[2] : arr[1]); // Arabic agrees with the child's gender
const kidName = s => tt(s.first_name, first(s.name_ar) || s.first_name);

/* ================================================================ FAMILY */
export async function kgDay(root, sid, params) {
  const day = params.get('date') || today();
  root.innerHTML = `<div class="screen">${topbar(tt("Today's report", 'تقرير اليوم'))}${skeleton(4, 64)}</div>`;
  const d = await api(`/app/kg/${sid}?date=${day}`);
  const kid = state.home?.children?.find(k => k.id === +sid);
  const f = kid?.gender === 'f';
  const r = d.report;
  const card = (icon, title, value) => `<div class="item"><span class="ico sm">${ic(icon)}</span><div class="grow"><b>${title}</b><small>${value}</small></div></div>`;
  const parent = state.home?.user?.role === 'parent';
  root.innerHTML = `<div class="screen">
    ${topbar(day === today() ? tt("Today's report", 'تقرير اليوم') : date(day, { weekday: 'long', day: 'numeric', month: 'long' }), { sub: kid ? `${esc(kidName(kid))} · ${esc(pick(kid, 'label'))}` : '' })}
    ${d.days.length ? `<div class="chips" role="group">${[...new Set([today(), ...d.days])].slice(0, 10).map(x => `<button data-day="${x}" aria-pressed="${x === day}">${x === today() ? tt('Today', 'اليوم') : date(x, { weekday: 'short', day: 'numeric' })}</button>`).join('')}</div>` : ''}
    ${r ? `<div class="list">
      ${r.meal ? card('sparkle', tt('Meal', 'الوجبة'), esc(g(MEAL[r.meal], f))) : ''}
      ${r.nap_from ? card('clock', tt('Nap', 'القيلولة'), tt(`From ${r.nap_from} to ${r.nap_to || '–'}`, `من ${r.nap_from} إلى ${r.nap_to || '–'}`)) : ''}
      ${r.activity ? card('star', tt('Activity', 'النشاط'), esc(r.activity)) : ''}
      ${r.mood ? card('user', tt('Mood', 'المزاج'), `${MOOD[r.mood][3]} ${esc(g(MOOD[r.mood], f))}`) : ''}
    </div>
    ${r.note ? `<div class="card" style="margin-top:12px"><div class="row"><span class="ico sm">${ic('msg')}</span><div class="grow"><b style="color:var(--gold-deep)">${tt("Teacher's note", 'ملاحظة المعلمة')}</b><div>${esc(r.note)}</div><small class="muted">${esc(r.author_name || '')}</small></div></div></div>` : ''}`
    : emptyState('clock', tt('The teacher has not added this day\'s report yet.', 'لم تُضِف المعلمة تقرير هذا اليوم بعد.'))}
    <h2 class="section-title">${tt("Today's photos", 'صور اليوم')}</h2>
    ${d.photo_consent ? `<div class="photo-grid">${d.photos.map(p => `<a href="${esc(API_BASE + p.image)}" target="_blank" rel="noopener"><img src="${esc(API_BASE + p.image)}" alt="${esc(p.caption || '')}" loading="lazy"></a>`).join('') || `<p class="muted small">${tt('No photos for this day.', 'لا صور لهذا اليوم.')}</p>`}</div>`
      : `<div class="card" style="background:var(--gold-wash)"><p class="small">${tt('Photos are shared only with families who agree. You can change this at any time.', 'تُشارك الصور فقط مع العائلات الموافقة، ويمكنك تغيير ذلك في أي وقت.')}</p></div>`}
    ${parent ? `<button class="item" data-consent style="margin-top:12px"><span class="ico sm">${ic('lock')}</span><div class="grow"><b>${tt('Photo sharing', 'مشاركة صور طفلي')}</b><small>${d.photo_consent ? tt('On: you see photos your child is in', 'مفعّلة: ترى الصور التي يظهر فيها طفلك') : tt('Off: the teacher cannot share photos of your child', 'متوقفة: لا يمكن للمعلمة مشاركة صور طفلك')}</small></div><span class="switch ${d.photo_consent ? 'on' : ''}" aria-hidden="true"></span></button>` : ''}
  </div>`;
  root.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => location.replace(`#/kg/${sid}?date=${b.dataset.day}`)));
  root.querySelector('[data-consent]')?.addEventListener('click', async () => {
    try { await api(`/app/kg/${sid}/consent`, { method: 'POST', body: { consent: !d.photo_consent } }); toast(d.photo_consent ? tt('Photo sharing off', 'تم إيقاف مشاركة الصور') : tt('Photo sharing on', 'تم تفعيل مشاركة الصور')); kgDay(root, sid, params); }
    catch (e) { toast(errorText(e), '', 'x'); }
  });
}

/* ================================================================ TEACHER */
export async function kgClass(root, _id, params) {
  root.innerHTML = `<div class="screen">${topbar(tt('Nursery report', 'تقرير الروضة'))}${skeleton(6, 60)}</div>`;
  const classes = await api('/app/kg/classes');
  if (!classes.length) { root.innerHTML = `<div class="screen">${topbar(tt('Nursery report', 'تقرير الروضة'))}${emptyState('users', tt('You do not teach a KG class.', 'لا تدرّس شعبة روضة.'))}</div>`; return; }
  const cid = Number(params.get('class')) || classes[0].id;
  const d = await api(`/app/kg/class/${cid}?date=${today()}`);
  const rep = id => d.reports.find(r => r.student_id === id);
  const done = d.students.filter(s => rep(s.id)).length;
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Nursery report', 'تقرير الروضة'), { sub: tt(`${done} of ${d.students.length} done today`, `أُنجز ${done} من ${d.students.length} اليوم`) })}
    <div class="chips" role="group">${classes.map(c => `<button data-class="${c.id}" aria-pressed="${c.id === cid}">${esc(pick(c, 'label'))}</button>`).join('')}</div>
    <button class="btn navy-btn" data-photo style="margin-bottom:14px">${ic('plus')}${tt('Share a photo', 'مشاركة صورة')}</button>
    <div class="list">${d.students.map(s => { const r = rep(s.id); return `<button class="item" data-kid="${s.id}"><span class="avatar" style="width:40px;height:40px;font-size:16px;background:var(--gold-soft)">${esc(kidName(s)[0])}</span>
      <div class="grow"><b>${esc(tt(`${s.first_name} ${s.last_name}`, s.name_ar || s.first_name))}</b><small>${r ? [r.meal && g(MEAL[r.meal], s.gender === 'f'), r.mood && MOOD[r.mood][3]].filter(Boolean).map(esc).join(' · ') : tt('Not filled in yet', 'لم يُعبّأ بعد')}</small></div>
      <span class="pill ${r ? 'ok' : 'plain'}">${r ? tt('Done', 'تم') : tt('To do', 'بانتظار')}</span></button>`; }).join('')}</div>
    ${d.photos.length ? `<h2 class="section-title">${tt('Shared today', 'صور اليوم')}</h2><div class="photo-grid">${d.photos.map(p => `<div><img src="${esc(API_BASE + p.image)}" alt="" loading="lazy"><small class="faint">${tt(`${p.tagged} children`, `${p.tagged} أطفال`)}</small></div>`).join('')}</div>` : ''}
  </div>`;
  root.querySelectorAll('[data-class]').forEach(b => b.addEventListener('click', () => location.replace(`#/t/kg?class=${b.dataset.class}`)));
  root.querySelectorAll('[data-kid]').forEach(b => b.addEventListener('click', () => reportSheet(d.students.find(s => s.id === Number(b.dataset.kid)), rep(Number(b.dataset.kid)), () => kgClass(root, null, params))));
  root.querySelector('[data-photo]').addEventListener('click', () => photoSheet(cid, d.students, () => kgClass(root, null, params)));
}

function reportSheet(s, r = {}, done) {
  const f = s.gender === 'f';
  const v = { meal: r?.meal || null, mood: r?.mood || null, activity: r?.activity || '' };
  const chips = (name, map) => `<div class="chips" style="margin:0 0 12px;padding:0;flex-wrap:wrap" data-group="${name}">${Object.entries(map).map(([k, arr]) => `<button type="button" data-v="${k}" aria-pressed="${v[name] === k}">${arr[3] ? arr[3] + ' ' : ''}${esc(g(arr, f))}</button>`).join('')}</div>`;
  const sh = sheet(`<h2>${esc(tt(`${s.first_name} ${s.last_name}`, s.name_ar || s.first_name))}</h2>
    <label class="label">${tt('Meal', 'الوجبة')}</label>${chips('meal', MEAL)}
    <label class="label">${tt('Nap', 'القيلولة')}</label>
    <div class="btn-row"><div class="field" style="flex:1"><input type="time" data-nap-from value="${esc(r?.nap_from || '12:30')}" aria-label="${tt('Nap from', 'من')}"></div><div class="field" style="flex:1"><input type="time" data-nap-to value="${esc(r?.nap_to || '14:00')}" aria-label="${tt('Nap to', 'إلى')}"></div></div>
    <label class="label">${tt('Activity', 'النشاط')}</label>
    <div class="chips" style="margin:0 0 8px;padding:0;flex-wrap:wrap" data-acts>${ACTIVITIES.map(a => `<button type="button" data-act="${esc(tt(...a))}">${esc(tt(...a))}</button>`).join('')}</div>
    <div class="field"><input data-activity maxlength="200" value="${esc(v.activity)}" placeholder="${tt('What did they do?', 'ماذا فعل اليوم؟')}"></div>
    <label class="label">${tt('Mood', 'المزاج')}</label>${chips('mood', MOOD)}
    <div class="field"><input data-note maxlength="500" value="${esc(r?.note || '')}" placeholder="${tt('A note for the family (optional)', 'ملاحظة للأهل (اختياري)')}"></div>
    <button class="btn" data-save>${ic('check')}${tt('Save', 'حفظ')}</button>`);
  sh.el.querySelectorAll('[data-group]').forEach(grp => grp.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
    v[grp.dataset.group] = b.dataset.v; grp.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  })));
  const actInput = sh.el.querySelector('[data-activity]');
  sh.el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { actInput.value = actInput.value ? `${actInput.value}، ${b.dataset.act}` : b.dataset.act; }));
  sh.el.querySelector('[data-save]').addEventListener('click', async () => {
    try {
      await api('/app/kg/report', { method: 'PUT', body: { student_id: s.id, date: today(), meal: v.meal, mood: v.mood, activity: actInput.value, nap_from: sh.el.querySelector('[data-nap-from]').value, nap_to: sh.el.querySelector('[data-nap-to]').value, note: sh.el.querySelector('[data-note]').value } });
      sh.close(); toast(tt('Saved', 'تم الحفظ'), r?.id ? '' : tt('The family was notified.', 'تم إشعار الأهل.')); done();
    } catch (e) { toast(errorText(e), '', 'x'); }
  });
}

function photoSheet(cid, students, done) {
  const consented = students.filter(s => s.photo_consent);
  const picked = new Set();
  const sh = sheet(`<h2>${tt('Share a photo', 'مشاركة صورة')}</h2>
    <p class="muted small" style="margin-bottom:12px">${tt('Only children whose parents agreed can be tagged; the photo reaches those families only.', 'يمكن الإشارة فقط إلى الأطفال الموافق أهلهم، وتصل الصورة إلى هؤلاء فقط.')}</p>
    <label class="btn ghost" style="margin-bottom:12px">${ic('plus')}<span data-file-label>${tt('Choose a photo', 'اختر صورة')}</span><input type="file" accept="image/*" capture="environment" data-file hidden></label>
    <div class="chips" style="margin:0 0 12px;padding:0;flex-wrap:wrap">${consented.map(s => `<button type="button" data-tag="${s.id}" aria-pressed="false">${esc(kidName(s))}</button>`).join('') || `<p class="muted small">${tt('No parents in this class have agreed to photo sharing yet.', 'لم يوافق أي من أهالي هذه الشعبة على مشاركة الصور بعد.')}</p>`}</div>
    <div class="field"><input data-caption maxlength="200" placeholder="${tt('Caption (optional)', 'وصف (اختياري)')}"></div>
    <button class="btn" data-send disabled>${tt('Share', 'مشاركة')}</button>`);
  const file = sh.el.querySelector('[data-file]'), send = sh.el.querySelector('[data-send]');
  const sync = () => { send.disabled = !(file.files[0] && picked.size); };
  file.addEventListener('change', () => { sh.el.querySelector('[data-file-label]').textContent = file.files[0]?.name || tt('Choose a photo', 'اختر صورة'); sync(); });
  sh.el.querySelectorAll('[data-tag]').forEach(b => b.addEventListener('click', () => { const id = Number(b.dataset.tag); picked.has(id) ? picked.delete(id) : picked.add(id); b.setAttribute('aria-pressed', String(picked.has(id))); sync(); }));
  send.addEventListener('click', async () => {
    send.disabled = true; send.textContent = tt('Uploading…', 'جارٍ الرفع…');
    try {
      const { url } = await upload(file.files[0]);
      const r = await api('/app/kg/photos', { method: 'POST', body: { class_id: cid, image: url, caption: sh.el.querySelector('[data-caption]').value, student_ids: [...picked] } });
      sh.close(); toast(tt('Photo shared', 'تمت مشاركة الصورة'), tt(`${r.tagged} families notified`, `تم إشعار ${r.tagged} عائلات`)); done();
    } catch (e) { toast(errorText(e), '', 'x'); send.disabled = false; send.textContent = tt('Share', 'مشاركة'); }
  });
}
