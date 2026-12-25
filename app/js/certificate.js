// How an official paper looks. One file for the family's phone and for the office that prepares it,
// so what the registrar sees before pressing "send" is exactly what the family receives.
export const DOCS = {
  reportcard: ['Report card', 'جلاء مدرسي', 'Marks of the year, attendance and result', 'علامات العام والدوام والنتيجة'],
  transcript: ['Transcript', 'تسلسل دراسي', "Your child's classes by year", 'الصفوف التي درسها الطالب في كل عام'],
  enrolment: ['Enrolment certificate', 'إفادة قيد', 'Confirms your child studies here this year', 'تثبت أن الطالب مسجّل في المدرسة هذا العام'],
  marksheet: ['Mark sheet', 'كشف درجات', 'Published results by term', 'النتائج المنشورة لكل فصل'],
  conduct: ['Conduct certificate', 'شهادة سلوك', 'Good conduct and attendance', 'حسن السيرة والسلوك والمواظبة'],
  transfer: ['Transfer paper', 'وثيقة انتقال', 'To move to another school', 'للانتقال إلى مدرسة أخرى'],
  fees: ['Fee statement', 'كشف حساب مالي', 'Instalments, what was paid and what is left', 'الأقساط والمدفوع والمتبقي'],
  other: ['Another paper', 'ورقة أخرى', 'Write what you need', 'اكتبوا ما تحتاجونه'],
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = v => (v == null ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }));
export const docTitle = (d, tt) => (d.type === 'other' && (d.purpose || d.title) ? d.purpose || d.title : tt(DOCS[d.type][0], DOCS[d.type][1]));

// The school's stamp: its own picture when it uploaded one, otherwise a round seal drawn with its name.
export function stampSvg(school, date = '') {
  const words = String(school.name_ar || school.name_en || '').split(/\s+/), lines = [''];
  for (const w of words) (lines.at(-1) + ' ' + w).trim().length > 12 && lines.at(-1) ? lines.push(w) : (lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim());
  const show = lines.slice(0, 3), size = Math.min(17, 142 / Math.max(...show.map(l => l.length), 1)), y0 = 80 - (show.length - 1) * (size * 0.72);
  const en = String(school.name_en || 'AHSCHOOLS').toUpperCase().slice(0, 34);
  return `<svg class="seal-svg" viewBox="0 0 160 160" fill="none" stroke="currentColor" role="img" aria-label="${esc(school.name_ar || school.name_en)}"><defs><path id="ring-t" d="M80 80m-60 0a60 60 0 1 1 120 0"/></defs>
    <circle cx="80" cy="80" r="76" stroke-width="3.5"/><circle cx="80" cy="80" r="71" stroke-width="1"/><circle cx="80" cy="80" r="50" stroke-width="1.5"/>
    <g fill="currentColor" stroke="none" font-family="Alexandria, sans-serif" text-anchor="middle"><text font-size="${Math.min(11, 300 / en.length)}" font-weight="700" letter-spacing=".6"><textPath href="#ring-t" startOffset="50%">${esc(en)}</textPath></text>
    ${show.map((l, i) => `<text x="80" y="${y0 + i * size * 1.44 + size * 0.36}" font-size="${size}" font-weight="800">${esc(l)}</text>`).join('')}
    <text x="80" y="143" font-size="9.5" font-weight="700" direction="ltr">${esc(date)}</text></g></svg>`;
}
function body(type, c, tt) {
  const s = c.student, f = s.gender === 'f', name = tt(s.name_en, s.name_ar || s.name_en), cls = tt(s.class_en, s.class_ar || s.class_en), who = f ? 'الطالبة' : 'الطالب', school = c.school.name_ar;
  return {
    enrolment: () => tt(`This is to certify that ${name} (student no. ${s.student_no}) is enrolled at ${c.school.name_en} in ${cls} for the academic year ${c.year}. Issued at the request of the family.`,
      `تشهد إدارة ${school} بأن ${who} ${name} ${f ? 'ذات' : 'ذا'} الرقم المدرسي ${s.student_no} ${f ? 'مسجّلة' : 'مسجّل'} لدينا في ${cls} للعام الدراسي ${c.year}، وقد أُعطيت ${f ? 'لها' : 'له'} هذه الإفادة بناءً على طلب ${f ? 'وليّ أمرها' : 'وليّ أمره'}.`),
    conduct: () => tt(`This is to certify that ${name}, of ${cls}, is known to us for good conduct and behaviour.${c.attendance?.rate != null ? ` Attendance this year: ${c.attendance.rate}%.` : ''}`,
      `تشهد إدارة ${school} بأن ${who} ${name} في ${cls} ${f ? 'حسنة' : 'حسن'} السيرة والسلوك.${c.attendance?.rate != null ? ` نسبة المواظبة هذا العام ${c.attendance.rate}%.` : ''}`),
    transcript: () => tt(`Study record of ${name} (student no. ${s.student_no}), enrolled on ${s.enrolled_on || '–'}.`, `السجل الدراسي ${f ? 'للطالبة' : 'للطالب'} ${name} ${f ? 'ذات' : 'ذي'} الرقم المدرسي ${s.student_no}، تاريخ التسجيل ${s.enrolled_on || '–'}.`),
    marksheet: () => tt(`Published results of ${name}, ${cls}, academic year ${c.year}.`, `النتائج المنشورة ${f ? 'للطالبة' : 'للطالب'} ${name}، ${cls}، العام الدراسي ${c.year}.`),
    reportcard: () => tt(`Report card of ${name} (student no. ${s.student_no}), ${cls}, academic year ${c.year}.`, `جلاء ${who} ${name}، الرقم المدرسي ${s.student_no}، ${cls}، العام الدراسي ${c.year}.`),
    transfer: () => tt(`We state that ${name} (student no. ${s.student_no}, born ${s.dob || '–'}) studied at our school in ${cls} in the academic year ${c.year}. The school has no objection to the transfer to another school.`,
      `تبيّن إدارة ${school} أن ${who} ${name}، ${f ? 'مواليد' : 'مواليد'} ${s.dob || '–'}، ${f ? 'ذات' : 'ذا'} الرقم المدرسي ${s.student_no}، ${f ? 'كانت' : 'كان'} يتابع الدراسة لدينا في ${cls} للعام الدراسي ${c.year}، ولا مانع لدى المدرسة من ${f ? 'انتقالها' : 'انتقاله'} إلى مدرسة أخرى.`.replace('كانت يتابع', 'كانت تتابع')),
    fees: () => tt(`Account of ${name}, ${cls}, academic year ${c.year}.`, `كشف حساب ${who} ${name}، ${cls}، العام الدراسي ${c.year}.`),
    other: () => (c.body ? '' : tt(`For ${name}, ${cls}.`, `تخص ${who} ${name}، ${cls}.`)),
  }[type]();
}
function table(type, c, tt) {
  const cur = v => `${Number(v).toLocaleString('en-US')} ${c.currency === 'SYP' ? tt('SYP', 'ل.س') : esc(c.currency)}`;
  if (type === 'transcript') return `<table class="doc-table"><tr><th>${tt('Year', 'العام')}</th><th>${tt('Class', 'الصف')}</th><th>${tt('Result', 'النتيجة')}</th></tr>${c.history.map(h => `<tr><td dir="ltr">${esc(h.year)}</td><td>${esc(tt(h.class_en, h.class_ar))}</td><td>${h.now ? tt('Studying now', 'يتابع دراسته') : esc(h.result || h.note_ar || '')}</td></tr>`).join('')}</table>`;
  if (type === 'marksheet' || type === 'reportcard') return (c.terms.map(t => `<p class="doc-sub">${tt(`Term ${t.term}`, t.term === 1 ? 'الفصل الأول' : 'الفصل الثاني')}</p>
    <table class="doc-table">${t.subjects.map(r => `<tr><td>${esc(tt(r.name_en, r.name_ar))}</td><td class="num">${n1(r.avg)}</td></tr>`).join('')}<tr class="tot"><td>${tt('Average', 'المعدل')}</td><td class="num">${n1(t.overall)}</td></tr></table>`).join('')
    || `<p class="muted">${tt('No published results yet.', 'لا توجد نتائج منشورة بعد.')}</p>`) + (type === 'reportcard' && c.attendance?.rate != null ? `<p class="doc-sub">${tt(`Attendance ${n1(c.attendance.rate)}%, absent ${c.attendance.absent} days`, `الدوام ${n1(c.attendance.rate)}%، الغياب ${c.attendance.absent} يوم`)}</p>` : '');
  if (type === 'fees') return `<table class="doc-table"><tr><th>${tt('Instalment', 'القسط')}</th><th>${tt('Due', 'الاستحقاق')}</th><th>${tt('Amount', 'المبلغ')}</th><th>${tt('Paid', 'المدفوع')}</th></tr>${c.invoices.map(i => `<tr><td>${esc(i.title)}</td><td dir="ltr">${esc(i.due_date || '–')}</td><td class="num">${cur(i.amount)}</td><td class="num">${cur(i.paid)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="2">${tt('Total', 'المجموع')}</td><td class="num">${cur(c.total)}</td><td class="num">${cur(c.paid)}</td></tr><tr class="tot"><td colspan="3">${tt('Left to pay', 'المتبقي')}</td><td class="num">${cur(Math.max(0, c.total - c.paid))}</td></tr></table>`;
  return '';
}
// o: { tt, base (server address), logo, qr } — without a qr it is a draft and carries no stamp.
export function certificate(doc, c, { tt, base = '', logo = '', qr = '' }) {
  const img = p => esc(base + p), st = c.stamp || {}, issued = Boolean(qr), text = body(doc.type, c, tt);
  return `<article class="doc${issued ? '' : ' draft'}">
    <header><img src="${esc(c.logo ? base + c.logo : logo)}" alt=""><div><b>${esc(tt(c.school.name_en, c.school.name_ar))}</b><small>${esc(tt(c.school.address_en, c.school.address_ar) || '')}</small></div><div class="doc-no"><small>${tt('No.', 'الرقم')} <span dir="ltr">${esc(doc.ref)}</span></small><small>${tt('Date', 'التاريخ')} <span dir="ltr">${esc(c.issued_on)}</span></small></div></header>
    <h2>${esc(docTitle({ ...doc, title: c.title }, tt))}</h2>
    ${text ? `<p class="doc-body">${esc(text).replace(/\d{4}-\d\d-\d\d/g, '<span dir="ltr" style="white-space:nowrap">$&</span>')}</p>` : ''}${c.body ? `<p class="doc-body doc-free">${esc(c.body)}</p>` : ''}${c.file ? `<img class="doc-file" src="${img(c.file)}" alt="${tt('The attached paper', 'الورقة المرفقة')}">` : ''}
    ${table(doc.type, c, tt)}${c.note ? `<p class="doc-note">${esc(c.note)}</p>` : ''}
    <div class="doc-sign"><div class="doc-who"><small>${tt('School director', 'إدارة المدرسة')}</small><b>${esc(tt(c.school.director_en, c.school.director_ar) || '')}</b>${issued && st.signature ? `<img class="doc-hand" src="${img(st.signature)}" alt="${tt('Signature', 'التوقيع')}">` : ''}</div>
      ${issued ? `<div class="doc-stamp">${st.image ? `<img src="${img(st.image)}" alt="${tt('School stamp', 'ختم المدرسة')}">` : stampSvg(c.school, c.issued_on)}</div>` : `<div class="doc-stamp unstamped">${tt('The stamp appears when you send it', 'يظهر الختم عند الإرسال')}</div>`}</div>
    ${issued ? `<footer><div class="qr" role="img" aria-label="${tt('QR code to verify this document', 'رمز QR للتحقق من الوثيقة')}">${qr}</div><div><b style="color:var(--ok)">${tt('Verified document', 'وثيقة موثّقة')}</b><small>${tt('Scan the code to check it is genuine', 'امسح الرمز للتحقق من صحة الوثيقة')}</small><small dir="ltr">${esc(doc.ref)} · ${esc(doc.verify_code)}</small></div></footer>` : ''}
  </article>`;
}
