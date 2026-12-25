// What makes a copy of AHSCHOOLS belong to one school: its look, its stamp, the parts it uses,
// the posters on the first screen, the official papers, and the "start here" list.
import { sep, api, esc, pick, t, tt, ic, state, can, isOwner, fmtDate, fmtDateTime, toast, confirmBox, drawer, errText, lang, nm } from './core.js';
import { head } from './views.js';
import { DOCS, docTitle, certificate, stampSvg } from '../app/js/certificate.js';
import { applyBrand, PRESETS, DEFAULT } from '../app/js/brand.js';
import { postersHtml, bindPosters } from '../app/js/posters.js';

const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
export const moduleOn = k => !k || state.settings.modules?.[k] !== false;
const logoUrl = () => state.settings.school?.logo || '/ahschools-demo/img/mark.svg';

/* ============================================================== POSTERS on the home page */
export async function posterStrip(view) {
  const at = document.createElement('div'); view.prepend(at);
  try { at.innerHTML = postersHtml(await api('/posters'), { tt, fmt: d => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }) }); bindPosters(at); } catch { at.remove(); }
}

/* ============================================================== DOCUMENTS */
const STATUS = { pending: ['warn', 'With the director', 'بانتظار موافقة المدير'], approved: ['info', 'To prepare', 'موافَق عليها، قيد التجهيز'], ready: ['ok', 'Sent', 'أُرسلت للأهل'], rejected: ['bad', 'Declined', 'مرفوضة'], revoked: ['', 'Withdrawn', 'مسحوبة'] };
const TABS = [['mine', 'Waiting for me', 'بانتظاري'], ['open', 'In progress', 'قيد الإنجاز'], ['done', 'Finished', 'المنتهية']];
export async function documents(root, params) {
  if (params?.get('prepare')) return prepare(root, params.get('prepare'));
  if (params?.get('open')) return paper(root, params.get('open'));
  const rows = await api('/documents'), mine = rows.filter(r => r.can_approve || r.can_issue);
  let tab = mine.length ? 'mine' : 'open';
  const steps = `<ol class="flow"><li>${tt('The family asks from the app', 'يطلبها الأهل من التطبيق')}</li><li>${tt('The director approves', 'يوافق مدير المدرسة')}</li><li>${tt('The department prepares and stamps it', 'يجهّزها القسم المختص ويختمها')}</li><li>${tt('It arrives in the family’s app', 'تصل إلى تطبيق الأهل')}</li></ol>`;
  root.innerHTML = `${head(tt('Official documents', 'الوثائق الرسمية'), '', can('documents.view') ? `<button class="btn" data-new>${ic('plus')}${tt('Ask for a family', 'طلب نيابة عن الأهل')}</button>` : '')}${steps}
    <div class="tabs" role="tablist">${TABS.map(([k, en, ar]) => `<button role="tab" data-tab="${k}">${tt(en, ar)}${k === 'mine' && mine.length ? ` <span class="badge">${mine.length}</span>` : ''}</button>`).join('')}</div><div data-list></div>`;
  const draw = () => {
    $$(root, '[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    const list = tab === 'mine' ? mine : rows.filter(r => ['pending', 'approved'].includes(r.status) === (tab === 'open'));
    $(root, '[data-list]').innerHTML = list.map(r => { const [tone, en, ar] = STATUS[r.status]; return `<article class="docreq" data-id="${r.id}"><span class="docreq__i">${ic('print')}</span><div class="grow"><b>${esc(docTitle(r, tt))}</b> <span class="pill ${tone}">${tt(en, ar)}</span>
        <p>${esc(nm(r))}${r.label_ar ? `${sep()}${esc(pick(r, 'label'))}` : ''}</p><small class="muted">${tt('Asked by', 'الطلب من')} ${esc(r.requested_by_name || '–')}${sep()}${fmtDateTime(r.requested_at)}${sep()}<span dir="ltr">${esc(r.ref)}</span>${r.purpose && r.type !== 'other' ? `<br>${tt('For', 'الغرض')}: ${esc(r.purpose)}` : ''}${r.reviewed_by_name && r.status !== 'rejected' ? `<br>${tt('Approved by', 'وافق')} ${esc(r.reviewed_by_name)}` : ''}${r.issued_by_name ? `${sep()}${tt('prepared by', 'جهّزها')} ${esc(r.issued_by_name)}` : ''}${r.reject_reason ? `<br>${tt('Reason', 'السبب')}: ${esc(r.reject_reason)}` : ''}</small></div>
      <div class="docreq__a">${r.can_approve ? `<button class="btn" data-ok>${ic('check')}${tt('Approve', 'موافقة')}</button>` : ''}${r.can_issue ? `<a class="btn" href="#/documents?prepare=${r.id}">${ic('stamp')}${tt('Prepare and send', 'تجهيز وإرسال')}</a>` : ''}${can('documents.approve') && ['pending', 'approved'].includes(r.status) ? `<button class="btn btn--ghost" data-no>${tt('Decline', 'رفض')}</button>` : ''}
        ${r.can_open ? `<a class="btn btn--ghost" href="#/documents?open=${r.id}">${ic('eye')}${tt('Open', 'عرض')}</a>` : ''}${r.status === 'ready' && can('documents.approve') ? `<button class="btn btn--ghost" data-revoke>${tt('Withdraw', 'سحب')}</button>` : ''}</div></article>`; }).join('') || `<div class="card empty">${ic('check')}<p>${tab === 'mine' ? tt('Nothing is waiting for you.', 'لا شيء بانتظارك.') : t('nothing')}</p></div>`;
  };
  const act = async (id, action, body) => { try { await api(`/documents/${id}/${action}`, { method: 'POST', body: body || {} }); toast(action === 'approve' ? tt('Approved. The department was told.', 'تمت الموافقة، ووصلت إلى القسم المختص.') : tt('Done', 'تم')); dispatchEvent(new Event('hashchange')); } catch (e) { toast(errText(e), true); } };
  root.addEventListener('click', async e => {
    const tabB = e.target.closest('[data-tab]'); if (tabB) { tab = tabB.dataset.tab; return draw(); }
    if (e.target.closest('[data-new]')) return askFor();
    const id = e.target.closest('.docreq')?.dataset.id; if (!id) return;
    if (e.target.closest('[data-ok]')) { e.target.closest('[data-ok]').disabled = true; return act(id, 'approve'); }
    if (e.target.closest('[data-no]')) {
      const d = drawer({ title: tt('Decline the request', 'رفض الطلب'), body: `<label class="lbl">${tt('Reason (the family will see it)', 'السبب (يراه الأهل)')}<textarea class="textarea" maxlength="300" data-note></textarea></label>`, footer: `<span></span><button class="btn btn--danger" data-go>${tt('Decline', 'رفض')}</button>` });
      return $(d.el, '[data-go]').addEventListener('click', () => { const reason = $(d.el, '[data-note]').value; d.close(); act(id, 'reject', { reason }); });
    }
    if (e.target.closest('[data-revoke]') && await confirmBox(tt('Withdraw this document? Its QR code will show it is no longer valid.', 'سحب هذه الوثيقة؟ سيُظهر رمز QR أنها لم تعد سارية.'), tt('Withdraw', 'سحب'))) act(id, 'revoke');
  });
  draw();
}
// A family at the counter, or on the phone: reception writes the request for them.
async function askFor() {
  const kids = await api('/lookup/students');
  const d = drawer({ title: tt('Ask for a document', 'طلب وثيقة نيابة عن الأهل'), body: `<form class="form-grid"><label class="lbl full">${tt('Student', 'الطالب')}<input class="input" list="kids" data-kid autocomplete="off" placeholder="${tt('Type the name', 'اكتب الاسم')}"><datalist id="kids">${kids.map(k => `<option value="${esc(pick(k, 'label'))}"></option>`).join('')}</datalist></label>
    <label class="lbl full">${tt('Document', 'الوثيقة')}<select class="select" data-type>${Object.entries(DOCS).map(([k, v]) => `<option value="${k}">${tt(v[0], v[1])}</option>`).join('')}</select></label>
    <label class="lbl full"><span data-why></span><input class="input" data-purpose maxlength="200"></label></form>`, footer: `<span></span><button class="btn" data-go>${tt('Send to the director', 'إرسال إلى المدير')}</button>` });
  const type = $(d.el, '[data-type]'), why = () => { $(d.el, '[data-why]').textContent = type.value === 'other' ? tt('Which paper?', 'ما الورقة المطلوبة؟') : tt('For what? (optional)', 'الغرض (اختياري)'); }; why(); type.addEventListener('change', why);
  $(d.el, '[data-go]').addEventListener('click', async () => {
    const kid = kids.find(k => pick(k, 'label') === $(d.el, '[data-kid]').value);
    if (!kid) return toast(tt('Choose a student from the list.', 'اختر الطالب من القائمة.'), true);
    try { await api('/app/documents', { method: 'POST', body: { student_id: kid.id, type: type.value, purpose: $(d.el, '[data-purpose]').value } }); d.close(); toast(tt('Sent to the director', 'وصل الطلب إلى المدير')); dispatchEvent(new Event('hashchange')); } catch (e) { toast(errText(e), true); }
  });
}
async function upload(file) { const fd = new FormData(); fd.append('file', file); return (await api('/upload', { method: 'POST', raw: fd })).url; }

// The department's desk: what can be completed on one side, the paper itself on the other.
async function prepare(root, id) {
  const { doc, content: c } = await api(`/documents/${id}/draft`), free = ['other', 'transfer'].includes(doc.type);
  const old = doc.type === 'transcript' ? c.history.filter(h => !h.now) : [];
  const row = h => `<div class="hist"><input class="input" data-y placeholder="2024-2025" dir="ltr" value="${esc(h.year || '')}" aria-label="${tt('Year', 'العام')}"><input class="input" data-c placeholder="${tt('Class', 'الصف')}" value="${esc(h.class_ar || '')}" aria-label="${tt('Class', 'الصف')}"><input class="input" data-r placeholder="${tt('Result', 'النتيجة')}" value="${esc(h.result || '')}" aria-label="${tt('Result', 'النتيجة')}"><button type="button" class="icon-btn" data-del aria-label="${t('remove')}">${ic('x')}</button></div>`;
  root.innerHTML = `${head(tt('Prepare the document', 'تجهيز الوثيقة'), `${esc(docTitle(doc, tt))}${sep()}${esc(tt(c.student.name_en, c.student.name_ar || c.student.name_en))}`, `<a class="btn btn--ghost" href="#/documents">${tt('Back', 'رجوع')}</a>`)}
    <div class="prep"><div class="card card__b prep__f">
      ${doc.purpose && doc.type !== 'other' ? `<p><b>${tt('The family wrote', 'كتب الأهل')}:</b> ${esc(doc.purpose)}</p>` : ''}
      ${doc.type === 'transcript' ? `<h2>${tt('Earlier years', 'السنوات السابقة')}</h2><p class="muted">${tt('Typed once. The next transcript remembers them.', 'تُكتب مرة واحدة، ويتذكرها النظام في المرة القادمة.')}</p><div data-hist>${old.map(row).join('')}</div><button type="button" class="btn btn--ghost btn--sm" data-add>${ic('plus')}${tt('Add a year', 'إضافة سنة')}</button>` : ''}
      ${free ? `<label class="lbl">${doc.type === 'other' ? tt('The text of the paper', 'نص الورقة') : tt('Extra text (optional)', 'نص إضافي (اختياري)')}<textarea class="textarea" rows="8" maxlength="4000" data-body></textarea></label><label class="lbl">${tt('Or a scan of a ready paper (picture)', 'أو صورة لورقة جاهزة (سكان)')}<input class="input" type="file" accept="image/*" data-file style="padding:8px"></label>` : ''}
      <label class="lbl">${tt('A note at the end (optional)', 'ملاحظة في آخر الوثيقة (اختياري)')}<input class="input" maxlength="500" data-note></label>
      <button class="btn" data-send style="width:100%;min-height:50px;margin-top:8px">${ic('stamp')}${tt('Stamp and send to the family', 'ختم وإرسال إلى الأهل')}</button>
      <p class="muted" style="font-size:13px;margin:0">${tt('After sending, the paper cannot be changed. The director can withdraw it.', 'بعد الإرسال لا يمكن تعديل الوثيقة، ويستطيع المدير سحبها.')}</p></div>
      <div class="prep__p" data-paper></div></div>`;
  let file = '';
  const hist = () => $$(root, '.hist').map(h => ({ year: $(h, '[data-y]').value.trim(), class_ar: $(h, '[data-c]').value.trim(), result: $(h, '[data-r]').value.trim() })).filter(h => h.year && h.class_ar);
  const draw = () => { $(root, '[data-paper]').innerHTML = certificate(doc, { ...c, body: $(root, '[data-body]')?.value.trim(), file, note: $(root, '[data-note]').value.trim(), history: c.history && [...hist().map(h => ({ ...h, class_en: h.class_ar })), c.history.at(-1)] }, { tt, logo: logoUrl() }); };
  root.addEventListener('input', draw);
  root.addEventListener('click', async e => {
    if (e.target.closest('[data-add]')) { $(root, '[data-hist]').insertAdjacentHTML('beforeend', row({})); $$(root, '[data-y]').at(-1).focus(); }
    if (e.target.closest('[data-del]')) { e.target.closest('.hist').remove(); draw(); }
    const b = e.target.closest('[data-send]'); if (!b) return;
    b.disabled = true;
    try { await api(`/documents/${id}/issue`, { method: 'POST', body: { history: hist(), body: $(root, '[data-body]')?.value, file: file || undefined, note: $(root, '[data-note]').value } }); toast(tt('Stamped and sent to the family', 'خُتمت وأُرسلت إلى الأهل')); location.hash = `#/documents?open=${id}`; }
    catch (err) { toast(errText(err), true); b.disabled = false; }
  });
  $(root, '[data-file]')?.addEventListener('change', async e => { if (!e.target.files[0]) return; try { file = await upload(e.target.files[0]); draw(); } catch (err) { toast(errText(err), true); } });
  draw();
}
async function paper(root, id) {
  const { doc, content, qr, url } = await api(`/app/documents/view/${id}`);
  root.innerHTML = `${head(esc(docTitle({ ...doc, title: content.title }, tt)), '', `<a class="btn btn--ghost" href="#/documents">${tt('Back', 'رجوع')}</a><a class="btn btn--ghost" href="${esc(url)}" target="_blank" rel="noopener">${ic('qr')}${tt('Check page', 'صفحة التحقق')}</a><button class="btn" data-print>${ic('print')}${tt('Print', 'طباعة')}</button>`)}<div class="paper-page">${certificate(doc, content, { tt, logo: logoUrl(), qr })}</div>`;
  $(root, '[data-print]').addEventListener('click', () => print());
}

/* ============================================================== IDENTITY */
const TILE = { finance: ['Finance', 'المالية'], marks: ['Marks', 'العلامات'], documents: ['Documents', 'الوثائق'], transport: ['Transport', 'المواصلات', 'bus'], track: ['Bus tracking', 'تتبع الباص', 'bus'], homework: ['Homework', 'الوظائف'], attendance: ['Attendance', 'الحضور'], timetable: ['Timetable', 'البرنامج'], announcements: ['Announcements', 'التعاميم'], behaviour: ['Behaviour', 'السلوك', 'behaviour'], teachers: ['Teachers', 'المعلمون', 'chat'], canteen: ['Canteen', 'المقصف', 'canteen'], pickup: ['Safe pickup', 'الاستلام الآمن', 'pickup'] };
export async function identity(root) {
  const s = await api('/settings'), own = isOwner(), school = { ...s.school }, stamp = { ...s.stamp }, modules = { ...s.modules };
  const brand = s.brand?.primary ? { ...s.brand } : { ...DEFAULT };
  let tiles = [...new Set([...(s.app_tiles || []), ...Object.keys(TILE)])].filter(k => TILE[k]);
  const pic = (key, title, hint, url) => `<div class="pic"><span class="pic__v" data-v="${key}">${url ? `<img src="${esc(url)}" alt="">` : ''}</span><div class="grow"><b>${title}</b><p class="muted">${hint}</p><label class="btn btn--ghost btn--sm">${ic('upload')}${tt('Choose a picture', 'اختر صورة')}<input type="file" hidden accept="image/*" data-pic="${key}"></label> <button class="btn btn--ghost btn--sm" type="button" data-rm="${key}" ${url ? '' : 'hidden'}>${t('remove')}</button></div></div>`;
  root.innerHTML = `${head(tt('School identity', 'هوية المدرسة'), tt('The look of your own copy: the program, the phone app and the official papers.', 'شكل نسختكم الخاصة: البرنامج والتطبيق والوثائق الرسمية.'), `<button class="btn" data-save>${ic('check')}${t('save')}</button>`)}
    <div class="ident"><div>
      <section class="card card__b"><h2>${tt('Logo and colours', 'الشعار والألوان')}</h2>${pic('logo', tt('School logo', 'شعار المدرسة'), tt('A square picture with a clear background looks best.', 'الأفضل صورة مربعة بخلفية شفافة.'), school.logo)}
        <div class="presets">${PRESETS.map(([en, ar, a, b], i) => `<button type="button" data-preset="${i}" title="${tt(en, ar)}"><i style="background:linear-gradient(90deg,${a} 60%,${b} 60%)"></i>${tt(en, ar)}</button>`).join('')}</div>
        <div class="form-grid"><label class="lbl">${tt('Main colour (dark)', 'اللون الأساسي (غامق)')}<input class="input" type="color" data-col="primary" value="${esc(brand.primary)}"></label><label class="lbl">${tt('Second colour (buttons)', 'اللون الثاني (الأزرار)')}<input class="input" type="color" data-col="accent" value="${esc(brand.accent)}"></label></div>
        <p class="muted" style="margin:10px 0 0;font-size:13px">${tt('You see the colours at once. Everyone else sees them after you save. If text would be hard to read, the shade is adjusted for you.', 'ترى الألوان فوراً، ويراها الجميع بعد الحفظ. وإذا كانت القراءة صعبة يعدّل النظام الدرجة وحده.')}</p></section>
      ${own ? `<section class="card card__b"><h2>${tt('Stamp and signature', 'الختم والتوقيع')}</h2>${pic('image', tt('School stamp', 'ختم المدرسة'), tt('Without a picture, the system draws a round stamp with the school’s name.', 'إن لم ترفع صورة يرسم النظام ختماً دائرياً باسم المدرسة.'), stamp.image)}${pic('signature', tt('Director’s signature', 'توقيع المدير'), tt('Appears above the stamp. Optional.', 'يظهر فوق الختم، وهو اختياري.'), stamp.signature)}<p class="muted" style="margin:0;font-size:13px">${tt('Only you can change these. Papers already sent keep the old stamp.', 'لا يغيّرهما غيرك. الوثائق المرسلة سابقاً تبقى بختمها.')}</p></section>` : ''}
    </div><div>
      <section class="card card__b"><h2>${tt('Order in the family app', 'ترتيب تطبيق الأهالي')}</h2><p class="muted">${tt('Put what your families use most first.', 'ضع ما يستخدمه الأهالي أكثر في البداية.')}</p><ol class="order" data-order></ol></section>
      ${own ? `<section class="card card__b"><h2>${tt('Parts of the system', 'أقسام النظام')}</h2><p class="muted">${tt('Switch off what your school does not use. It disappears for everyone and nothing is deleted.', 'أوقف ما لا تستخدمه مدرستك. يختفي عند الجميع ولا يُحذف منه شيء.')}</p>${Object.entries(state.meta.modules || {}).map(([k, m]) => `<label class="sw"><span>${esc(pick({ n_en: m.en, n_ar: m.ar }, 'n'))}</span><input type="checkbox" role="switch" data-mod="${k}" ${modules[k] === false ? '' : 'checked'}></label>`).join('')}</section>` : ''}
    </div></div>`;
  const order = () => { $(root, '[data-order]').innerHTML = tiles.map((k, i) => `<li ${modules[TILE[k][2]] === false ? 'class="off"' : ''}><span>${tt(TILE[k][0], TILE[k][1])}</span><button type="button" class="icon-btn" data-mv="${i}" data-by="-1" ${i ? '' : 'disabled'} aria-label="${tt('Up', 'أعلى')}">↑</button><button type="button" class="icon-btn" data-mv="${i}" data-by="1" ${i < tiles.length - 1 ? '' : 'disabled'} aria-label="${tt('Down', 'أسفل')}">↓</button></li>`).join(''); };
  const drawn = () => { const v = $(root, '[data-v="image"]'); if (v && !stamp.image) v.innerHTML = `<span style="color:#1f3f94">${stampSvg(school)}</span>`; };
  order(); drawn();
  // Leaving without saving puts the saved colours back.
  addEventListener('hashchange', () => applyBrand(state.settings.brand, 'portal'), { once: true });
  $$(root, '[data-col]').forEach(i => i.addEventListener('input', () => { brand[i.dataset.col] = i.value; applyBrand(brand, 'portal'); }));
  $$(root, '[data-pic]').forEach(i => i.addEventListener('change', async () => {
    if (!i.files[0]) return; const k = i.dataset.pic;
    try { const url = await upload(i.files[0]); (k === 'logo' ? school : stamp)[k] = url; $(root, `[data-v="${k}"]`).innerHTML = `<img src="${esc(url)}" alt="">`; $(root, `[data-rm="${k}"]`).hidden = false; } catch (e) { toast(errText(e), true); }
  }));
  $$(root, '[data-mod]').forEach(i => i.addEventListener('change', () => { modules[i.dataset.mod] = i.checked; order(); }));
  root.addEventListener('click', async e => {
    const p = e.target.closest('[data-preset]'), mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]');
    if (p) { [, , brand.primary, brand.accent] = PRESETS[p.dataset.preset]; $$(root, '[data-col]').forEach(i => { i.value = brand[i.dataset.col]; }); applyBrand(brand, 'portal'); }
    if (mv) { const i = +mv.dataset.mv, j = i + +mv.dataset.by; [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; order(); $(root, `[data-mv="${j}"][data-by="${mv.dataset.by}"]`)?.focus(); }
    if (rm) { const k = rm.dataset.rm; (k === 'logo' ? school : stamp)[k] = ''; $(root, `[data-v="${k}"]`).innerHTML = ''; rm.hidden = true; drawn(); }
    if (!e.target.closest('[data-save]')) return;
    const out = { school, brand, app_tiles: tiles, ...(own ? { stamp, modules } : {}) };
    try { await api('/settings', { method: 'PUT', body: out }); toast(t('saved')); setTimeout(() => location.reload(), 700); } catch (err) { toast(errText(err), true); }
  });
}

/* ============================================================== START HERE */
const STEP = {
  school: ['School name, phone and director', 'اسم المدرسة وهاتفها واسم المدير', 'They appear on report cards and official papers.', 'تظهر على الجلاءات والوثائق الرسمية.'],
  identity: ['Logo and colours', 'شعار المدرسة وألوانها', 'So the program and the app look like your school.', 'ليظهر البرنامج والتطبيق بهوية مدرستكم.'],
  recovery: ['Your recovery code', 'رمز استعادة حساب المالك', 'Print it and keep it safe: it opens your account if you forget your password.', 'اطبعه واحفظه: يعيد حسابك إذا نسيت كلمة المرور، ولا أحد غيره يعيده.'],
  stamp: ['Stamp and signature', 'الختم والتوقيع', 'Without a picture the system draws a stamp for you.', 'إن لم ترفع صورة يرسم النظام ختماً باسم المدرسة.'],
  pay: ['The account families pay to', 'الحساب الذي يدفع إليه الأهالي', 'Bank or e-wallet, shown in the family app.', 'مصرف أو محفظة إلكترونية، تظهر في تطبيق الأهالي.'],
  license: ['Activate your subscription', 'تفعيل الاشتراك', 'Paste the code you received.', 'ألصق الرمز الذي وصلكم.'],
  leaders: ['Accounts for the director and the admin', 'حساب مدير المدرسة وحساب الأدمن', 'Only the owner can create these two.', 'لا ينشئهما إلا المالك.'],
  staff: ['Add the staff', 'إضافة الكادر', 'One Excel file: names, phones and roles. Each gets a temporary password.', 'ملف Excel واحد: الأسماء والهواتف والأدوار. لكل شخص كلمة مرور مؤقتة.'],
  office: ['Accounts for the registrar and the accountant', 'حساب أمين السر وحساب المحاسب', 'They prepare documents and receive fees.', 'يجهّزان الوثائق ويقبضان الأقساط.'],
  students: ['Add the students', 'إضافة الطلاب', 'One Excel file. Classes and parent accounts are created by themselves.', 'ملف Excel واحد. تُنشأ الشعب وحسابات الأهالي وحدها.'],
  letters: ['Give families their login letters', 'تسليم رسائل الدخول للأهالي', 'Print them right after the import: each carries the login and a QR code.', 'اطبعها بعد الاستيراد مباشرة: فيها اسم الدخول ورمز QR للتطبيق.'],
  classes: ['A homeroom teacher for each class', 'مربٍّ لكل شعبة', 'Open a class and choose the teacher.', 'افتح الشعبة واختر المعلم.'],
  teachers: ['Who teaches what', 'توزيع المواد على المعلمين', 'A teacher sees only the classes given to them here.', 'لا يرى المعلم إلا الشعب المسندة إليه هنا.'],
  timetable: ['The weekly timetable', 'برنامج الدوام الأسبوعي', 'Choose a class and fill its week.', 'اختر الشعبة واملأ أسبوعها.'],
  fees: ['Issue the fees', 'إصدار الأقساط', 'For a whole class or grade in one step.', 'لشعبة أو صف كامل بخطوة واحدة.'],
  bus: ['Bus lines and stops', 'خطوط الباصات ومحطاتها', 'If the school has buses.', 'إن كان لدى المدرسة باصات.'],
  poster: ['The first poster', 'أول بوستر على الشاشة الرئيسية', 'A welcome, a holiday or an event.', 'ترحيب أو عطلة أو فعالية.'],
};
const GROUP = { school: ['The school', 'المدرسة'], people: ['People and accounts', 'الأشخاص والحسابات'], study: ['Classes and lessons', 'الشعب والدروس'], work: ['Daily work', 'العمل اليومي'] };
export async function start(root) {
  const d = await api('/setup'), next = d.steps.find(s => !s.done && !s.optional);
  root.innerHTML = `${head(tt('Start here', 'ابدأ من هنا'), tt('The system checks each step by itself.', 'يتحقق النظام من كل خطوة وحده.'), `<a class="btn btn--ghost" href="../help/index.html" target="_blank" rel="noopener">${ic('book')}${tt('The full guide', 'الدليل الكامل')}</a>`)}
    <div class="startbar"><b class="num" dir="ltr">${d.done} / ${d.total}</b><div class="bar"><i style="width:${Math.round(d.done / d.total * 100)}%"></i></div><span>${next ? `${tt('Next', 'الخطوة التالية')}: ${tt(STEP[next.key][0], STEP[next.key][1])}` : tt('The school is ready to work.', 'المدرسة جاهزة للعمل.')}</span></div>
    ${Object.entries(GROUP).map(([g, n]) => { const list = d.steps.filter(s => s.group === g); return list.length ? `<section class="sec"><h2>${tt(...n)}</h2><div class="card start">${list.map(s => { const x = STEP[s.key]; return `<a href="#/${s.link}" class="${s.done ? 'done' : s === next ? 'next' : ''}"><i>${s.done ? ic('check') : ''}</i><div class="grow"><b>${tt(x[0], x[1])}</b>${s.optional && !s.done ? ` <span class="pill">${tt('optional', 'اختياري')}</span>` : ''}<small>${tt(x[2], x[3])}</small></div>${s.count ? `<span class="muted num">${s.count}</span>` : ''}</a>`; }).join('')}</div></section>` : ''; }).join('')}`;
}
