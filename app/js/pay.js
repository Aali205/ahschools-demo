// Paying an instalment from the phone (proposal slide 16). Bank transfer and e-wallet work now
// (the family attaches the proof and the accountant confirms); card payment switches on once the
// school contracts a payment gateway.
import { api, upload, tt, esc, ic, money, date, topbar, skeleton, emptyState, toast, errorText, first } from './core.js';
import { state } from './family.js';

const STATUS = { pending: ['warn', 'Waiting for the accountant', 'بانتظار تأكيد المحاسبة'], approved: ['ok', 'Confirmed', 'تم التأكيد'], rejected: ['bad', 'Not confirmed', 'لم يُؤكَّد'] };

export async function pay(root, sid, params) {
  root.innerHTML = `<div class="screen">${topbar(tt('Pay online', 'الدفع الإلكتروني'))}${skeleton(1, 130)}${skeleton(3, 60)}</div>`;
  const d = await api(`/app/pay/${sid}`);
  const kid = state.home?.children?.find(k => k.id === +sid);
  let inv = d.invoices.find(i => i.id === Number(params.get('invoice'))) || d.invoices[0];
  let method = d.methods.wallet ? 'wallet' : d.methods.transfer ? 'transfer' : null;
  let proofUrl = null;
  root.innerHTML = `<div class="screen">${topbar(tt('Pay online', 'الدفع الإلكتروني'))}<div data-body></div></div>`;
  const body = root.querySelector('[data-body]');
  const draw = () => {
    const pendingFor = id => d.requests.find(r => r.invoice_id === id && r.status === 'pending');
    const det = method && d.methods[method];
    body.innerHTML = `
      ${inv ? `<div class="card navy">
        <div class="muted small">${esc(inv.title)}</div>
        <div class="big-num num" style="margin:6px 0">${money(inv.remaining)}</div>
        <div style="color:var(--gold-lit)">${tt('Student', 'الطالب')}: ${esc(kid ? tt(`${kid.first_name} ${kid.last_name}`, kid.name_ar || kid.first_name) : '')}${kid ? ' · ' + esc(tt(kid.label_en, kid.label_ar)) : ''}</div></div>
      ${d.invoices.length > 1 ? `<div class="chips" style="margin-top:12px" role="group">${d.invoices.map(i => `<button data-inv="${i.id}" aria-pressed="${i.id === inv.id}">${esc(i.title)}</button>`).join('')}</div>` : ''}
      ${pendingFor(inv.id) ? `<div class="card" style="margin-top:12px;background:var(--warn-bg)"><b>${tt('A payment for this instalment is waiting for the accountant.', 'هناك دفعة لهذا القسط بانتظار تأكيد المحاسبة.')}</b></div>` : `
      <label class="label" style="margin-top:14px">${tt('Choose how to pay', 'اختر طريقة الدفع')}</label>
      <div class="list" role="radiogroup">
        ${[['card', 'card', 'Bank card', 'بطاقة بنكية'], ['wallet', 'wallet', d.methods.wallet?.wallet_name || 'E-wallet', d.methods.wallet?.wallet_name || 'محفظة إلكترونية'], ['transfer', 'doc', 'Bank transfer', 'تحويل بنكي']].map(([k, icon, en, ar]) => {
          const avail = k !== 'card' && d.methods[k];
          return `<button class="item choice" role="radio" data-method="${k}" aria-checked="${method === k}" ${avail ? '' : 'disabled style="opacity:.55"'}><span class="ico sm">${ic(icon)}</span><div class="grow"><b>${esc(tt(en, ar))}</b>${avail ? '' : `<small>${tt('Coming soon', 'قريباً')}</small>`}</div><span class="radio" aria-hidden="true">${ic('check')}</span></button>`;
        }).join('')}
      </div>
      ${det ? `<div class="card" style="margin-top:12px">
        <b>${method === 'wallet' ? tt('Send the amount to the school wallet', 'حوّل المبلغ إلى محفظة المدرسة') : tt('Transfer the amount to the school account', 'حوّل المبلغ إلى حساب المدرسة')}</b>
        <div class="list" style="margin-top:10px">${(method === 'wallet' ? [[tt('Wallet', 'المحفظة'), det.wallet_name], [tt('Number', 'الرقم'), det.wallet_number]] : [[tt('Bank', 'المصرف'), det.bank_name], [tt('Account holder', 'صاحب الحساب'), det.account_name], [tt('Account', 'رقم الحساب'), det.bank_account], ['IBAN', det.iban]]).filter(x => x[1]).map(([l, v]) => `
          <div class="row" style="justify-content:space-between"><span class="muted small">${l}</span><span class="row" style="gap:6px"><b dir="ltr">${esc(v)}</b><button class="icon-btn" data-copy="${esc(v)}" aria-label="${tt('Copy', 'نسخ')}" style="width:32px;height:32px">${ic('doc')}</button></span></div>`).join('')}</div>
        <label class="label" for="ref" style="margin-top:12px">${tt('Transfer reference / operation number', 'رقم العملية / مرجع التحويل')}</label>
        <div class="field"><input id="ref" maxlength="80" dir="ltr" inputmode="text"></div>
        <label class="btn ghost">${ic('plus')}<span data-proof-label>${proofUrl ? tt('Receipt attached ✓', 'تم إرفاق الإيصال ✓') : tt('Attach a photo of the receipt', 'أرفق صورة إيصال التحويل')}</span><input type="file" accept="image/*,application/pdf" data-proof hidden></label>
        <p class="secure" style="margin-top:12px">${ic('lock')}${tt('Encrypted and secure', 'دفع مشفّر ومحمي')}</p>
        <button class="btn" data-send style="margin-top:8px">${tt(`Send ${money(inv.remaining)} for confirmation`, `إرسال ${money(inv.remaining)} للتأكيد`)}</button></div>`
        : `<p class="muted small" style="margin-top:12px">${tt('Online payment is being set up. Until then, pay at the school office and your receipt appears here straight away.', 'يجري تجهيز الدفع الإلكتروني. حتى ذلك الحين، ادفع في مكتب المحاسبة وسيظهر الإيصال هنا فوراً.')}</p>`}`}`
      : emptyState('checkCircle', tt('Nothing to pay. All instalments are settled.', 'لا مستحقات. جميع الأقساط مسددة.'))}
      ${d.requests.length ? `<h2 class="section-title">${tt('Sent payments', 'الدفعات المرسلة')}</h2><div class="list">${d.requests.map(r => { const [k, en, ar] = STATUS[r.status]; const inner = `<span class="ico sm">${ic('receipt')}</span><div class="grow"><b class="num">${money(r.amount)}</b><small>${esc(r.title)} · ${date(r.created_at, { day: 'numeric', month: 'short' })}${r.note ? ' · ' + esc(r.note) : ''}</small></div><span class="pill ${k}">${tt(en, ar)}</span>`; return r.payment_id ? `<a class="item" href="#/receipt/${r.payment_id}">${inner}</a>` : `<div class="item">${inner}</div>`; }).join('')}</div>` : ''}`;

    body.querySelectorAll('[data-inv]').forEach(b => b.addEventListener('click', () => { inv = d.invoices.find(i => i.id === +b.dataset.inv); draw(); }));
    body.querySelectorAll('[data-method]').forEach(b => b.addEventListener('click', () => { method = b.dataset.method; draw(); }));
    body.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(b.dataset.copy).then(() => toast(tt('Copied', 'تم النسخ')), () => {}); }));
    body.querySelector('[data-proof]')?.addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      const label = body.querySelector('[data-proof-label]'); label.textContent = tt('Uploading…', 'جارٍ الرفع…');
      try { proofUrl = (await upload(f, '/api/app/pay/proof')).proof; label.textContent = tt('Receipt attached ✓', 'تم إرفاق الإيصال ✓'); }
      catch (err) { label.textContent = tt('Attach a photo of the receipt', 'أرفق صورة إيصال التحويل'); toast(errorText(err), '', 'x'); }
    });
    body.querySelector('[data-send]')?.addEventListener('click', async e => {
      const ref = body.querySelector('#ref').value.trim();
      if (!ref && !proofUrl) return toast(tt('Add the reference or attach the receipt', 'أضف رقم العملية أو أرفق الإيصال'), '', 'x');
      const btn = e.currentTarget; btn.disabled = true;
      try {
        await api('/app/pay', { method: 'POST', body: { invoice_id: inv.id, amount: inv.remaining, method, reference: ref, proof: proofUrl } });
        toast(tt('Sent for confirmation', 'تم الإرسال للتأكيد'), tt('You will get the receipt once the accountant confirms it.', 'سيصلك الإيصال فور تأكيد المحاسبة.'));
        pay(root, sid, params);
      } catch (err) { toast(errorText(err), '', 'x'); btn.disabled = false; }
    });
  };
  draw();
}
