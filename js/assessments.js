// Tests and marking guides, for teacher accounts only.
// The questions, answers and marking guides live in the database at lessonKeys/assessments/{P07,P12} (readable only by
// active teachers and admins), never in this page's code. They are uploaded from keys/assessment-P07.md and
// keys/assessment-P12.md with keys/make-assessments.mjs. Being outside lessonKeys/P01–P12, they are never copied to
// students when a class's lesson answers are released.
import { backend } from './backend.js';
import { esc, loadAccess, showDemoBanner, link } from './ui.js';

const app = document.getElementById('app');
document.getElementById('back').href = link('teacher.html');
showDemoBanner();

// A small Markdown renderer for the guides: headings, bold, italic, lists (two-space nesting), quotes, tables and rules.
// Everything is escaped first, so the guide text can't add its own HTML.
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<i>$2</i>');
function markdown(src) {
  const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
  let html = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
    if (/^---+\s*$/.test(l)) { html += '<hr>'; i++; continue; }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim());
      const body = rows.filter((r, k) => !(k === 1 && /^\|[\s|:-]+$/.test(r)));
      html += '<table>' + body.map((r, k) => '<tr>' + cells(r).map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table>';
      continue;
    }
    if (l.startsWith('>')) {
      const q = [];
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      html += `<blockquote>${inline(q.join(' '))}</blockquote>`; continue;
    }
    if (/^\s*-\s/.test(l)) {
      const items = [];
      while (i < lines.length && /^\s*-\s/.test(lines[i])) { const d = lines[i].match(/^\s*/)[0].length >= 2 ? 1 : 0; items.push([d, lines[i].replace(/^\s*-\s/, '')]); i++; }
      let out = '<ul>', depth = 0;
      items.forEach(([d, t], k) => {
        if (d > depth) out += '<ul>'; else if (d < depth) out += '</li></ul></li>'; else if (k) out += '</li>';
        depth = d; out += `<li>${inline(t)}`;
      });
      html += out + '</li>' + (depth ? '</ul></li>' : '') + '</ul>'; continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#|---|\||>|\s*-\s)/.test(lines[i])) p.push(lines[i++]);
    html += `<p>${p.map(inline).join('<br>')}</p>`;
  }
  return html;
}

const ORDER = ['P07', 'P12'];

async function start() {
  const user = await backend.init();
  if (!user) return message('Sign in on the <a href="' + link('teacher.html') + '">teacher dashboard</a> first, then come back to this page.');
  const access = await loadAccess(user);
  if (!access.isTeacher) return message('This page is for teacher accounts that have been approved.');
  let tests;
  try { tests = (await backend.get('lessonKeys/assessments')) || {}; }
  catch (e) { console.error(e); return message("The tests couldn't be loaded. Check your connection and try again."); }
  const ids = ORDER.filter(id => tests[id]).concat(Object.keys(tests).filter(id => !ORDER.includes(id)).sort());
  if (!ids.length) return message('No tests have been uploaded yet.');
  let pick = new URLSearchParams(location.search).get('t');
  if (!ids.includes(pick)) pick = ids[0];
  const draw = () => {
    const t = tests[pick];
    app.innerHTML = `<div class="tabs">${ids.map(id => `<button class="tab ${id === pick ? 'on' : ''}" data-t="${esc(id)}">${esc(tests[id].tab || id)}</button>`).join('')}</div>
      <div class="card">
        <div class="actions"><button class="ghost small" id="print">🖨️ Print or save as PDF</button>
          <span class="muted small">Teacher copy: contains the answers. Don't share it with students.</span></div>
        ${t.formCopyUrl ? `<div class="copybox"><h3 style="margin-top:0">Run this test in your own Microsoft Forms</h3>
          <ol><li>Sign in to Microsoft 365 with your own school account, then open <a href="${esc(t.formCopyUrl)}" target="_blank" rel="noopener">the copy link for this form</a>.</li>
            <li>Select <b>Duplicate it</b>. A copy is saved in your own Forms, with the questions, points and correct answers. Responses come only to you.</li>
            <li>In the copy's <b>Settings</b>, check: only people in your organisation can respond, record name, one response per person, and <b>Show results automatically</b> off until you've marked the written answers.</li>
            <li>When you're ready, use <b>Collect responses</b> to give your class the link.</li></ol>
          <p class="muted small" style="margin:6px 0 0">The copy link lets anyone who has it copy the form and its answers, so share it only with teachers. If your school blocks copying forms from another school, contact the platform owner.</p></div>` : ''}
        <div class="guide">${markdown(t.guide)}</div>
      </div>`;
    app.querySelectorAll('.tab').forEach(b => b.onclick = () => {
      if (b.dataset.t === pick) return;
      pick = b.dataset.t;
      history.replaceState(null, '', link('assessments.html', { t: pick }));
      draw();
    });
    app.querySelector('#print').onclick = () => window.print();
  };
  draw();
}

function message(html) { app.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto"><p>${html}</p></div>`; }

start();
