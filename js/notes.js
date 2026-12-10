// "My notes": the lesson's notes framework (N1, N2 … sections built from the slides), with a blank for every red word
// and a box for the student's own notes. Works for every school: students keep notes here, or copy/download the pages
// into OneNote, Word, Google Docs or a PDF.
//   renderNotebook(el, lesson, { data, save, blank, onenote, title })
//     data    = { b: { blankId: text }, f: { N1: text } }  – the student's saved notes
//     blank   = true → the empty framework (read-only), e.g. for the teacher, or for classes that take notes in OneNote
//     onenote = true → wording for classes that take notes in OneNote
import { esc } from './ui.js';

const C = { navy: '#0b1f33', navy2: '#12304d', teal: '#00a3a3', tealL: '#d6f2f2', red: '#c00000', purple: '#7719aa', light: '#f2f6f9', grey: '#5b6b7b', line: '#c9d6e2' };
const FONT = "font-family:Calibri,Arial,sans-serif;font-size:12pt";

// The notes framework: one section per notes tag, holding every slide tagged with it.
export function framework(lesson) {
  return Object.entries(lesson.notes || {}).map(([tag, title]) => ({
    tag, title,
    slides: lesson.screens.filter(s => s.note === tag && s.body).map(s => ({ id: s.id, title: s.title, body: s.body })),
  }));
}

// Swap each [[red word]] for whatever fill() returns (an input on screen, a word or a blank line in exports).
function withBlanks(slide, fill) {
  let k = 0;
  return slide.body.replace(/\[\[(.+?)\]\]/g, (_, word) => fill(`${slide.id}-${k++}`, word));
}
const line = word => '_'.repeat(Math.min(26, Math.max(12, Math.round(String(word).length * 1.6))));

export function renderNotebook(el, lesson, opts) {
  const data = { b: {}, f: {}, ...(opts.data || {}) };
  data.b = data.b || {}; data.f = data.f || {};
  const fw = framework(lesson);
  const ro = !!opts.blank || !opts.save;
  const intro = opts.onenote
    ? '<b>Your class takes notes in OneNote.</b> Click <b>Copy for OneNote</b>, paste it into a new page in your OneNote notes (Ctrl+V), then fill each red blank line as the lesson goes.'
    : opts.blank
      ? 'The blank notes pages for this lesson. Copy them into a OneNote page, or download them for Word, Google Docs or printing.'
      : 'Fill each blank with the <span class="red">red word</span> from the slide, and add your own notes. Everything saves as you type. You can also copy your notes into OneNote, or download or print them.';
  el.innerHTML = `
    <div class="nb-tools">
      <button class="small" data-x="copy">Copy for OneNote</button>
      <button class="small secondary" data-x="word">Download Word file</button>
      <button class="small ghost" data-x="print">Print or save as PDF</button>
      <span class="muted small" id="nbStatus"></span>
    </div>
    <p class="small">${intro}</p>
    ${fw.map(sec => `<section class="nb-sec">
      <h3><span class="tag">${esc(sec.tag)}</span> ${esc(sec.title)}</h3>
      ${sec.slides.map(sl => `<div class="nb-slide">${withBlanks(sl, (id, word) => ro
        ? `<span class="nb-line">${line(word)}</span>`
        : `<input class="nb-blank" data-b="${id}" maxlength="60" size="${Math.min(18, Math.max(6, word.length + 2))}" value="${esc(data.b[id] || '')}" aria-label="Missing word">`)}</div>`).join('')}
      ${ro ? '<div class="nb-own-blank">My own notes</div>' : `<label>My own notes</label>
      <textarea class="nb-own" data-f="${esc(sec.tag)}" rows="3" maxlength="3000">${esc(data.f[sec.tag] || '')}</textarea>`}
    </section>`).join('')}`;

  const status = t => { const s = el.querySelector('#nbStatus'); if (s) s.textContent = t; };
  if (!ro) {
    let timer = null;
    const queue = () => { status('Saving…'); clearTimeout(timer); timer = setTimeout(async () => {
      try { await opts.save({ b: data.b, f: data.f }); status('Saved ✔'); } catch { status("Couldn't save – check your connection"); }
    }, 700); };
    el.querySelectorAll('.nb-blank').forEach(i => i.oninput = () => { data.b[i.dataset.b] = i.value.slice(0, 60); queue(); });
    el.querySelectorAll('.nb-own').forEach(t => t.oninput = () => { data.f[t.dataset.f] = t.value.slice(0, 3000); queue(); });
  }

  // One HTML document for OneNote, Word and printing. OneNote and Word drop page styles, so the website's coloured
  // boxes are rebuilt as shaded tables with inline styles, and every missing word is a red ________ line to write on.
  const exportHtml = () => {
    const filled = (id, word) => {
      const v = ro ? '' : (data.b[id] || '').trim();
      return v ? `<span style="color:${C.red};font-weight:bold;text-decoration:underline">${esc(v)}</span>`
        : `<span style="color:${C.red}">${line(word)}</span>`;
    };
    const ownNotes = tag => {
      const v = ro ? '' : (data.f[tag] || '').trim();
      const body = v ? esc(v).replace(/\n/g, '<br>') : Array(4).fill('<span style="color:#9aa8b5">' + '_'.repeat(70) + '</span>').join('<br>');
      return `<table width="100%" cellpadding="8" style="border-collapse:collapse;margin:8px 0 4px"><tr><td style="background:${C.light};border:1px solid ${C.line};${FONT}">
        <b style="color:${C.navy2}">My own notes</b><br>${body}</td></tr></table>`;
    };
    const sections = fw.map(sec => `
      <table width="100%" cellpadding="6" style="border-collapse:collapse;margin:18px 0 8px"><tr>
        <td style="background:${C.purple};color:#fff;font-family:Arial;font-size:12pt;font-weight:bold;width:48px;text-align:center">${esc(sec.tag)}</td>
        <td style="background:${C.navy2};color:#fff;font-family:Arial;font-size:15pt;font-weight:bold">${esc(sec.title)}</td></tr></table>
      ${sec.slides.map(sl => exportLayout(withBlanks(sl, filled))).join('')}
      ${ownNotes(sec.tag)}`).join('');
    return `<table width="100%" cellpadding="10" style="border-collapse:collapse"><tr><td style="background:${C.navy};color:#fff;font-family:Arial">
        <span style="font-size:20pt;font-weight:bold">${esc(opts.title || lesson.title)}</span><br>
        <span style="font-size:11pt;color:#cfe0ee">Securing the Digital World · Name: ____________________ · Date: ${ro ? '______________' : new Date().toLocaleDateString('en-AU')}</span></td></tr></table>
      <p style="${FONT};color:${C.grey}">Fill each <span style="color:${C.red}">red line</span> with the red word from the slide.</p>${sections}`;
  };
  const fullDoc = (title, extraHead = '') => `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
    <style>@page { size: A4; margin: 16mm; } body { ${FONT}; -webkit-print-color-adjust: exact; print-color-adjust: exact; } img { max-width: 100%; }</style>${extraHead}</head>
    <body>${exportHtml()}</body></html>`;

  el.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
    const name = (opts.title || lesson.title).replace(/[^\w -]+/g, '').trim() || 'notes';
    if (b.dataset.x === 'copy') {
      const html = exportHtml();
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([htmlToText(html)], { type: 'text/plain' }),
        })]);
        status('Copied ✔ – now click in your OneNote page and paste (Ctrl+V)');
      } catch { status('Copy was blocked by the browser – use Download Word file instead'); }
    } else if (b.dataset.x === 'word') {
      const doc = fullDoc(name).replace('<html>', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿', doc], { type: 'application/msword' }));
      a.download = name + '.doc'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      status('Downloaded ✔ – open it in Word or Google Docs (or OneNote: Insert → File printout)');
    } else {
      // Print from this page: everything except the notes is hidden while printing. (A hidden frame froze the browser,
      // because images in an invisible frame never load.) In the print window choose "Save as PDF" to get a PDF.
      status('Getting the pages ready…');
      printNotes(exportHtml(), name).then(() => status('To get a PDF, choose "Save as PDF" as the printer.'))
        .catch(() => status("Printing didn't start – use Download Word file instead"));
    }
  });
  return { exportHtml };
}

// Turn the website's slide layout into Word/OneNote-friendly HTML with inline styles.
function exportLayout(html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  // Card rows (LAN / WAN / WPAN etc.) → one table row of shaded cells
  box.querySelectorAll('.cards2, .cards3, .cols').forEach(group => {
    const cells = [...group.children];
    const w = Math.floor(100 / Math.max(1, cells.length));
    const t = document.createElement('table');
    t.setAttribute('width', '100%'); t.setAttribute('cellpadding', '8');
    t.setAttribute('style', 'border-collapse:separate;border-spacing:6px;margin:4px 0');
    const tr = t.insertRow();
    cells.forEach(c => { const td = tr.insertCell(); td.setAttribute('width', w + '%'); td.setAttribute('style', `background:${C.tealL};border-left:4px solid ${C.teal};vertical-align:top;${FONT}`); td.innerHTML = c.innerHTML; });
    group.replaceWith(t);
  });
  box.querySelectorAll('table.lesson-table').forEach(t => { t.setAttribute('width', '100%'); t.setAttribute('cellpadding', '6'); t.setAttribute('style', 'border-collapse:collapse;margin:6px 0'); });
  box.querySelectorAll('table.lesson-table tr').forEach((tr, i) => [...tr.children].forEach(c => {
    const head = i === 0, side = c.tagName === 'TH' && !head;
    c.setAttribute('style', `border:1px solid ${C.line};vertical-align:top;text-align:left;${FONT};font-size:11pt;` +
      (head ? `background:${C.navy};color:#fff;font-weight:bold` : side ? `background:${C.light};font-weight:bold` : ''));
  }));
  box.querySelectorAll('h3').forEach(h => h.setAttribute('style', `font-family:Arial;font-size:13pt;margin:2px 0;color:${C.navy2}`));
  box.querySelectorAll('p, li').forEach(p => p.setAttribute('style', `${FONT};margin:3px 0`));
  box.querySelectorAll('.muted').forEach(p => p.setAttribute('style', `${FONT};font-size:11pt;color:${C.grey};margin:3px 0`));
  box.querySelectorAll('figure').forEach(f => f.setAttribute('style', 'margin:8px 0'));
  box.querySelectorAll('figcaption').forEach(f => f.setAttribute('style', `${FONT};font-size:10pt;color:${C.grey}`));
  // Word stretches an image that has only a width, so give it both, keeping the diagram's shape (width/height come from the lesson).
  box.querySelectorAll('img').forEach(img => {
    const w0 = +img.getAttribute('width') || 1200, h0 = +img.getAttribute('height') || 470;
    const w = 600, h = Math.round(w * h0 / w0);
    img.src = new URL(img.getAttribute('src'), location.href).href;
    img.setAttribute('width', w); img.setAttribute('height', h);
    img.setAttribute('style', `width:${w}px;height:${h}px`);
    img.removeAttribute('class'); img.removeAttribute('loading');
  });
  return `<div style="${FONT};margin:4px 0 10px">${box.innerHTML}</div>`;
}
async function printNotes(html, title) {
  if (!document.getElementById('sdw-print-css')) {
    const st = document.createElement('style'); st.id = 'sdw-print-css';
    st.textContent = `.sdw-print { display: none; }
      @media print { @page { size: A4; margin: 14mm; }
        body.sdw-printing > *:not(.sdw-print) { display: none !important; }
        body.sdw-printing { background: #fff !important; margin: 0 !important; padding: 0 !important; }
        body.sdw-printing .sdw-print { display: block; ${FONT}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .sdw-print table, .sdw-print figure, .sdw-print img { break-inside: avoid; } }`;
    document.head.appendChild(st);
  }
  document.querySelectorAll('.sdw-print').forEach(x => x.remove());
  const area = document.createElement('div');
  area.className = 'sdw-print'; area.innerHTML = html;
  document.body.appendChild(area);
  // Wait (up to 5 s) for the diagrams so the printout isn't missing them.
  await Promise.race([
    Promise.all([...area.querySelectorAll('img')].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))),
    new Promise(r => setTimeout(r, 5000)),
  ]);
  const oldTitle = document.title; document.title = title; // becomes the PDF's file name
  document.body.classList.add('sdw-printing');
  const done = () => { document.body.classList.remove('sdw-printing'); area.remove(); document.title = oldTitle; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  // Some browsers return from print() straight away; afterprint tidies up, and this is a fallback.
  setTimeout(() => { if (document.body.classList.contains('sdw-printing')) done(); }, 60000);
}

function htmlToText(html) {
  const d = document.createElement('div'); d.innerHTML = html.replace(/<br>/g, '\n'); return d.innerText;
}
