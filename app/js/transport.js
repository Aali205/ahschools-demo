// Transport registration (proposal slide 10): area → pickup stop → plan → confirm; the office approves.
import { api, tt, pick, esc, ic, money, date, topbar, skeleton, emptyState, toast, errorText } from './core.js';
import { state } from './family.js';

const PLANS = [['monthly', 'Monthly', 'شهري'], ['term', 'Per term', 'فصلي'], ['yearly', 'Yearly', 'سنوي']];
const STATUS = { pending: ['warn', 'Waiting for the office', 'بانتظار موافقة الإدارة'], approved: ['ok', 'Registered', 'مسجّل'] };

export async function transport(root, id) {
  root.innerHTML = `<div class="screen">${topbar(tt('School bus', 'المواصلات'))}${skeleton(4, 60)}</div>`;
  const d = await api(`/app/transport/${id}`);
  const kid = state.home?.children?.find(k => k.id === +id);
  const sub = d.subscription;
  const head = topbar(tt('Bus registration', 'التسجيل في المواصلات'), { sub: kid ? esc(tt(kid.first_name, (kid.name_ar || '').split(' ')[0])) : '' });

  if (sub) {
    const [k, en, ar] = STATUS[sub.status];
    root.innerHTML = `<div class="screen">${head}
      <div class="card navy"><div class="row"><span class="ico gold">${ic('bus')}</span><div class="grow"><b style="font-size:18px">${tt(`Bus ${sub.bus_no}`, `الباص رقم ${sub.bus_no}`)} · ${esc(pick(sub, 'route'))}</b><div class="muted small">${esc(pick(sub, 'stop'))} · ${esc(pick(sub, 'area'))}</div></div></div>
        <div class="row" style="margin-top:14px;justify-content:space-between"><span class="pill ${k}">${tt(en, ar)}</span>${sub.pickup_time ? `<span style="color:var(--gold-lit);font-weight:700">${tt('Pickup', 'الصعود')} <span dir="ltr">${esc(sub.pickup_time)}</span></span>` : ''}</div></div>
      <div class="list" style="margin-top:12px">
        <div class="item"><span class="ico sm">${ic('card')}</span><div class="grow"><b>${tt(...PLANS.find(p => p[0] === sub.plan).slice(1))}</b><small>${tt('Subscription', 'الاشتراك')}</small></div><b class="num">${money(sub.price, d.currency)}</b></div>
        <div class="item"><span class="ico sm">${ic('calendar')}</span><div class="grow"><b>${date(sub.requested_at, { day: 'numeric', month: 'long' })}</b><small>${tt('Requested', 'تاريخ الطلب')}</small></div></div>
      </div>
      ${sub.status === 'approved' && state.home?.user?.role === 'parent' ? `<a class="btn ghost" href="#/finance/${id}" style="margin-top:14px">${ic('wallet')}${tt('See it in the finance record', 'عرضه في السجل المالي')}</a>
        <div class="card" style="margin-top:12px;background:var(--gold-wash)"><div class="row"><span class="ico sm">${ic('pin')}</span><div class="grow"><b>${tt('Live bus tracking', 'تتبع الباص المباشر')}</b><small class="muted">${tt('Arrives in phase 2: see the bus on the map and get an alert when it is near.', 'يصل في المرحلة الثانية: موقع الباص على الخريطة وتنبيه عند اقترابه.')}</small></div></div></div>`
        : `<button class="btn danger" data-cancel style="margin-top:14px">${tt('Cancel request', 'إلغاء الطلب')}</button>`}
    </div>`;
    root.querySelector('[data-cancel]')?.addEventListener('click', async () => {
      try { await api(`/app/transport/${sub.id}/cancel`, { method: 'POST' }); toast(tt('Request cancelled', 'تم إلغاء الطلب')); transport(root, id); } catch (e) { toast(errorText(e), '', 'x'); }
    });
    return;
  }

  // Areas come from the stops; each area lists its stops (with the bus and pickup time).
  const areas = [...new Map(d.stops.map(s => [s.area_ar, s])).values()];
  let area = areas[0]?.area_ar, stopId = null, plan = 'term';
  const routeOf = s => d.routes.find(r => r.id === s.route_id);
  // The header stays put (the router wires its back button); only the form below it is redrawn.
  root.innerHTML = `<div class="screen">${head}<div data-form></div></div>`;
  const form = root.querySelector('[data-form]');
  const draw = () => {
    const stops = d.stops.filter(s => s.area_ar === area);
    if (!stops.some(s => s.id === stopId)) stopId = stops[0]?.id;
    const stop = d.stops.find(s => s.id === stopId), route = stop && routeOf(stop);
    form.innerHTML = `
      ${d.last?.status === 'rejected' ? `<p class="err">${tt('Your last request was declined', 'لم تتم الموافقة على طلبك السابق')}${d.last.note ? ': ' + esc(d.last.note) : ''}</p>` : ''}
      <label class="label" for="area">${tt('Home area', 'منطقة السكن')}</label>
      <div class="field">${ic('pin')}<select id="area">${areas.map(a => `<option value="${esc(a.area_ar)}" ${a.area_ar === area ? 'selected' : ''}>${esc(pick(a, 'area'))}</option>`).join('')}</select></div>
      <label class="label" for="stop">${tt('Pickup point', 'نقطة الصعود')}</label>
      <div class="field">${ic('bus')}<select id="stop">${stops.map(s => `<option value="${s.id}" ${s.id === stopId ? 'selected' : ''}>${esc(pick(s, 'name'))} · ${tt('Bus', 'الباص')} ${esc(routeOf(s).bus_no)}${s.pickup_time ? ` · ${s.pickup_time}` : ''}</option>`).join('')}</select></div>
      <label class="label">${tt('Plan', 'نوع الاشتراك')}</label>
      <div class="seg" role="group">${PLANS.map(([k, en, ar]) => `<button type="button" data-plan="${k}" aria-pressed="${k === plan}">${tt(en, ar)}</button>`).join('')}</div>
      <div class="card navy"><div class="row"><div class="grow"><div class="muted small">${tt(PLANS.find(p => p[0] === plan)[1] + ' fee', 'الرسوم (' + PLANS.find(p => p[0] === plan)[2] + ')')}</div><div class="big-num num" style="font-size:32px">${money(d.prices[plan], d.currency)}</div></div><span class="ico gold">${ic('bus')}</span></div>
        ${route ? `<div class="muted small" style="margin-top:8px">${tt(`Bus ${route.bus_no} · ${route.seats_left} seats left`, `الباص رقم ${route.bus_no} · ${route.seats_left} مقعداً متاحاً`)}</div>` : ''}</div>
      <button class="btn" data-go style="margin-top:14px" ${!route?.seats_left ? 'disabled' : ''}>${ic('check')}${route?.seats_left ? tt('Confirm registration', 'تأكيد التسجيل') : tt('This bus is full', 'هذا الباص ممتلئ')}</button>
      <p class="muted small" style="text-align:center;margin-top:10px">${tt('The office reviews the request; once approved the fee is added to your finance record.', 'تراجع الإدارة الطلب، وعند الموافقة تُضاف الرسوم إلى سجلك المالي.')}</p>`;
    form.querySelector('#area').addEventListener('change', e => { area = e.target.value; draw(); });
    form.querySelector('#stop').addEventListener('change', e => { stopId = Number(e.target.value); draw(); });
    form.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => { plan = b.dataset.plan; draw(); }));
    form.querySelector('[data-go]').addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true;
      try { await api('/app/transport', { method: 'POST', body: { student_id: Number(id), stop_id: stopId, plan } }); toast(tt('Registration sent', 'تم إرسال طلب التسجيل'), tt('You will be notified when the office approves it.', 'سيصلك إشعار عند موافقة الإدارة.')); transport(root, id); }
      catch (err) { toast(err.code === 'already_registered' ? tt('Already registered', 'مسجّل مسبقاً') : err.code === 'bus_full' ? tt('This bus is full', 'هذا الباص ممتلئ') : errorText(err), '', 'x'); btn.disabled = false; }
    });
  };
  if (!areas.length) { form.innerHTML = `${emptyState('bus', tt('Bus routes have not been set up yet.', 'لم تُضف خطوط الباص بعد.'))}`; return; }
  draw();
}
