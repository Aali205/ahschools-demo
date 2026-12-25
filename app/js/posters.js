// The small screens at the top of the home page. They scroll by hand to either side, move on by
// themselves while nobody touches them, and stay still for people who asked for less motion.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAME = { news: ['News', 'خبر'], holiday: ['Holiday', 'عطلة'], event: ['Event', 'فعالية'], exam: ['Exams', 'امتحانات'], greeting: ['Greeting', 'تهنئة'], notice: ['Important', 'تنبيه مهم'] };
// Each kind has its own drawing, so a poster without a picture still looks like a poster.
const ART = {
  holiday: '<circle cx="150" cy="44" r="26"/><path d="M0 118c30-26 58-26 88-6s62 18 112-14v42H0z"/>',
  event: '<path d="M10 20 60 44 110 20 160 44 200 22" fill="none" stroke="currentColor" stroke-width="3"/><path d="m24 27 16 8-14 14zM74 38l16-8-1 20zM124 27l16 8-14 14zM172 38l16-8-1 20z"/><circle cx="150" cy="96" r="20"/><circle cx="116" cy="112" r="11"/>',
  exam: '<path d="M112 26h60v92h-60z" opacity=".55"/><path d="M124 46h36M124 62h36M124 78h22" stroke="var(--pc)" stroke-width="4"/><path d="m84 112 10-28 58-58 14 14-58 58z"/>',
  greeting: '<path d="M150 30c8-16 34-12 34 8 0 18-22 30-34 40-12-10-34-22-34-40 0-20 26-24 34-8z"/><circle cx="96" cy="102" r="10" opacity=".6"/><circle cx="120" cy="116" r="6" opacity=".6"/>',
  notice: '<path d="M96 58v26h18l44 28V30l-44 28z"/><path d="M170 52c10 10 10 28 0 38" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
  news: '<path d="M96 34h84v76H96z" opacity=".5"/><path d="M108 50h60M108 64h60M108 78h34" stroke="var(--pc)" stroke-width="5"/><circle cx="84" cy="100" r="22"/>',
};
export function postersHtml(list, { tt, base = '', fmt }) {
  if (!list?.length) return '';
  const when = p => (p.days === 0 ? tt('Today', 'اليوم') : p.days === 1 ? tt('Tomorrow', 'غداً') : p.days === 2 ? tt('In 2 days', 'بعد يومين') : tt(`In ${p.days} days`, p.days <= 10 ? `بعد ${p.days} أيام` : `بعد ${p.days} يوماً`));
  const one = p => {
    const title = p.event ? tt(p.title_en, p.title_ar) || p.title_ar || p.title_en : p.title;
    const sub = p.event ? `${fmt(p.date)}${p.place ? `${tt(', ', '، ')}${p.place}` : ''}` : p.body;
    const pic = p.image && /^\/(?!\/)[\w./-]+$/.test(p.image);
    return `<li class="poster k-${esc(p.kind)}${pic ? ' has-pic' : ''}">${pic ? `<img src="${esc(base + p.image)}" alt="">` : `<svg viewBox="0 0 200 140" fill="currentColor" aria-hidden="true">${ART[p.kind] || ART.news}</svg>`}
      <div><span>${p.event ? when(p) : tt(...(NAME[p.kind] || NAME.news))}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></li>`;
  };
  return `<section class="posters" aria-label="${tt('What is on at school', 'أخبار وأيام المدرسة')}"><ul tabindex="0">${list.map(one).join('')}</ul>${list.length > 1 ? `<div class="posters__nav"><button type="button" data-go="-1" aria-label="${tt('Previous', 'السابق')}">‹</button><i>${list.map(() => '<u></u>').join('')}</i><button type="button" data-go="1" aria-label="${tt('Next', 'التالي')}">›</button></div>` : ''}</section>`;
}
export function bindPosters(root) {
  const box = root.querySelector('.posters'), ul = box?.querySelector('ul'); if (!ul || ul.children.length < 2) return;
  const dots = [...box.querySelectorAll('u')], items = [...ul.children];
  const at = () => { const l = ul.getBoundingClientRect(), rtl = getComputedStyle(ul).direction === 'rtl'; let best = 0, d = 1e9; items.forEach((x, i) => { const r = x.getBoundingClientRect(), g = Math.abs(rtl ? r.right - l.right : r.left - l.left); if (g < d) { d = g; best = i; } }); return best; };
  const mark = () => { const i = at(); dots.forEach((x, n) => x.classList.toggle('on', n === i)); };
  const end = () => Math.abs(ul.scrollLeft) + ul.clientWidth >= ul.scrollWidth - 6;
  const go = n => { const l = ul.getBoundingClientRect(), r = items[n].getBoundingClientRect(), rtl = getComputedStyle(ul).direction === 'rtl'; ul.scrollBy({ left: rtl ? r.right - l.right : r.left - l.left, behavior: 'smooth' }); };
  let t; ul.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(mark, 60); }, { passive: true }); mark();
  box.classList.toggle('fits', ul.scrollWidth <= ul.clientWidth + 6);
  let hold = false; for (const e of ['pointerdown', 'focusin', 'mouseenter', 'touchstart']) box.addEventListener(e, () => { hold = true; }, { passive: true });
  box.addEventListener('mouseleave', () => { hold = false; });
  box.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { hold = true; const i = at() + +b.dataset.go; go(i < 0 ? items.length - 1 : i >= items.length || (+b.dataset.go > 0 && end()) ? 0 : i); }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const timer = setInterval(() => { if (!box.isConnected) return clearInterval(timer); if (!hold && !document.hidden && !box.classList.contains('fits')) go(end() ? 0 : Math.min(at() + 1, items.length - 1)); }, 6000);
}
