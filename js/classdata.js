// Teacher class page – Progress and Attendance tabs.
//   renderProgress(el, ctx)   – every student × every lesson, and a drill-down into one lesson's answers
//   renderAttendance(el, ctx) – every led lesson (session) × every student, editable, with CSV export
// ctx = { cid, cls, members }
import { backend } from './backend.js';
import { esc, toCSV, download, fmtDate } from './ui.js';
import { LESSONS, loadLesson } from './lessons.js';
import { takesResponse, hasKey, mark, TYPE_NAMES } from './activities.js';
import { ATT, ATT_SHORT } from './live.js';

const sorted = members => Object.entries(members).sort((a, b) => a[1].alias.localeCompare(b[1].alias));
const parse = x => { try { return { v: JSON.parse(x.v), locked: !!x.locked, at: x.at }; } catch { return null; } };
const when = t => (t ? new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '–');
const fileBase = cls => `${cls.name} - ${cls.year} S${cls.semester}`;

/* ================= Progress ================= */
export async function renderProgress(el, ctx, lessonId = null) {
  el.innerHTML = '<p class="muted">Loading progress…</p>';
  if (lessonId) return renderLesson(el, ctx, lessonId);
  const { cid, cls, members } = ctx;
  const [progress, responses] = await Promise.all([
    backend.get(`progress/${cid}`).catch(() => null), backend.get(`responses/${cid}`).catch(() => null)]);
  const ready = LESSONS.filter(l => l.ready);
  const lessons = await Promise.all(ready.map(l => loadLesson(l.id)));
  const keysByLesson = Object.fromEntries(await Promise.all(ready.map(async l => [l.id, (await backend.get('lessonKeys/' + l.id).catch(() => null)) || {}])));
  const rows = sorted(members);
  const cell = (u, l, lesson) => {
    const p = ((progress || {})[u] || {})[l.id];
    if (!p) return { txt: '–', cls: '', csv: 'Not started' };
    const seen = Object.keys(p.seen || {}).length, total = lesson.screens.length;
    const rs = ((responses || {})[l.id] || {})[u] || {};
    const marked = lesson.screens.filter(s => hasKey(s) && rs[s.id]).map(s => { const r = parse(rs[s.id]); return r && r.locked ? mark(s, r.v, keysByLesson[l.id][s.id]) : null; }).filter(Boolean);
    const score = marked.length ? Math.round(100 * marked.filter(m => m.correct).length / marked.length) : null;
    const status = p.done ? 'Completed' : `${seen}/${total} screens`;
    return { txt: `${p.done ? '✔ ' : ''}${status}${score != null ? ` · ${score}%` : ''}`, cls: p.done ? 'done' : 'part', csv: `${status}${score != null ? ` (${score}% correct)` : ''}` };
  };
  el.innerHTML = `<div class="row" style="align-items:center"><h2 class="col" style="margin:0">Progress</h2><button class="small ghost" id="pcsv">⬇ Progress CSV</button></div>
    <p class="muted small">Each cell shows screens seen (or ✔ completed) and the % of marked activities a student got fully right. Click a lesson for every answer.</p>
    ${rows.length ? `<div class="table-wrap"><table class="prog"><tr><th>Student</th>${ready.map(l => `<th><a href="#" data-lesson="${l.id}">${l.n}. ${esc(l.title)}</a></th>`).join('')}</tr>
      ${rows.map(([u, m]) => `<tr><td><b>${esc(m.alias)}</b></td>${ready.map((l, k) => { const c = cell(u, l, lessons[k]); return `<td class="pc ${c.cls}">${c.txt}</td>`; }).join('')}</tr>`).join('')}</table></div>`
      : '<p class="muted">No students yet.</p>'}
    <p class="muted small">Lessons not yet on the platform don't appear here.</p>`;
  el.querySelectorAll('[data-lesson]').forEach(a => a.onclick = e => { e.preventDefault(); renderProgress(el, ctx, a.dataset.lesson); });
  el.querySelector('#pcsv').onclick = () => download(`${fileBase(cls)} - progress.csv`, toCSV([
    ['Alias', ...ready.map(l => `${l.n}. ${l.title}`)],
    ...rows.map(([u, m]) => [m.alias, ...ready.map((l, k) => cell(u, l, lessons[k]).csv)]),
  ]));
}

async function renderLesson(el, ctx, lid) {
  const { cid, cls, members } = ctx;
  const lesson = await loadLesson(lid);
  const info = LESSONS.find(l => l.id === lid);
  const [progress, responses, keys, notes] = await Promise.all([
    backend.get(`progress/${cid}`).catch(() => null), backend.get(`responses/${cid}/${lid}`).catch(() => null),
    backend.get('lessonKeys/' + lid).catch(() => null), backend.get(`notes/${cid}`).catch(() => null)]);
  const acts = lesson.screens.filter(takesResponse);
  const blanks = (lesson.screens.filter(s => s.note && s.body).map(s => (s.body.match(/\[\[/g) || []).length).reduce((a, b) => a + b, 0));
  const rows = sorted(members);
  const result = (u, s) => {
    const x = ((responses || {})[u] || {})[s.id]; const r = x && parse(x);
    if (!r) return { h: '<span class="muted">–</span>', t: '' };
    if (!r.locked && s.type !== 'path') return { h: '<span class="muted">…</span>', t: 'Started, not locked in' };
    if (s.type === 'tps') return { h: `<span title="${esc(r.v.pair)}">✎</span>`, t: r.v.pair };
    if (s.type === 'exit') return { h: `<span title="${esc((r.v.a || []).join(' | '))}">✎ ${r.v.c || ''}</span>`, t: `Confidence ${r.v.c}: ${(r.v.a || []).join(' | ')}` };
    if (s.type === 'path') { const e = s.nodes[(r.v || []).slice(-1)[0]]?.end; return { h: { good: '✔', ok: '◐', bad: '✖' }[e] || '…', t: e || 'Exploring' }; }
    const m = mark(s, r.v, (keys || {})[s.id]);
    if (!m) return { h: 'Locked', t: 'Locked in (no key)' };
    const part = m.parts ? ` ${m.parts.filter(Boolean).length}/${m.parts.length}` : '';
    return { h: m.correct ? '<span class="t-green">✔</span>' : `<span class="t-red">✖${part}</span>`, t: m.correct ? 'Correct' : 'Not quite' + part };
  };
  el.innerHTML = `<p><a href="#" id="backAll">← All lessons</a></p>
    <div class="row" style="align-items:center"><h2 class="col" style="margin:0">${info.n}. ${esc(lesson.title)}</h2><button class="small ghost" id="lcsv">⬇ Answers CSV</button></div>
    <p class="muted small">✔ correct · ✖ not quite (with parts right) · … started · ✎ written answer (hover to read, or open below) · – not attempted. Choose a path: ✔ good, ◐ better, ✖ poor ending.</p>
    <div class="table-wrap"><table class="prog small-table"><tr><th>Student</th><th>Seen</th><th>Mode</th><th>Last active</th><th>Notes</th>
      ${acts.map(s => `<th title="${esc(s.title)}">${lesson.screens.indexOf(s) + 1}. ${esc(TYPE_NAMES[s.type])}</th>`).join('')}</tr>
    ${rows.map(([u, m]) => {
      const p = ((progress || {})[u] || {})[lid] || {};
      const n = (((notes || {})[u] || {})[lid] || {});
      const filled = Object.values(n.b || {}).filter(v => String(v).trim()).length;
      return `<tr><td><b>${esc(m.alias)}</b></td><td>${p.done ? '✔ Done' : `${Object.keys(p.seen || {}).length}/${lesson.screens.length}`}</td>
        <td>${p.mode === 'live' ? 'Led' : p.mode === 'self' ? 'Self-paced' : '–'}</td><td>${when(p.at)}</td>
        <td>${n.at ? `${filled}/${blanks}` : '–'}</td>${acts.map(s => `<td class="center">${result(u, s).h}</td>`).join('')}</tr>`;
    }).join('')}</table></div>
    <h3 style="margin-top:18px">Written answers</h3>
    ${acts.filter(s => s.type === 'tps' || s.type === 'exit').map(s => `<details><summary><b>${esc(s.title)}</b></summary>
      ${rows.map(([u, m]) => { const x = ((responses || {})[u] || {})[s.id]; const r = x && parse(x); if (!r || !r.locked) return '';
        return s.type === 'tps' ? `<p><b>${esc(m.alias)}</b>${r.v.partner ? ' + ' + esc(r.v.partner) : ''}: ${esc(r.v.pair)}</p>`
          : `<div class="exit-ans"><b>${esc(m.alias)}</b> · confidence ${r.v.c || '–'}${(r.v.a || []).map((a, k) => `<p><i>${esc(s.prompts[k])}</i><br>${esc(a)}</p>`).join('')}</div>`; }).join('') || '<p class="muted">None yet.</p>'}</details>`).join('')}`;
  el.querySelector('#backAll').onclick = e => { e.preventDefault(); renderProgress(el, ctx); };
  el.querySelector('#lcsv').onclick = () => download(`${fileBase(cls)} - ${info.n} ${lesson.title} - answers.csv`, toCSV([
    ['Alias', 'Screens seen', 'Completed', 'Mode', 'Last active', 'Notes blanks filled', ...acts.map(s => `${lesson.screens.indexOf(s) + 1}. ${s.title}`)],
    ...rows.map(([u, m]) => {
      const p = ((progress || {})[u] || {})[lid] || {};
      const n = (((notes || {})[u] || {})[lid] || {});
      return [m.alias, Object.keys(p.seen || {}).length, p.done ? 'Yes' : 'No', p.mode || '', p.at ? new Date(p.at).toISOString() : '',
        n.at ? Object.values(n.b || {}).filter(v => String(v).trim()).length : '', ...acts.map(s => result(u, s).t)];
    }),
  ]));
}

/* ================= Attendance ================= */
export async function renderAttendance(el, ctx) {
  const { cid, cls, members } = ctx;
  el.innerHTML = '<p class="muted">Loading attendance…</p>';
  const all = (await backend.get(`attendance/${cid}`).catch(() => null)) || {};
  const sessions = Object.entries(all).filter(([, a]) => a && a.lessonId).sort((a, b) => (a[1].startedAt || 0) - (b[1].startedAt || 0));
  const rows = sorted(members);
  const title = a => { const l = LESSONS.find(x => x.id === a.lessonId); return l ? `${l.n}. ${l.title}` : a.lessonId; };
  el.innerHTML = `<div class="row" style="align-items:center"><h2 class="col" style="margin:0">Attendance</h2><button class="small ghost" id="acsv">⬇ Attendance CSV</button></div>
    <p class="muted small">One column per lesson you led. Students are marked automatically when they connect (P present, L late after 10 minutes, A not seen by the end). Change any mark with its menu.</p>
    ${!sessions.length ? '<p class="muted">No led lessons yet. Attendance is recorded each time you click Lead.</p>' : `<div class="table-wrap"><table class="prog small-table">
      <tr><th>Student</th>${sessions.map(([, a]) => `<th>${fmtDate(a.startedAt)}<br><span class="muted small">${esc(title(a))}</span></th>`).join('')}<th>Present</th></tr>
      ${rows.map(([u, m]) => {
        const marks = sessions.map(([, a]) => ((a.marks || {})[u] || {}).s || '');
        const here = marks.filter(s => s === 'present' || s === 'late').length;
        return `<tr><td><b>${esc(m.alias)}</b></td>${sessions.map(([sid], k) => `<td><select class="att ${marks[k]}" data-s="${sid}" data-u="${u}">
          <option value="">–</option>${Object.keys(ATT).map(x => `<option value="${x}" ${marks[k] === x ? 'selected' : ''}>${ATT_SHORT[x]}</option>`).join('')}</select></td>`).join('')}
          <td>${here}/${sessions.length}</td></tr>`;
      }).join('')}</table></div>`}`;
  el.querySelectorAll('select[data-s]').forEach(sel => sel.onchange = async () => {
    const path = `attendance/${cid}/${sel.dataset.s}/marks/${sel.dataset.u}`;
    if (sel.value) await backend.set(path, { s: sel.value, at: backend.now(), auto: false }); else await backend.remove(path);
    sel.className = 'att ' + sel.value;
  });
  el.querySelector('#acsv').onclick = () => download(`${fileBase(cls)} - attendance.csv`, toCSV([
    ['Alias', ...sessions.map(([, a]) => `${new Date(a.startedAt).toISOString().slice(0, 10)} ${title(a)}`)],
    ...rows.map(([u, m]) => [m.alias, ...sessions.map(([, a]) => ATT[((a.marks || {})[u] || {}).s] || '')]),
  ]));
}
