// AHSCHOOLS demo: answers the screens from recorded files instead of a server. Nothing is saved.
(() => {
  const BASE = '/ahschools-demo', APP = location.pathname.startsWith(BASE + '/app');
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private window */ } } };
  const realFetch = window.fetch.bind(window), ROLE = 'ahs-demo-role', VIEW = 'ahs-demo-view', TOKEN = 'ahs-app-token';
  const start = realFetch(`${BASE}/data/start.json`).then(r => r.json());
  window.__missed = [];

  /* The clock stays on the day the demo was recorded. Set before the screens load. */
  const x = new XMLHttpRequest(); x.open('GET', `${BASE}/data/start.json`, false); x.send();
  const day0 = JSON.parse(x.responseText).now, RealDate = Date, opened = RealDate.now();
  const now = () => day0 + (RealDate.now() - opened);
  window.Date = class Date extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } };

  /* ?as=owner signs in straight away */
  const as = new URLSearchParams(location.search).get('as');
  if (as) { if (APP) ls.set(TOKEN, 'demo.' + as); else { ls.set(ROLE, as); ls.set(VIEW, null); } history.replaceState(null, '', location.pathname + (APP ? '#/' : '#/')); }

  const files = {}, load = f => (files[f] ||= realFetch(`${BASE}/data/${f}.json`).then(r => { if (!r.ok) throw new Error(f); return r.json(); }));
  const open = async v => structuredClone(Array.isArray(v) ? v[0] : await load('a/' + v));
  const keyOf = (p, q) => p + ([...q].length ? '?' + new URLSearchParams([...q].sort((a, b) => (a[0] < b[0] ? -1 : 1))) : '');
  const answer = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const no = (error, status = 409) => answer({ error }, status);
  const has = (row, q) => Object.values(row).some(v => (typeof v === 'string' || typeof v === 'number') && String(v).toLowerCase().includes(q));

  async function list(ix, res, q) {
    let rows = await open(ix[`rows:${res}`]);
    const text = (q.get('q') || '').trim().toLowerCase();
    if (text) rows = rows.filter(r => has(r, text) || `${r.first_name} ${r.last_name}`.toLowerCase().includes(text));
    for (const [k, v] of q) {
      if (k.startsWith('f_') && v !== '') rows = rows.filter(r => String(r[k.slice(2)] ?? '') === v);
      if (k.startsWith('x_') && ix[`only:${res}:${k.slice(2)}`]) { const ids = new Set(await open(ix[`only:${res}:${k.slice(2)}`])); rows = rows.filter(r => ids.has(r.id)); }
    }
    return rows;
  }

  async function read(ix, p, q) {
    const exact = ix[keyOf(p, q)];
    if (exact) return open(exact);
    let m;
    if ((m = p.match(/^\/r\/(\w+)$/)) && ix[`rows:${m[1]}`]) {
      const rows = await list(ix, m[1], q), size = Math.min(+q.get('size') || 25, 500), page = Math.max(+q.get('page') || 1, 1);
      return { rows: rows.slice((page - 1) * size, page * size), total: rows.length };
    }
    if ((m = p.match(/^\/r\/(\w+)\/(\d+)$/)) && ix[`rows:${m[1]}`]) return (await open(ix[`rows:${m[1]}`])).find(r => r.id === +m[2]);
    const rep = ix[`/attendance/report?class_id=${q.get('class_id')}`];
    if (p === '/attendance/report' && rep) {
      const d = await open(rep), from = q.get('from') || d.from, to = q.get('to') || d.to, inside = v => v >= from && v <= to;
      const marks = d.marks.filter(a => inside(a.date)), n = (id, s) => marks.filter(a => a.student_id === id && a.status === s).length;
      return { days: d.days.filter(inside), marks, from, to, students: d.students.map(s => ({ ...s, present: n(s.id, 'present'), absent: n(s.id, 'absent'), late: n(s.id, 'late'), excused: n(s.id, 'excused') })) };
    }
    if (p === '/attendance' && rep) {
      const d = await open(rep), today = Object.keys(ix).find(k => k.startsWith('/attendance?class_id=' + q.get('class_id') + '&')), base = today ? await open(ix[today]) : d.students;
      return base.map(s => ({ ...s, note: null, status: d.marks.find(a => a.student_id === s.id && a.date === q.get('date'))?.status || null }));
    }
    if (p === '/calendar') return (await open(ix['/calendar?from=0000&to=9999'])).filter(e => e.start_date <= (q.get('to') || '9999') + 'T99' && (e.end_date || e.start_date) >= (q.get('from') || '0000'));
    if (p === '/owner/people') { const t = (q.get('q') || '').toLowerCase(); return (await open(ix['/owner/people'])).filter(u => has({ a: u.name, b: u.email }, t)); }
    if (p === '/canteen/find' && ix['canteen:cards']) { const t = (q.get('q') || '').trim().toLowerCase(); return t.length < 2 ? [] : (await open(ix['canteen:cards'])).filter(c => has(c, t) || `${c.first_name} ${c.last_name}`.toLowerCase().includes(t)).slice(0, 8); }
    if (p === '/pickup/log' && ix['/pickup/log']) return { date: q.get('date'), rows: [] };
  }

  async function handle(url, init = {}) {
    const s = await start, method = (init.method || 'GET').toUpperCase(), u = new URL(url, location.origin), p = u.pathname.slice(4), q = u.searchParams;
    let body = {}; try { body = JSON.parse(init.body); } catch { /* a file or nothing */ }
    if (p === '/public/school') return answer(await open(s.school));
    if (p === '/app/demo-accounts') return answer(Object.entries(s.roles).map(([role, r]) => ({ role, login: r.login, password: 'demo' })));
    if (p === '/auth/login') {
      const role = Object.keys(s.roles).find(r => s.roles[r].login === body.login);
      if (!role) return no('invalid_login', 401);
      if (body.kind === 'app') return answer({ ok: true, token: 'demo.' + role, user: (await open((await load('p/' + s.roles[role].id))['/auth/me'])).user });
      ls.set(ROLE, role); ls.set(VIEW, null); return answer({ ok: true });
    }
    if (p === '/auth/logout') { ls.set(APP ? TOKEN : ROLE, null); ls.set(VIEW, null); return answer({ ok: true }); }
    const role = APP ? (ls.get(TOKEN) || '').replace('demo.', '') : ls.get(ROLE), me = s.roles[role];
    if (!me) return p === '/auth/me' ? answer({ user: null, locked: null }) : no('unauthorized', 401);
    const view = !APP && role === 'owner' && s.people[ls.get(VIEW)] ? +ls.get(VIEW) : null, ix = await load('p/' + (view || me.id));

    if (method !== 'GET') {
      if (p === '/owner/view-as') { ls.set(VIEW, body.user_id && s.people[body.user_id] ? body.user_id : null); return answer({ ok: true }); }
      if (view) return no('view_only', 403);
      if (/^\/app\/(notifications\/read|announcements\/\d+\/read|bus\/trips\/\d+\/position)$/.test(p)) return answer({ ok: true });
      if (p === '/pickup/scan') { const c = String(body.code || '').trim().toUpperCase().replace(/^AHS-PICKUP:/, ''); return ix[`scan:${c}`] ? answer(await open(ix[`scan:${c}`])) : no('unknown_code', 404); }
      if (p === '/app/chat/start') { const c = (await open(ix['/app/chat'])).find(k => k.student_id === body.student_id && k.teacher_id === body.teacher_id); if (c) return answer({ ok: true, id: c.id }); }
      return no('demo');
    }
    const d = await read(ix, p, q);
    if (d === undefined && p.startsWith('/lookup/')) return no('forbidden', 403); // this person may not have that list
    if (d === undefined) { window.__missed.push(keyOf(p, q)); console.warn('demo: no recorded answer for', p + u.search); return no('demo', 404); }
    if (view && (p === '/auth/me' || p === '/meta') && d.user) d.user.viewer = { id: me.id, name: me.name };
    return answer(d);
  }
  window.fetch = (url, init) => { const s = String(url?.url || url).replace(location.origin, ''); return s.startsWith('/api') ? handle(s, init) : realFetch(url, init); };

  /* Files the server would have made */
  addEventListener('click', async e => {
    const a = e.target.closest?.('a[href^="/api/"]'); if (!a) return;
    e.preventDefault();
    const m = a.getAttribute('href').match(/^\/api\/r\/(\w+)\/export\.csv\?(.*)$/); if (!m) return note();
    const s = await start, ix = await load('p/' + (ls.get(VIEW) || s.roles[ls.get(ROLE)].id)), meta = await open(ix['/meta']), rows = await list(ix, m[1], new URLSearchParams(m[2]));
    const cols = meta.resources[m[1]].fields.filter(f => !['password', 'image', 'file'].includes(f.type)).map(f => f.name), cell = v => (/[",\n]/.test(v ?? '') ? `"${String(v).replace(/"/g, '""')}"` : v ?? '');
    const csv = '\ufeff' + [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c] ?? r[c + '_en'])).join(','))].join('\n');
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); l.download = m[1] + '.csv'; l.click();
  }, true);
  const ar = () => document.documentElement.lang !== 'en';
  function note() { const d = document.createElement('div'); d.className = 'demo-note'; d.setAttribute('role', 'status'); d.textContent = ar() ? 'هذا الملف متاح في النظام الحقيقي.' : 'This file is available in the real system.'; document.body.append(d); setTimeout(() => d.remove(), 3500); }

  /* The line that says what this is */
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div'); b.className = APP ? 'demo-bar demo-bar--app' : 'demo-bar'; document.body.prepend(b);
    const draw = () => { b.innerHTML = ar() ? `<span>نسخة عرض<em>: الأسماء والأرقام وهمية</em>، ولا يُحفظ شيء</span><a href="${BASE}/">تغيير الصفة</a>` : `<span>Demo<em>: names and figures are made up</em>, nothing is saved</span><a href="${BASE}/">Change role</a>`; };
    draw(); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (!APP) start.then(s => new MutationObserver(() => { const i = document.querySelector('.scan [data-code]'); if (i && !i.value && !i.dataset.demo && s.codes[0]) { i.dataset.demo = 1; i.value = s.codes[0]; } }).observe(document.getElementById('app'), { childList: true, subtree: true }));
  });
})();
