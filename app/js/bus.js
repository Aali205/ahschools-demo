// School bus: the supervisor's trip screens (slide 12) and live tracking for families (slide 11).
import { api, tt, pick, esc, ic, date, time, topbar, skeleton, emptyState, toast, sheet, errorText, first, logo } from './core.js';
import { state } from './family.js';

/* ------------------------------------------------------------ helpers */
// Leaflet is loaded only when a map is first opened.
let leaflet = null;
function loadLeaflet() {
  if (leaflet) return leaflet;
  leaflet = new Promise((resolve, reject) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'assets/leaflet/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'assets/leaflet/leaflet.js'; js.onload = () => resolve(window.L); js.onerror = reject; document.head.appendChild(js);
  });
  return leaflet;
}
// Screens that poll or watch GPS stop as soon as the user leaves them.
let stopCurrent = null;
export function leaveBus() { stopCurrent?.(); stopCurrent = null; }
addEventListener('hashchange', leaveBus);

const kidName = r => tt(r.first_name, first(r.name_ar) || r.first_name);
// Arabic counts: 1 دقيقة, 2 دقيقتين, 3–10 دقائق, 11+ دقيقة.
const mins = n => tt(`${n} min`, n === 1 ? 'دقيقة واحدة' : n === 2 ? 'دقيقتين' : n <= 10 ? `${n} دقائق` : `${n} دقيقة`);
const tripName = kind => (kind === 'morning' ? tt('Morning trip', 'رحلة الصباح') : tt('Afternoon trip', 'رحلة العودة'));
const clock = d => time(d);

/* ================================================================ SUPERVISOR HOME */
export async function supervisorHome(root, me) {
  root.innerHTML = `<div class="screen">${skeleton(1, 60)}${skeleton(2, 140)}</div>`;
  const [home, routes] = await Promise.all([api('/app/home'), api('/app/bus/me')]);
  const hour = new Date().getHours();
  root.innerHTML = `<div class="screen">
    <div class="hello"><span class="avatar">${ic('bus')}</span><div class="grow"><h1>${tt('Hello', 'أهلاً')}${tt(', ', '، ')}${esc(first(me.name))}</h1><div class="sub">${tt('Bus supervisor', 'مشرف الباص')}</div></div>
      <a class="icon-btn" href="#/notifications" aria-label="${tt('Notifications', 'الإشعارات')}">${ic('bell')}${home.unread ? `<span class="dot">${home.unread}</span>` : ''}</a></div>
    ${routes.map(r => `<div class="card" style="margin-bottom:12px">
      <div class="row"><span class="ico gold">${ic('bus')}</span><div class="grow"><b style="font-size:17px">${tt(`Bus ${r.bus_no}`, `الباص رقم ${r.bus_no}`)} · ${esc(pick(r, 'name'))}</b><div class="muted small">${tt(`${r.stops} stops · ${r.riders} students`, `${r.stops} محطات · ${r.riders} طالباً`)}</div></div></div>
      ${r.running ? `<a class="btn" href="#/trip/${r.running.id}" style="margin-top:14px">${ic('pin')}${tt('Continue', 'متابعة')} ${tripName(r.running.kind)}</a>`
        : `<div class="btn-row" style="margin-top:14px"><button class="btn ${hour < 11 ? '' : 'ghost'}" data-start="${r.id}" data-kind="morning">${tripName('morning')}</button><button class="btn ${hour < 11 ? 'ghost' : ''}" data-start="${r.id}" data-kind="afternoon">${tripName('afternoon')}</button></div>`}
      ${r.today.length ? `<div class="list" style="margin-top:12px">${r.today.map(t => `<div class="item"><span class="ico sm">${ic(t.status === 'done' ? 'checkCircle' : 'clock')}</span><div class="grow"><b>${tripName(t.kind)}</b><small>${clock(t.started_at)}${t.ended_at ? ' – ' + clock(t.ended_at) : ''}</small></div><span class="pill ${t.status === 'done' ? 'ok' : 'warn'}">${t.status === 'done' ? tt('Done', 'منتهية') : tt('Running', 'جارية')}</span></div>`).join('')}</div>` : ''}
    </div>`).join('') || emptyState('bus', tt('No bus is assigned to you yet. Ask the school office.', 'لا يوجد باص مسند إليك بعد. تواصل مع إدارة المدرسة.'))}
  </div>`;
  root.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      const r = await api('/app/bus/trips', { method: 'POST', body: { route_id: Number(b.dataset.start), kind: b.dataset.kind } });
      toast(tt('Trip started', 'بدأت الرحلة'), tt('Families were told the bus is on its way.', 'تم إشعار الأهالي بأن الباص في الطريق.'));
      location.hash = `#/trip/${r.id}`;
    } catch (e) { toast(errorText(e), '', 'x'); b.disabled = false; }
  }));
}

/* ================================================================ SUPERVISOR TRIP (slide 12) */
export async function trip(root, id) {
  leaveBus();
  root.innerHTML = `<div class="screen">${topbar(tt('Trip', 'الرحلة'))}${skeleton(1, 120)}${skeleton(4, 60)}</div>`;
  const demo = (await api('/app/demo-accounts').catch(() => [])).length > 0;
  let s = await api(`/app/bus/trips/${id}`);
  let gps = 'waiting', sim = false, simTimer = null, watchId = null, lastSent = 0, pos = null;

  const send = async p => {
    pos = p;
    if (Date.now() - lastSent < (sim ? 1500 : 8000)) return;
    lastSent = Date.now();
    try { const r = await api(`/app/bus/trips/${id}/position`, { method: 'POST', body: p }); if (r.alerts) toast(tt('Families near the next stop were alerted', 'تم تنبيه أهالي المحطة القادمة'), '', 'bell'); } catch {}
  };
  // Real GPS from the phone; the demo drive moves the bus along the route instead.
  const startGps = () => {
    // The position stops when the screen sleeps, so the screen stays on during a trip.
    navigator.wakeLock?.request('screen').then(l => addEventListener('hashchange', () => l.release().catch(() => {}), { once: true })).catch(() => {});
    if (!navigator.geolocation) { gps = 'off'; return; }
    watchId = navigator.geolocation.watchPosition(p => { gps = 'on'; if (!sim) send({ lat: p.coords.latitude, lng: p.coords.longitude }); drawGps(); }, () => { gps = 'off'; drawGps(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  };
  const toggleSim = on => {
    sim = on; clearInterval(simTimer);
    if (!on) return drawGps();
    const pts = s.points;
    let cur = pos || (s.trip.lat != null ? { lat: s.trip.lat, lng: s.trip.lng } : { lat: pts[0].lat + 0.006, lng: pts[0].lng - 0.006 });
    simTimer = setInterval(() => {
      const target = pts[Math.min(s.trip.step, pts.length - 1)];
      const dLat = target.lat - cur.lat, dLng = target.lng - cur.lng, dist = Math.hypot(dLat, dLng);
      const stepLen = 0.0006; // about 60 m per tick
      cur = dist <= stepLen ? { lat: target.lat, lng: target.lng } : { lat: cur.lat + (dLat / dist) * stepLen, lng: cur.lng + (dLng / dist) * stepLen };
      send(cur);
    }, 1000);
    drawGps();
  };
  stopCurrent = () => { clearInterval(simTimer); if (watchId != null) navigator.geolocation.clearWatch(watchId); };

  const drawGps = () => {
    const el = root.querySelector('[data-gps]'); if (!el) return;
    el.innerHTML = sim ? `<span class="pill warn">${ic('refresh')}${tt('Demo drive', 'محاكاة القيادة')}</span>`
      : gps === 'on' ? `<span class="pill ok">${ic('pin')}${tt('GPS on', 'الموقع مفعّل')}</span>` : gps === 'off' ? `<span class="pill bad">${ic('pin')}${tt('GPS off', 'الموقع غير متاح')}</span>` : `<span class="pill plain">${ic('pin')}${tt('Finding GPS…', 'جارٍ تحديد الموقع…')}</span>`;
  };

  const draw = () => {
    const t = s.trip, pts = s.points, cur = pts[t.step], last = t.step >= pts.length - 1;
    const done = t.status === 'done';
    const riderRow = (r, action) => {
      const on = action === 'boarded' ? r.boarded : r.dropped;
      return `<div class="item"><span class="avatar" style="width:40px;height:40px;font-size:16px;background:var(--gold-soft)">${esc(kidName(r)[0])}</span>
        <div class="grow"><b>${esc(tt(`${r.first_name} ${r.last_name}`, r.name_ar || r.first_name))}</b><small>${esc(tt(r.label_en, r.label_ar))}</small></div>
        ${action === 'boarded' ? `<button class="mark-btn ${r.absent ? 'absent' : 'excused'}" data-mark="${r.id}" data-kind="absent" aria-pressed="${r.absent}">${tt('Not here', 'غائب')}</button>` : ''}
        <button class="mark-btn ${on ? 'present' : 'excused'}" data-mark="${r.id}" data-kind="${action}" aria-pressed="${on}">${on ? '✓ ' : ''}${action === 'boarded' ? tt('On bus', 'صعد') : tt('Got off', 'نزل')}</button></div>`;
    };
    root.innerHTML = `<div class="screen">
      ${topbar(tripName(t.kind), { sub: `${tt(`Bus ${s.route.bus_no}`, `باص رقم ${s.route.bus_no}`)} · ${esc(pick(s.route, 'name'))}`, action: `<span class="pill ${done ? 'plain' : 'ok'}">${done ? tt('Ended', 'منتهية') : tt('Running', 'جارية')}</span>` })}
      <div class="card navy">
        <b style="font-size:18px">${tt(`${s.boarded} of ${s.total} on board`, `صعد ${s.boarded} من ${s.total} طالباً`)}</b>
        <div class="bar" style="margin:10px 0"><i style="width:${s.total ? Math.round((s.boarded / s.total) * 100) : 0}%"></i></div>
        <div class="row" style="justify-content:space-between"><span style="color:var(--gold-lit)">${tt('Started', 'الانطلاق')} ${clock(t.started_at)}</span><span data-gps></span></div>
        ${demo && !done ? `<button class="btn ghost" data-sim style="margin-top:12px;min-height:42px;background:transparent;color:#fff;border-color:rgba(255,255,255,.25)">${ic('refresh')}${sim ? tt('Stop demo drive', 'إيقاف المحاكاة') : tt('Demo drive (for the preview)', 'محاكاة القيادة (للعرض التجريبي)')}</button>` : ''}
      </div>
      ${!done && cur ? `<h2 class="section-title">${cur.type === 'school' ? tt('At school', 'في المدرسة') : `${tt('Stop', 'المحطة')}: ${esc(pick(cur, 'name'))}`}</h2>
        <div class="list">${cur.riders.map(r => riderRow(r, cur.action)).join('') || `<p class="muted small">${tt('No students at this point.', 'لا طلاب في هذه النقطة.')}</p>`}</div>` : ''}
      <h2 class="section-title">${tt('Route', 'المسار')}</h2>
      <div class="list">${pts.map(p => `<div class="item" style="${p.state === 'current' && !done ? 'border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)' : p.state === 'done' ? 'opacity:.7' : ''}">
        <span class="ico sm ${p.state === 'done' || done ? 'ok' : ''}" style="${p.state === 'current' && !done ? 'background:var(--gold)' : ''}">${p.state === 'done' || done ? ic('check') : p.type === 'school' ? ic('home') : `<b>${p.index + 1}</b>`}</span>
        <div class="grow"><b>${esc(pick(p, 'name'))}</b>${p.pickup_time && t.kind === 'morning' ? `<small dir="ltr">${esc(p.pickup_time)}</small>` : ''}</div>
        ${p.state === 'current' && !done ? `<span class="pill warn">${tt('Current', 'الحالية')}</span>` : ''}<span class="pill plain">${p.riders.length}</span></div>`).join('')}</div>
      ${done ? `<a class="btn ghost" href="#/home" style="margin-top:16px">${tt('Back to my bus', 'العودة إلى الباص')}</a>` : `
      <div class="sticky-foot">
        <button class="btn" data-next>${last ? (t.kind === 'morning' ? tt('We arrived at school', 'وصلنا إلى المدرسة') : tt('End trip', 'إنهاء الرحلة')) : tt('We reached the next stop', 'وصلنا للمحطة التالية')}</button>
        <button class="btn danger" data-sos style="margin-top:10px">${ic('bell')}${tt('Emergency alert', 'بلاغ طارئ')}</button>
      </div>`}
    </div>`;
    drawGps();
    root.querySelector('[data-sim]')?.addEventListener('click', e => { toggleSim(!sim); e.currentTarget.innerHTML = `${ic('refresh')}${sim ? tt('Stop demo drive', 'إيقاف المحاكاة') : tt('Demo drive (for the preview)', 'محاكاة القيادة (للعرض التجريبي)')}`; });
    root.querySelectorAll('[data-mark]').forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try { await api(`/app/bus/trips/${id}/mark`, { method: 'POST', body: { student_id: Number(b.dataset.mark), kind: b.dataset.kind } }); navigator.vibrate?.(8); s = await api(`/app/bus/trips/${id}`); draw(); }
      catch (e) { toast(errorText(e), '', 'x'); b.disabled = false; }
    }));
    root.querySelector('[data-next]')?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true;
      try {
        const r = await api(`/app/bus/trips/${id}/next`, { method: 'POST' });
        if (r.ended) { toast(tt('Trip ended', 'انتهت الرحلة'), t.kind === 'morning' ? tt('Families were told the bus reached school.', 'تم إشعار الأهالي بوصول الباص إلى المدرسة.') : ''); stopCurrent?.(); }
        s = await api(`/app/bus/trips/${id}`); draw();
      } catch (err) { toast(errorText(err), '', 'x'); btn.disabled = false; }
    });
    root.querySelector('[data-sos]')?.addEventListener('click', () => {
      const sh = sheet(`<h2 style="color:var(--bad)">${tt('Emergency alert', 'بلاغ طارئ')}</h2><p class="muted" style="margin-bottom:12px">${tt('The school office and every family on this bus are told immediately.', 'يتم إبلاغ إدارة المدرسة وجميع أهالي هذا الباص فوراً.')}</p>
        <div class="field"><input data-note maxlength="300" placeholder="${tt('What happened? (optional)', 'ماذا حدث؟ (اختياري)')}"></div>
        <button class="btn danger" data-go style="background:var(--bad);color:#fff">${ic('bell')}${tt('Send alert now', 'إرسال البلاغ الآن')}</button><button class="btn ghost" data-close style="margin-top:10px">${tt('Cancel', 'إلغاء')}</button>`);
      sh.el.querySelector('[data-go]').addEventListener('click', async () => {
        try { await api(`/app/bus/trips/${id}/emergency`, { method: 'POST', body: { note: sh.el.querySelector('[data-note]').value } }); sh.close(); toast(tt('Alert sent', 'تم إرسال البلاغ'), tt('The office has been told.', 'تم إبلاغ الإدارة.'), 'bell'); }
        catch (err) { toast(errorText(err), '', 'x'); }
      });
    });
  };
  draw();
  if (s.trip.status === 'running') startGps();
}

/* ================================================================ FAMILY: LIVE TRACKING (slide 11) */
const STAGES = {
  morning: [['on_way', 'On the way', 'في الطريق'], ['near', 'Near', 'يقترب'], ['on_board', 'On the bus', 'في الباص'], ['at_school', 'At school', 'في المدرسة']],
  afternoon: [['on_way', 'Left school', 'انطلق'], ['near', 'Near your stop', 'يقترب'], ['home', 'Arrived', 'وصل']],
};
export async function track(root, sid) {
  leaveBus();
  // Everything this screen started stops when it closes, even while an answer is still on its way.
  let map = null, timer = null, gone = false;
  stopCurrent = () => { gone = true; clearTimeout(timer); map?.remove(); };
  root.innerHTML = `<div class="screen">${topbar(tt('Bus tracking', 'تتبع الباص'))}${skeleton(1, 260)}${skeleton(2, 70)}</div>`;
  let d = await api(`/app/bus/track/${sid}`);
  if (gone) return;
  const kid = state.home?.children?.find(k => k.id === +sid);
  if (!d.subscription) {
    root.innerHTML = `<div class="screen">${topbar(tt('Bus tracking', 'تتبع الباص'))}${emptyState('bus', tt('Not registered for the school bus yet.', 'غير مسجّل في الباص بعد.'))}<a class="btn" href="#/transport/${sid}">${ic('bus')}${tt('Register for the bus', 'التسجيل في الباص')}</a></div>`;
    return;
  }
  const sub = d.subscription;
  root.innerHTML = `<div class="screen">
    ${topbar(tt('Bus tracking', 'تتبع الباص'), { sub: kid ? esc(tt(kid.first_name, first(kid.name_ar) || kid.first_name)) : '' })}
    <div class="map-wrap"><div id="bus-map" role="img" aria-label="${tt('Map showing the school bus and your stop', 'خريطة تُظهر الباص ومحطتك')}"></div></div>
    <div data-live></div>
    <div class="list" style="margin-top:12px">
      ${sub.supervisor_phone ? `<a class="item" href="tel:${esc(sub.supervisor_phone.replace(/\s/g, ''))}"><span class="ico sm">${ic('phone')}</span><div class="grow"><b>${tt('Call the bus supervisor', 'الاتصال بمشرف الباص')}</b><small>${esc(sub.supervisor_name || '')} · <span dir="ltr">${esc(sub.supervisor_phone)}</span></small></div>${ic('chevron')}</a>` : ''}
      <div class="item"><span class="ico sm">${ic('pin')}</span><div class="grow"><b>${esc(pick(sub, 'stop'))}</b><small>${tt('Your stop', 'محطتك')}${sub.pickup_time ? ` · ${tt('pickup', 'الصعود')} <span dir="ltr">${esc(sub.pickup_time)}</span>` : ''}</small></div></div>
    </div>
    <h2 class="section-title">${tt('Trip log', 'سجل الرحلات')}</h2><div class="list" data-log></div>
  </div>`;

  const L = await loadLeaflet().catch(() => null);
  if (gone) return;
  let busMarker = null, trail = null;
  if (L) {
    const mapEl = root.querySelector('#bus-map');
    map = L.map(mapEl, { zoomControl: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    const dot = (cls, html = '') => L.divIcon({ className: '', html: `<span class="mk ${cls}">${html}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
    const line = [...d.stops.map(s => [s.lat, s.lng]), [d.school.lat, d.school.lng]];
    L.polyline(line, { color: '#16223b', weight: 4, opacity: .35, dashArray: '6 8' }).addTo(map);
    d.stops.forEach(s => L.marker([s.lat, s.lng], { icon: dot(s.id === sub.stop_id ? 'mine' : 'stop', s.id === sub.stop_id ? ic('home') : '') }).addTo(map).bindTooltip(esc(pick(s, 'name')))); // tooltips are HTML
    L.marker([d.school.lat, d.school.lng], { icon: dot('school', '<img src="' + logo() + '" alt="">') }).addTo(map).bindTooltip(tt('School', 'المدرسة'));
    map.fitBounds(L.latLngBounds(line).pad(0.2));
    // The screen slides in; re-measure once it has settled or part of the map stays grey.
    setTimeout(() => { if (!gone) map.invalidateSize(); }, 450);
    trail = L.polyline([], { color: '#e3a625', weight: 5, opacity: .9 }).addTo(map);
    busMarker = L.marker([0, 0], { icon: dot('bus', ic('bus')), zIndexOffset: 1000 });
  } else {
    root.querySelector('.map-wrap').innerHTML = `<p class="muted small" style="padding:20px;text-align:center">${tt('The map needs an internet connection.', 'تحتاج الخريطة إلى اتصال بالإنترنت.')}</p>`;
  }

  const drawLive = () => {
    const t = d.trip;
    const live = root.querySelector('[data-live]');
    if (!t || t.status === 'done' && t.stage === 'done') {
      live.innerHTML = `<div class="card" style="margin-top:12px"><div class="row"><span class="ico">${ic('bus')}</span><div class="grow"><b>${tt(`Bus ${sub.bus_no}`, `باص رقم ${sub.bus_no}`)}</b><div class="muted small">${tt('No trip is running right now. You will get a notification when the bus sets off.', 'لا توجد رحلة جارية الآن. سيصلك إشعار عند انطلاق الباص.')}</div></div></div></div>`;
    } else {
      const stages = STAGES[t.kind];
      const at = Math.max(0, stages.findIndex(x => x[0] === t.stage));
      const headline = t.stage === 'absent' ? tt('Marked not at the stop', 'سُجّل عدم الحضور إلى المحطة')
        : t.status === 'running' && t.minutes != null && ['on_way', 'near'].includes(t.stage) ? tt(`Arrives in ${mins(t.minutes)}`, `يصل خلال ${mins(t.minutes)}`)
          : t.stage === 'on_board' ? tt(`On the way to school · ${mins(t.minutes ?? 1)}`, `في الطريق إلى المدرسة · ${mins(t.minutes ?? 1)}`)
            : tt(...stages[at].slice(1));
      live.innerHTML = `<div class="card" style="margin-top:12px">
        <div class="row"><span class="ico">${ic('bus')}</span><div class="grow"><b style="font-size:17px">${tt(`Bus ${sub.bus_no}`, `باص رقم ${sub.bus_no}`)} · ${tripName(t.kind)}</b><div style="color:var(--ok);font-weight:700">${headline}</div></div></div>
        <div class="stages">${stages.map(([k, en, ar], i) => `<div class="${i <= at ? 'on' : ''}"><i></i><span>${tt(en, ar)}</span></div>`).join('')}</div>
        ${t.position_at ? `<small class="faint">${tt('Updated', 'آخر تحديث')} ${clock(t.position_at)}</small>` : ''}</div>`;
    }
    if (map && t?.lat != null && t.status === 'running') {
      busMarker.setLatLng([t.lat, t.lng]).addTo(map);
      trail.setLatLngs((t.trail || []).map(p => [p.lat, p.lng]));
      if (!drawLive.centered) { map.setView([t.lat, t.lng], 15, { animate: false }); drawLive.centered = true; } else map.panTo([t.lat, t.lng], { animate: true });
    } else if (map) busMarker.remove();
    const KIND = { boarded: ['On the bus', 'صعد إلى الباص'], dropped: ['Got off', 'نزل في المحطة'], absent: ['Not at the stop', 'لم يحضر'] };
    root.querySelector('[data-log]').innerHTML = (d.log || []).map(l => `<div class="item"><span class="ico sm ${l.status === 'done' ? 'ok' : ''}">${ic(l.status === 'done' ? 'check' : 'clock')}</span><div class="grow"><b>${tripName(l.kind)}</b><small>${date(l.started_at, { weekday: 'short', day: 'numeric', month: 'short' })} · ${clock(l.started_at)}${l.ended_at ? ' – ' + clock(l.ended_at) : ''}</small></div>${l.mine ? `<span class="pill ${l.mine === 'absent' ? 'bad' : 'ok'}">${tt(...KIND[l.mine])}</span>` : ''}</div>`).join('')
      || emptyState('clock', tt('No trips yet.', 'لا رحلات بعد.'));
  };
  drawLive();
  // Poll while this screen is open (every 5 s during a trip, every 30 s otherwise).
  const poll = async () => {
    try { const fresh = await api(`/app/bus/track/${sid}`); if (gone) return; d = fresh; drawLive(); } catch { if (gone) return; }
    timer = setTimeout(poll, d.trip?.status === 'running' ? 5000 : 30000);
  };
  timer = setTimeout(poll, 5000);
}
