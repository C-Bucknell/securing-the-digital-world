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
// Two views of the same data: 'grid' (one coloured square per student per lesson, with who needs attention) and 'detail' (the text table).
let view = 'grid';
export async function renderProgress(el, ctx, lessonId = null) {
  el.innerHTML = '<p class="muted">Loading progress…</p>';
  if (lessonId) return renderLesson(el, ctx, lessonId);
  const { cid, cls, members } = ctx;
  const [progress, responses, notes, attendance] = await Promise.all([
    backend.get(`progress/${cid}`).catch(() => null), backend.get(`responses/${cid}`).catch(() => null),
    backend.get(`notes/${cid}`).catch(() => null), backend.get(`attendance/${cid}`).catch(() => null)]);
  const ready = LESSONS.filter(l => l.ready);
  const lessons = await Promise.all(ready.map(l => loadLesson(l.id)));
  const keysByLesson = Object.fromEntries(await Promise.all(ready.map(async l => [l.id, (await backend.get('lessonKeys/' + l.id).catch(() => null)) || {}])));
  const sessions = Object.values(attendance || {}).filter(a => a && a.lessonId);
  const rows = sorted(members);
  const stats = (u, l, lesson) => {
    const p = ((progress || {})[u] || {})[l.id];
    return p || (((responses || {})[l.id] || {})[u]) ? lessonStats(lesson, p, ((responses || {})[l.id] || {})[u], keysByLesson[l.id], (((notes || {})[u] || {})[l.id])) : null;
  };
  const att = u => {
    const ms = sessions.map(a => ((a.marks || {})[u] || {}).s);
    return { present: ms.filter(x => x === 'present').length, late: ms.filter(x => x === 'late').length, absent: ms.filter(x => x === 'absent').length, of: sessions.length };
  };
  const cell = st => !st ? { txt: '<span class="muted">Not started</span>', cls: '' } : {
    cls: st.done ? 'done' : 'part',
    txt: `<b>${st.done ? '✔ Completed' : `${st.seen}/${st.total} screens`}</b><br><span class="small">${st.answered}/${st.acts.length} activities`
      + `${st.pct != null ? ` · ${st.correct}/${st.marked} right (${st.pct}%)` : ''}${st.filled != null ? ` · notes ${st.filled}/${st.blanks}` : ''}`
      + `<br><span class="muted">${st.mode}${st.at ? ' · ' + when(st.at) : ''}</span></span>`,
  };
  const viewBar = `<div class="row" style="align-items:center"><h2 class="col" style="margin:0">Progress</h2>
    <div class="seg">${[['grid', 'Grid'], ['detail', 'Detail']].map(([k, t]) => `<button class="small ${view === k ? '' : 'ghost'}" data-view="${k}">${t}</button>`).join('')}</div>
    <button class="small ghost" id="pcsv">⬇ Progress CSV (full detail)</button></div>`;
  const wireBar = () => {
    el.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; renderProgress(el, ctx); });
    el.querySelectorAll('[data-lesson]').forEach(a => a.onclick = e => { e.preventDefault(); renderProgress(el, ctx, a.dataset.lesson); });
    el.querySelector('#pcsv').onclick = csv;
  };
  if (view === 'grid') {
    const states = cls.lessons || {};
    const all = rows.map(([u]) => ready.map((l, k) => stats(u, l, lessons[k])));
    // Lessons the class has had: any not locked, or any a student has started.
    const taught = ready.map((l, k) => (states[l.id] && states[l.id] !== 'locked') || all.some(r => r[k]));
    const cols = ready.map((l, k) => {
      const sts = all.map(r => r[k]), done = sts.filter(x => x && x.done).length, m = sts.filter(x => x && x.marked);
      return { done, started: sts.filter(Boolean).length, pct: m.length ? Math.round(100 * m.reduce((a, x) => a + x.correct, 0) / m.reduce((a, x) => a + x.marked, 0)) : null };
    });
    const sq = (st, k) => {
      const l = ready[k];
      if (!st) return `<td class="g ${taught[k] ? 'none' : 'off'}" title="${esc(l.n + '. ' + l.title)}: not started"></td>`;
      const tip = `${l.n}. ${l.title}: ${st.done ? 'completed' : `${st.seen}/${st.total} screens`}, ${st.answered}/${st.acts.length} activities${st.pct != null ? `, ${st.pct}% right` : ''}${st.at ? ', ' + when(st.at) : ''}`;
      const shade = st.pct == null ? '' : st.pct >= 80 ? 'hi' : st.pct >= 50 ? 'mid' : 'lo';
      return `<td class="g ${st.done ? 'done' : 'part'} ${shade}" title="${esc(tip)}"><a href="#" data-lesson="${l.id}">${st.done ? (st.pct != null ? st.pct + '%' : '✔') : Math.round(100 * st.seen / st.total) + '%'}</a></td>`;
    };
    // Who needs attention: missed lessons most of the class has finished, low marks, or nothing started at all.
    const flags = rows.map(([u, m], i) => {
      const r = all[i], why = [];
      const missed = ready.filter((l, k) => taught[k] && !(r[k] && r[k].done) && cols[k].done >= Math.max(2, rows.length / 2)).map(l => l.n);
      if (missed.length && r.some(Boolean)) why.push(`hasn't finished lesson${missed.length > 1 ? 's' : ''} ${missed.join(', ')}`);
      const mk = r.filter(x => x && x.marked), tot = mk.reduce((a, x) => a + x.marked, 0), ok = mk.reduce((a, x) => a + x.correct, 0);
      if (tot >= 4 && ok / tot < 0.5) why.push(`${Math.round(100 * ok / tot)}% right on marked activities`);
      if (!r.some(Boolean) && taught.some(Boolean)) why.push('hasn\'t started any lesson');
      const a = att(u); if (a.of >= 2 && a.absent / a.of >= 0.3) why.push(`absent ${a.absent} of ${a.of} led lessons`);
      return why.length ? { m, why } : null;
    }).filter(Boolean);
    el.innerHTML = `${viewBar}
      <p class="muted small">Each square is one lesson. Green = completed, amber = started, grey outline = not started (faded columns haven't been taught yet). The number is % right on marked activities (or % of screens seen if not finished); a red or orange edge means under 50% or 80% right. Hover for detail, click to see the lesson's answers.</p>
      ${rows.length ? `<div class="table-wrap"><table class="grid-ov"><tr><th class="nm">Student</th>${ready.map((l, k) => `<th class="${taught[k] ? '' : 'off'}" title="${esc(l.title)}"><a href="#" data-lesson="${l.id}">${l.n}</a></th>`).join('')}<th>Done</th><th>Right</th><th>Here</th></tr>
        ${rows.map(([u, m], i) => {
          const r = all[i], mk = r.filter(x => x && x.marked), tot = mk.reduce((a, x) => a + x.marked, 0), a = att(u);
          return `<tr><td class="nm"><b>${esc(m.alias)}</b></td>${r.map(sq).join('')}
            <td class="sum">${r.filter(x => x && x.done).length}/${taught.filter(Boolean).length}</td>
            <td class="sum">${tot ? Math.round(100 * mk.reduce((x, y) => x + y.correct, 0) / tot) + '%' : '–'}</td>
            <td class="sum">${a.of ? `${a.present + a.late}/${a.of}` : '–'}</td></tr>`;
        }).join('')}
        <tr class="tot"><td class="nm">Class</td>${cols.map((c, k) => `<td class="sum ${taught[k] ? '' : 'off'}" title="${c.done} completed, ${c.started - c.done} started${c.pct != null ? `, ${c.pct}% right` : ''}">${c.started ? `${c.done}/${rows.length}${c.pct != null ? `<br><span class="small">${c.pct}%</span>` : ''}` : ''}</td>`).join('')}<td></td><td></td><td></td></tr></table></div>
        <h3 style="margin-top:18px">Needs attention ${flags.length ? `(${flags.length})` : ''}</h3>
        ${flags.length ? `<ul class="flags">${flags.map(f => `<li><b>${esc(f.m.alias)}</b> – ${esc(f.why.join('; '))}</li>`).join('')}</ul>` : '<p class="muted">Nobody stands out right now.</p>'}`
      : '<p class="muted">No students yet.</p>'}`;
    return wireBar();
  }
  el.innerHTML = `${viewBar}
    <p class="muted small">For each lesson: screens seen (or ✔ completed), activities answered, marked activities right, notes blanks filled, and how and when they last worked on it. Click a lesson for every answer.</p>
    ${rows.length ? `<div class="table-wrap"><table class="prog small-table"><tr><th>Student</th><th>Attendance</th>${ready.map(l => `<th><a href="#" data-lesson="${l.id}">${l.n}. ${esc(l.title)}</a></th>`).join('')}</tr>
      ${rows.map(([u, m]) => { const a = att(u); return `<tr><td><b>${esc(m.alias)}</b></td>
        <td>${a.of ? `${a.present + a.late}/${a.of}${a.late ? `<br><span class="muted small">${a.late} late</span>` : ''}` : '<span class="muted">–</span>'}</td>
        ${ready.map((l, k) => { const c = cell(stats(u, l, lessons[k])); return `<td class="pc ${c.cls}">${c.txt}</td>`; }).join('')}</tr>`; }).join('')}</table></div>`
      : '<p class="muted">No students yet.</p>'}
    <p class="muted small">Lessons not yet on the platform don't appear here.</p>`;
  wireBar();
  function csv() {
    const head = ['Alias', 'Lessons led', 'Present', 'Late', 'Absent', 'Attendance %'];
    ready.forEach((l, k) => {
      const t = `${l.n}`;
      head.push(`${t} Screens seen`, `${t} Screens total`, `${t} Completed`, `${t} Mode`, `${t} Last active`, `${t} Activities answered`, `${t} Activities total`,
        `${t} Marked correct`, `${t} Marked total`, `${t} % correct`, `${t} Notes blanks filled`, `${t} Notes blanks total`,
        ...lessons[k].screens.filter(takesResponse).map(s => `${t}.${lessons[k].screens.indexOf(s) + 1} ${s.title}`));
    });
    download(`${fileBase(cls)} - progress.csv`, toCSV([head, ...rows.map(([u, m]) => {
      const a = att(u);
      const row = [m.alias, a.of, a.present, a.late, a.absent, a.of ? Math.round(100 * (a.present + a.late) / a.of) : ''];
      ready.forEach((l, k) => {
        const st = stats(u, l, lessons[k]), nActs = lessons[k].screens.filter(takesResponse).length;
        if (!st) { row.push(0, lessons[k].screens.length, 'No', '', '', 0, nActs, '', '', '', '', blankCount(lessons[k]), ...Array(nActs).fill('')); return; }
        row.push(st.seen, st.total, st.done ? 'Yes' : 'No', st.mode, st.at ? new Date(st.at).toLocaleString('en-AU') : '', st.answered, st.acts.length,
          st.marked ? st.correct : '', st.marked || '', st.pct ?? '', st.filled ?? '', st.blanks, ...st.results.map(r => r.t));
      });
      return row;
    })]));
  }
}

// One student's result on one activity: h = table cell HTML, t = text for CSVs, done = locked in / answered, correct = true/false/null.
function activityResult(s, x, key) {
  const r = x && parse(x);
  if (!r) return { h: '<span class="muted">–</span>', t: '', done: false, correct: null };
  if (!r.locked && s.type !== 'path') return { h: '<span class="muted">…</span>', t: 'Started, not locked in', done: false, correct: null };
  if (s.type === 'tps') return { h: `<span title="${esc(r.v.pair)}">✎</span>`, t: r.v.pair, done: true, correct: null };
  if (s.type === 'exit') return { h: `<span title="${esc((r.v.a || []).join(' | '))}">✎ ${r.v.c || ''}</span>`, t: `Confidence ${r.v.c}: ${(r.v.a || []).join(' | ')}`, done: true, correct: null };
  if (s.type === 'path') { const e = s.nodes[(r.v || []).slice(-1)[0]]?.end; return { h: { good: '✔', ok: '◐', bad: '✖' }[e] || '…', t: e ? `${e} ending` : 'Exploring', done: !!e, correct: null }; }
  const m = mark(s, r.v, key);
  if (!m) return { h: 'Locked', t: 'Locked in (no key)', done: true, correct: null };
  const part = m.parts ? ` ${m.parts.filter(Boolean).length}/${m.parts.length}` : '';
  return { h: m.correct ? '<span class="t-green">✔</span>' : `<span class="t-red">✖${part}</span>`, t: m.correct ? 'Correct' : 'Not quite' + part, done: true, correct: !!m.correct };
}
const blankCount = lesson => lesson.screens.filter(s => s.note && s.body).map(s => (s.body.match(/\[\[/g) || []).length).reduce((a, b) => a + b, 0);
function lessonStats(lesson, p, rs, keys, n) {
  const acts = lesson.screens.filter(takesResponse);
  const results = acts.map(s => activityResult(s, (rs || {})[s.id], (keys || {})[s.id]));
  const markedRs = results.filter(r => r.correct !== null);
  return {
    acts, results, seen: Object.keys((p || {}).seen || {}).length, total: lesson.screens.length, done: !!(p && p.done),
    mode: p ? (p.mode === 'live' ? 'Led' : p.mode === 'self' ? 'Self-paced' : '') : '', at: p && p.at,
    answered: results.filter(r => r.done).length, marked: markedRs.length, correct: markedRs.filter(r => r.correct).length,
    pct: markedRs.length ? Math.round(100 * markedRs.filter(r => r.correct).length / markedRs.length) : null,
    blanks: blankCount(lesson), filled: n && n.at ? Object.values(n.b || {}).filter(v => String(v).trim()).length : null,
  };
}

async function renderLesson(el, ctx, lid) {
  const { cid, cls, members } = ctx;
  const lesson = await loadLesson(lid);
  const info = LESSONS.find(l => l.id === lid);
  const [progress, responses, keys, notes] = await Promise.all([
    backend.get(`progress/${cid}`).catch(() => null), backend.get(`responses/${cid}/${lid}`).catch(() => null),
    backend.get('lessonKeys/' + lid).catch(() => null), backend.get(`notes/${cid}`).catch(() => null)]);
  const acts = lesson.screens.filter(takesResponse);
  const blanks = blankCount(lesson);
  const rows = sorted(members);
  const result = (u, s) => activityResult(s, ((responses || {})[u] || {})[s.id], (keys || {})[s.id]);
  el.innerHTML = `<p><a href="#" class="btn small-btn back-btn" id="backAll">← All lessons</a></p>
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
