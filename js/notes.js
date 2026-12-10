// "My notes": the lesson's notes framework (N1, N2 … sections built from the slides), with a blank for every red word
// and a box for the student's own notes. Works for every school: students can keep notes here, or copy/download the
// pages into OneNote, Word, Google Docs or a PDF.
//   renderNotebook(el, lesson, { data, save, blank, title }) → draws the notebook; returns { exportHtml() }
//   data = { b: { blankId: text }, f: { N1: text } }
import { esc } from './ui.js';

// The notes framework: one section per OneNote tag, holding every slide tagged with it.
export function framework(lesson) {
  return Object.entries(lesson.notes || {}).map(([tag, title]) => ({
    tag, title,
    slides: lesson.screens.filter(s => s.note === tag && s.body).map(s => ({ id: s.id, title: s.title, body: s.body })),
  }));
}

// Swap each [[red word]] for an input (or, for export, the student's word in red / a blank line).
function withBlanks(slide, fill) {
  let k = 0;
  return slide.body.replace(/\[\[(.+?)\]\]/g, (_, word) => fill(`${slide.id}-${k++}`, word));
}

export function renderNotebook(el, lesson, opts) {
  const data = { b: {}, f: {}, ...(opts.data || {}) };
  data.b = data.b || {}; data.f = data.f || {};
  const fw = framework(lesson);
  const ro = !!opts.blank || !opts.save;
  el.innerHTML = `
    <div class="nb-tools">
      <button class="small" data-x="copy">Copy for OneNote</button>
      <button class="small secondary" data-x="word">Download Word file</button>
      <button class="small ghost" data-x="print">Print or save as PDF</button>
      <span class="muted small" id="nbStatus"></span>
    </div>
    <p class="muted small">${opts.blank
      ? 'The blank notes framework for this lesson. Copy it into a OneNote page (or download it) for students to fill in.'
      : 'Fill each blank with the <span class="red">red word</span> from the slide, and add your own notes. Everything saves as you type. In OneNote? Click <b>Copy for OneNote</b> and paste into your page.'}</p>
    ${fw.map(sec => `<section class="nb-sec">
      <h3><span class="tag">${esc(sec.tag)}</span> ${esc(sec.title)}</h3>
      ${sec.slides.map(sl => `<div class="nb-slide">${withBlanks(sl, (id, word) =>
        `<input class="nb-blank" data-b="${id}" maxlength="60" size="${Math.min(18, Math.max(6, word.length + 2))}" value="${esc(data.b[id] || '')}" ${ro ? 'disabled' : ''} aria-label="Blank">`)}</div>`).join('')}
      <label>My own notes</label>
      <textarea class="nb-own" data-f="${esc(sec.tag)}" rows="3" maxlength="3000" ${ro ? 'disabled' : ''}>${esc(data.f[sec.tag] || '')}</textarea>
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

  const exportHtml = () => {
    const blank = '<span style="display:inline-block;min-width:90px;border-bottom:1px solid #333">&nbsp;</span>';
    const body = fw.map(sec => `<h2 style="font-family:Arial;color:#12304d;font-size:18pt;margin:18px 0 6px">${esc(sec.tag)} · ${esc(sec.title)}</h2>
      ${sec.slides.map(sl => inlineStyles(withBlanks(sl, (id) => {
        const v = (data.b[id] || '').trim();
        return opts.blank || !v ? blank : `<span style="color:#c00000;font-weight:bold">${esc(v)}</span>`;
      }))).join('')}
      <p style="font-family:Calibri;font-size:12pt"><b>My own notes:</b><br>${opts.blank ? blank + blank + blank : esc(data.f[sec.tag] || '').replace(/\n/g, '<br>') || blank}</p>`).join('');
    return `<h1 style="font-family:Arial;color:#0b1f33;font-size:22pt">${esc(opts.title || lesson.title)}</h1>
      <p style="font-family:Calibri;color:#555">Date: ${new Date().toLocaleDateString('en-AU')}</p>${body}`;
  };

  el.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
    const html = exportHtml();
    const name = (opts.title || lesson.title).replace(/[^\w -]+/g, '').trim() || 'notes';
    if (b.dataset.x === 'copy') {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([htmlToText(html)], { type: 'text/plain' }),
        })]);
        status('Copied – now paste into your OneNote page (Ctrl+V)');
      } catch { status('Copy was blocked – use Download Word file instead'); }
    } else if (b.dataset.x === 'word') {
      const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(name)}</title>
        <style>@page { size: A4; margin: 2cm; } body { font-family: Calibri, Arial; font-size: 12pt; }</style></head><body>${html}</body></html>`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿', doc], { type: 'application/msword' }));
      a.download = name + '.doc'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      status('Downloaded – open it in Word or Google Docs, or insert it into OneNote');
    } else {
      const w = window.open('', '_blank');
      if (!w) { status('Pop-up blocked – allow pop-ups to print'); return; }
      w.document.write(`<html><head><title>${esc(name)}</title><style>@page { size: A4; margin: 18mm; } body { font-family: Calibri, Arial; font-size: 12pt; }</style></head><body>${html}</body></html>`);
      w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
    }
  });
  return { exportHtml };
}

// OneNote and Word drop CSS classes on paste, so give the slide layouts inline styles.
function inlineStyles(html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  box.querySelectorAll('table').forEach(t => t.setAttribute('style', 'border-collapse:collapse;margin:6px 0;font-family:Calibri;font-size:11pt'));
  box.querySelectorAll('th, td').forEach(c => c.setAttribute('style', 'border:1px solid #999;padding:4px 8px;vertical-align:top;text-align:left'));
  box.querySelectorAll('.cards2 > div, .cards3 > div, .cols > div').forEach(d => d.setAttribute('style', 'border-left:4px solid #00a3a3;padding:2px 10px;margin:6px 0'));
  box.querySelectorAll('h3').forEach(h => h.setAttribute('style', 'font-family:Arial;font-size:13pt;margin:4px 0;color:#12304d'));
  box.querySelectorAll('p, li').forEach(p => p.setAttribute('style', 'font-family:Calibri;font-size:12pt;margin:3px 0'));
  box.querySelectorAll('.muted').forEach(p => p.setAttribute('style', 'font-family:Calibri;font-size:11pt;color:#555;margin:3px 0'));
  return box.innerHTML;
}
function htmlToText(html) {
  const d = document.createElement('div'); d.innerHTML = html.replace(/<br>/g, '\n'); return d.innerText;
}
