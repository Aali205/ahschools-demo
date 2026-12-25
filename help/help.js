// Marks the section being read in the contents, and opens every picture before printing.
const links = [...document.querySelectorAll('nav a')];
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-15% 0px -75% 0px' });
document.querySelectorAll('section').forEach(s => io.observe(s));
document.querySelectorAll('img[loading]').forEach(i => addEventListener('beforeprint', () => { i.loading = 'eager'; }));
document.querySelector('.cover button').addEventListener('click', async () => { const p = [...document.images].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); }); await Promise.all(p); print(); });
