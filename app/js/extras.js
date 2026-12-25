// Ideas from proposal slide 20: canteen wallet with food restrictions, and safe pickup by QR.
import { api, tt, esc, ic, money, date, time, topbar, skeleton, emptyState, toast, sheet, errorText, first, avatar } from './core.js';
import { state } from './family.js';

const kidName = k => tt(k.first_name, first(k.name_ar) || k.first_name);

/* ================================================================ CANTEEN (family) */
export async function canteen(root, sid) {
  root.innerHTML = `<div class="screen">${topbar(tt('Canteen wallet', 'محفظة المقصف'))}${skeleton(1, 120)}${skeleton(3, 60)}</div>`;
  const d = await api(`/app/canteen/${sid}`);
  const s = d.student, parent = state.home?.user?.role === 'parent';
  const blocked = new Set(s.restrictions);
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Canteen wallet', 'محفظة المقصف'), { sub: esc(kidName(s)) })}
    <div class="card navy"><div class="muted small">${tt('Balance', 'الرصيد')}</div><div class="big-num num">${money(s.balance)}</div>
      <div class="muted small" style="margin-top:6px">${tt('Spent today', 'صرف اليوم')} ${money(s.spent_today)}${s.canteen_daily_limit ? ` · ${tt('daily limit', 'الحد اليومي')} ${money(s.canteen_daily_limit)}` : ''}</div></div>
    ${parent ? `<h2 class="section-title">${tt('Top up', 'شحن الرصيد')}</h2>
      <div class="chips" style="margin:0 0 6px;padding:0;flex-wrap:wrap">${[25000, 50000, 100000, 200000].map(a => `<button data-top="${a}">${money(a)}</button>`).join('')}</div>
      <p class="muted small">${tt('A top-up is added to your finance record; once paid, the balance updates.', 'يُضاف الشحن إلى سجلك المالي، ويُحدَّث الرصيد فور الدفع.')}</p>
      ${d.pending_topups.length ? `<div class="list" style="margin-top:8px">${d.pending_topups.map(t => `<a class="item" href="#/pay/${sid}?invoice=${t.invoice_id}"><span class="ico sm">${ic('clock')}</span><div class="grow"><b class="num">${money(t.amount)}</b><small>${tt('Waiting for payment · tap to pay', 'بانتظار الدفع · اضغط للدفع')}</small></div>${ic('chevron')}</a>`).join('')}</div>` : ''}` : ''}
    <h2 class="section-title">${tt('Foods to avoid', 'الأطعمة الممنوعة')}</h2>
    <div class="chips" style="margin:0;padding:0;flex-wrap:wrap" data-tags>${Object.entries(d.tags).map(([k, v]) => `<button data-tag="${k}" aria-pressed="${blocked.has(k)}" class="${blocked.has(k) ? 'no' : ''}" ${parent ? '' : 'disabled'}>${blocked.has(k) ? '⛔ ' : ''}${tt(...v)}</button>`).join('')}</div>
    ${parent ? `<label class="label" for="lim" style="margin-top:12px">${tt('Daily limit (optional)', 'الحد اليومي للصرف (اختياري)')}</label>
      <div class="field"><input id="lim" type="number" inputmode="numeric" min="0" step="1000" value="${s.canteen_daily_limit || ''}" dir="ltr"></div>
      <button class="btn ghost" data-save>${ic('check')}${tt('Save', 'حفظ')}</button>` : ''}
    <h2 class="section-title">${tt('Canteen menu', 'قائمة المقصف')}</h2>
    <div class="list">${d.items.map(i => { const no = i.tags.some(t => blocked.has(t)); return `<div class="item" style="${no ? 'opacity:.6' : ''}"><div class="grow"><b>${esc(tt(i.name_en, i.name_ar))}</b>${i.tags.length ? `<small>${i.tags.map(t => tt(...d.tags[t])).join(' · ')}</small>` : ''}</div>${no ? `<span class="pill bad">${tt('Blocked', 'ممنوع')}</span>` : `<b class="num">${money(i.price)}</b>`}</div>`; }).join('')}</div>
    <h2 class="section-title">${tt('Recent purchases', 'آخر المشتريات')}</h2>
    <div class="list">${d.sales.map(x => `<div class="item"><span class="ico sm">${ic('receipt')}</span><div class="grow"><b>${x.items.map(i => esc(tt(i.name_en, i.name_ar))).join('، ')}</b><small>${date(x.created_at, { weekday: 'short', day: 'numeric', month: 'short' })} · ${time(x.created_at)}</small></div><b class="num">${money(x.total)}</b></div>`).join('') || emptyState('receipt', tt('No purchases yet.', 'لا مشتريات بعد.'))}</div>
  </div>`;
  root.querySelectorAll('[data-tag]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.tag; blocked.has(k) ? blocked.delete(k) : blocked.add(k);
    b.setAttribute('aria-pressed', String(blocked.has(k))); b.classList.toggle('no', blocked.has(k));
    b.textContent = `${blocked.has(k) ? '⛔ ' : ''}${tt(...d.tags[k])}`;
  }));
  root.querySelector('[data-save]')?.addEventListener('click', async () => {
    try { await api(`/app/canteen/${sid}/settings`, { method: 'POST', body: { restrictions: [...blocked], daily_limit: root.querySelector('#lim').value } }); toast(tt('Saved', 'تم الحفظ'), tt('The canteen will not sell these foods to your child.', 'لن يبيع المقصف هذه الأطعمة لطفلك.')); canteen(root, sid); }
    catch (e) { toast(errorText(e), '', 'x'); }
  });
  root.querySelectorAll('[data-top]').forEach(b => b.addEventListener('click', async () => {
    try { const r = await api(`/app/canteen/${sid}/topup`, { method: 'POST', body: { amount: Number(b.dataset.top) } }); location.hash = `#/pay/${sid}?invoice=${r.invoice_id}`; }
    catch (e) { toast(errorText(e), '', 'x'); }
  }));
}

/* ================================================================ SAFE PICKUP (parent) */
const REL = [['Grandparent', 'جد / جدة'], ['Uncle / aunt', 'عم / خال / عمة / خالة'], ['Driver', 'سائق'], ['Neighbour', 'جار'], ['Other', 'آخر']];
export async function pickup(root) {
  root.innerHTML = `<div class="screen">${topbar(tt('Safe pickup', 'الاستلام الآمن'))}${skeleton(3, 70)}</div>`;
  const d = await api('/app/pickup');
  const self = d.people.find(p => p.relation === 'self'), others = d.people.filter(p => p.relation !== 'self');
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Safe pickup', 'الاستلام الآمن'))}
    <p class="muted small" style="margin-bottom:12px">${tt('Only people on this list can collect your children. At the gate, staff scan their code and you are told who collected whom.', 'لا يستلم أبناءك إلا من في هذه القائمة. عند البوابة يمسح الموظف الرمز ويصلك إشعار بمن استلم.')}</p>
    ${self ? `<button class="card navy" data-qr="${self.id}" style="width:100%;text-align:start;border:0"><div class="row"><span class="ico gold">${ic('key')}</span><div class="grow"><b style="font-size:17px">${tt('My pickup pass', 'رمز الاستلام الخاص بي')}</b><div class="muted small">${tt('Tap to show the QR at the gate', 'اضغط لعرض الرمز عند البوابة')}</div></div>${ic('chevron')}</div></button>` : ''}
    <h2 class="section-title">${tt('Also allowed', 'مسموح لهم أيضاً')}</h2>
    <div class="list">${others.map(p => `<div class="item"><span class="ico sm">${ic('user')}</span><div class="grow"><b>${esc(p.name)}</b><small>${esc(p.relation || '')}${p.phone ? ` · <span dir="ltr">${esc(p.phone)}</span>` : ''}${p.valid_until ? ` · ${tt('until', 'حتى')} ${date(p.valid_until, { day: 'numeric', month: 'short' })}` : ''}</small></div>
      <button class="icon-btn" data-qr="${p.id}" aria-label="${tt('Show code', 'عرض الرمز')}" style="width:38px;height:38px">${ic('grid')}</button><button class="icon-btn" data-revoke="${p.id}" aria-label="${tt('Remove', 'إزالة')}" style="width:38px;height:38px">${ic('x')}</button></div>`).join('') || `<p class="muted small">${tt('Nobody else yet.', 'لا أحد بعد.')}</p>`}</div>
    <button class="btn" data-add style="margin-top:12px">${ic('plus')}${tt('Add a person', 'إضافة شخص')}</button>
    <h2 class="section-title">${tt('Recent pickups', 'آخر عمليات الاستلام')}</h2>
    <div class="list">${d.log.map(l => `<div class="item"><span class="ico sm ok">${ic('check')}</span><div class="grow"><b>${esc(tt(l.first_name, first(l.name_ar) || l.first_name))} · ${esc(l.person_name)}</b><small>${date(l.at, { weekday: 'short', day: 'numeric', month: 'short' })} · ${time(l.at)}</small></div></div>`).join('') || emptyState('check', tt('No pickups recorded yet.', 'لا عمليات استلام بعد.'))}</div>
  </div>`;
  root.querySelectorAll('[data-qr]').forEach(b => b.addEventListener('click', async () => {
    const r = await api(`/app/pickup/${b.dataset.qr}/qr`).catch(e => toast(errorText(e), '', 'x'));
    if (!r) return;
    const p = d.people.find(x => x.id === +b.dataset.qr);
    sheet(`<h2 style="text-align:center">${esc(p.relation === 'self' ? tt('My pickup pass', 'رمز الاستلام الخاص بي') : p.name)}</h2>
      <div class="pass-qr">${r.qr}</div><p style="text-align:center;font-weight:700;letter-spacing:2px" dir="ltr">${esc(r.code)}</p>
      <p class="muted small" style="text-align:center;margin-bottom:14px">${p.relation === 'self' ? tt('Show this at the school gate.', 'اعرض هذا الرمز عند بوابة المدرسة.') : tt('Take a screenshot and send it to them. Remove them here when they no longer need it.', 'التقط صورة للشاشة وأرسلها لهم، واحذفهم من هنا عند انتهاء الحاجة.')}</p>
      <button class="btn ghost" data-close>${tt('Close', 'إغلاق')}</button>`);
  }));
  root.querySelectorAll('[data-revoke]').forEach(b => b.addEventListener('click', async () => {
    try { await api(`/app/pickup/${b.dataset.revoke}/revoke`, { method: 'POST' }); toast(tt('Removed: their code no longer works', 'تمت الإزالة: لم يعد رمزه يعمل')); pickup(root); } catch (e) { toast(errorText(e), '', 'x'); }
  }));
  root.querySelector('[data-add]').addEventListener('click', () => {
    const sh = sheet(`<h2>${tt('Add a person', 'إضافة شخص')}</h2>
      <div class="field">${ic('user')}<input data-name maxlength="80" placeholder="${tt('Full name (as on their ID)', 'الاسم الكامل (كما في الهوية)')}"></div>
      <div class="field"><select data-rel>${REL.map(r => `<option>${esc(tt(...r))}</option>`).join('')}</select></div>
      <div class="field">${ic('phone')}<input data-phone type="tel" dir="ltr" maxlength="30" placeholder="${tt('Phone', 'الهاتف')}"></div>
      <label class="label">${tt('Allowed', 'مدة السماح')}</label>
      <div class="seg" role="group">${[[0, 'Always', 'دائماً'], [1, 'Today', 'اليوم فقط'], [7, 'One week', 'أسبوع']].map(([v, en, ar], i) => `<button type="button" data-days="${v}" aria-pressed="${i === 0}">${tt(en, ar)}</button>`).join('')}</div>
      <button class="btn" data-go>${tt('Add', 'إضافة')}</button>`);
    let days = 0;
    sh.el.querySelectorAll('[data-days]').forEach(b => b.addEventListener('click', () => { days = +b.dataset.days; sh.el.querySelectorAll('[data-days]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    sh.el.querySelector('[data-go]').addEventListener('click', async () => {
      try { await api('/app/pickup', { method: 'POST', body: { name: sh.el.querySelector('[data-name]').value, relation: sh.el.querySelector('[data-rel]').value, phone: sh.el.querySelector('[data-phone]').value, valid_days: days } }); sh.close(); toast(tt('Added', 'تمت الإضافة')); pickup(root); }
      catch (e) { toast(e.code === 'name_required' ? tt('Enter their name', 'أدخل الاسم') : errorText(e), '', 'x'); }
    });
  });
}

/* ================================================================ GATE SCANNER (staff) */
export async function gate(root) {
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Safe pickup · gate', 'الاستلام الآمن · البوابة'))}
    <div class="scan-box"><video data-video playsinline muted></video><div class="scan-frame"></div><p data-hint class="muted small">${tt('Point the camera at the pickup QR', 'وجّه الكاميرا نحو رمز الاستلام')}</p></div>
    <form data-manual class="row" style="margin-top:12px"><div class="field grow" style="margin:0"><input data-code dir="ltr" maxlength="40" autocapitalize="characters" placeholder="${tt('Or type the code', 'أو اكتب الرمز')}"></div><button class="btn" style="width:auto">${tt('Check', 'تحقق')}</button></form>
    <div data-result style="margin-top:14px"></div>
  </div>`;
  const video = root.querySelector('[data-video]'), hint = root.querySelector('[data-hint]');
  let stream = null, timer = null, busy = false;
  const stop = () => { clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); };
  addEventListener('hashchange', stop, { once: true });
  const check = async code => {
    if (busy) return; busy = true;
    const out = root.querySelector('[data-result]');
    try {
      const r = await api('/pickup/scan', { method: 'POST', body: { code } });
      navigator.vibrate?.(30);
      out.innerHTML = `<div class="card" style="border-color:var(--ok);box-shadow:0 0 0 1px var(--ok)">
        <div class="row"><span class="ico ok">${ic('checkCircle')}</span><div class="grow"><b style="font-size:18px">${esc(r.person.name)}</b><div class="muted small">${r.person.relation === 'self' ? tt('Parent', 'وليّ الأمر') : esc(r.person.relation || '')} · ${tt('authorised by', 'بتفويض من')} ${esc(r.parent.name)}</div></div></div>
        <p class="small" style="margin:10px 0">${tt('Check their ID, then choose who is going home:', 'تحقق من الهوية ثم اختر من سيُسلَّم:')}</p>
        <div class="list">${r.children.map(k => `<label class="item"><input type="checkbox" data-kid="${k.id}" ${k.collected ? '' : 'checked'} style="width:22px;height:22px">${avatar(kidName(k), k.photo)}<div class="grow"><b>${esc(tt(`${k.first_name} ${k.last_name}`, k.name_ar || k.first_name))}</b><small>${esc(tt(k.label_en, k.label_ar))}${k.collected ? ` · ${tt('already collected by', 'استُلم مسبقاً من قبل')} ${esc(k.collected.person_name)}` : ''}</small></div></label>`).join('')}</div>
        <button class="btn" data-hand style="margin-top:12px">${ic('check')}${tt('Hand over', 'تسليم')}</button></div>`;
      out.querySelector('[data-hand]').addEventListener('click', async () => {
        const ids = [...out.querySelectorAll('[data-kid]:checked')].map(c => +c.dataset.kid);
        if (!ids.length) return toast(tt('Choose at least one child', 'اختر طفلاً واحداً على الأقل'), '', 'x');
        try { await api('/pickup/handover', { method: 'POST', body: { code, student_ids: ids } }); toast(tt('Handed over', 'تم التسليم'), tt('The parent was notified.', 'تم إشعار وليّ الأمر.')); out.innerHTML = ''; root.querySelector('[data-code]').value = ''; }
        catch (e) { toast(errorText(e), '', 'x'); }
      });
    } catch (e) {
      navigator.vibrate?.([80, 60, 80]);
      out.innerHTML = `<div class="card" style="border-color:var(--bad);box-shadow:0 0 0 1px var(--bad)"><div class="row"><span class="ico" style="background:var(--bad-bg);color:var(--bad)">${ic('x')}</span><div class="grow"><b style="color:var(--bad);font-size:17px">${e.status === 410 ? tt('This code is no longer valid', 'هذا الرمز لم يعد سارياً') : tt('Unknown code: do not hand over', 'رمز غير معروف: لا تسلّم الطالب')}</b><div class="muted small">${tt('Call the parent or the office.', 'اتصل بوليّ الأمر أو بالإدارة.')}</div></div></div></div>`;
    }
    setTimeout(() => { busy = false; }, 2500);
  };
  root.querySelector('[data-manual]').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('[data-code]').value.trim(); if (v) check(v); });
  // Camera scanning where the phone supports it (Android Chrome / the Android app); otherwise type the code.
  if ('BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia) {
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream; await video.play();
      timer = setInterval(async () => {
        if (busy || !document.body.contains(video)) return;
        const codes = await detector.detect(video).catch(() => []);
        const hit = codes.find(c => c.rawValue?.startsWith('AHS-PICKUP:'));
        if (hit) check(hit.rawValue);
      }, 500);
    } catch { hint.textContent = tt('Camera not available: type the code below.', 'الكاميرا غير متاحة: اكتب الرمز في الأسفل.'); root.querySelector('.scan-box').classList.add('off'); }
  } else { hint.textContent = tt('This phone cannot scan here: type the code below.', 'لا يدعم هذا الجهاز المسح هنا: اكتب الرمز في الأسفل.'); root.querySelector('.scan-box').classList.add('off'); }
}
