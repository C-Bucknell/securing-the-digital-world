import { backend as db, DEMO } from './backend.js';
import { ITEMS, BY_ID, FLAGS, FLAG_NAME, scorePlayer, makeCode, esc, fmtTime, renderItem, toCSV, cleanName } from './content.js';
import { wireLinks, reviewCard, leaderboard } from './view.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
let uid, code = sessionStorage.getItem('pol-teacher-code') || '', game = null, players = {}, unsub = [];
let tab = 'students', viewing = null, projecting = false;

if (DEMO) document.getElementById('demo').classList.remove('hidden');

async function startApp() {
  uid = await db.init();
  // teacher.html?code=XXXX opens a game started from a lesson.
  const fromUrl = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (fromUrl) { code = fromUrl; sessionStorage.setItem('pol-teacher-code', code); }
  if (code) { const g = await db.get(`polGames/${code}`); if (g && g.teacher === uid) return attach(); code = ''; }
  showStart();
}

function showStart(msg = '') {
  app.innerHTML = `<div class="card" style="max-width:600px;margin:30px auto"><h2>Start a Phish or Legit game</h2>
    <p class="muted">Each student gets their own random set of messages from a bank of ${ITEMS.length}
      (${ITEMS.filter(i => i.verdict === 'phish').length} phish, ${ITEMS.filter(i => i.verdict === 'legit').length} legit). Each set is about 60% phish and 40% legit.</p>
    <label>Class / game name</label><input id="title" type="text" maxlength="24" placeholder="e.g. 8A Period 3">
    <label style="display:block;margin-top:14px">Messages per student</label>
    <div class="counts">${[10, 15, 20, 25, 30, 40].map(n => `<button class="toggle wide ${n === 20 ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}
      <input id="custom" type="number" min="5" max="${ITEMS.length}" placeholder="other" style="width:110px"></div>
    <p class="muted" style="font-size:14px">About 1 minute per message. 20 messages fits in 20–25 minutes.</p>
    <label class="check"><input id="board" type="checkbox" checked> Show the class leaderboard to students when they finish</label>
    <button id="create" style="width:100%;margin-top:16px">Create game</button>${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}</div>`;
  let n = 20;
  app.querySelectorAll('.counts .toggle').forEach(b => b.onclick = () => {
    n = +b.dataset.n; $('#custom').value = '';
    app.querySelectorAll('.counts .toggle').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#custom').oninput = e => { app.querySelectorAll('.counts .toggle').forEach(x => x.classList.remove('on')); n = +e.target.value; };
  $('#create').onclick = async () => {
    if (!(n >= 5 && n <= ITEMS.length)) return showStart(`Choose between 5 and ${ITEMS.length} messages.`);
    let c, tries = 0;
    do { c = makeCode(); tries++; } while ((await db.get(`polGames/${c}`)) && tries < 10);
    await db.set(`polGames/${c}`, { teacher: uid, status: 'lobby', count: n, showBoard: $('#board').checked, title: cleanName($('#title').value) || 'Phish or Legit', createdAt: db.now() });
    code = c; sessionStorage.setItem('pol-teacher-code', c); attach();
  };
}

function attach() {
  unsub.forEach(u => u()); unsub = [];
  unsub.push(db.on(`polGames/${code}`, g => {
    game = g;
    if (!g) { sessionStorage.removeItem('pol-teacher-code'); code = ''; return showStart(); }
    render();
  }));
  unsub.push(db.on(`polPlayers/${code}`, p => { players = p || {}; renderBody(); }));
}

function render() {
  const labels = { lobby: 'Waiting room', open: 'Game running', closed: 'Game closed' };
  const b = document.getElementById('status'); b.textContent = labels[game.status]; b.classList.remove('hidden');
  const base = location.href.replace(/teacher\.html.*$/, '');
  app.innerHTML = `
  <div class="row">
    <div class="col card center" style="flex:0 0 340px"><div class="muted">${esc(game.title)} · Game code</div><div class="big-code">${code}</div>
      <div class="muted" style="font-size:14px;word-break:break-all">Students go to<br><b>${esc(base)}</b></div>
      <div class="muted" style="font-size:13px;margin-top:6px">${game.count} messages each</div></div>
    <div class="col card"><h2>Controls</h2>
      <div class="round-btns">
        <button id="start" class="${game.status === 'open' ? 'current' : ''}" ${game.status === 'open' ? 'disabled' : ''}>${game.status === 'closed' ? 'Re-open game' : 'Start game'}</button>
        <button id="close" class="secondary" ${game.status === 'closed' ? 'disabled' : ''}>Close game (stop answers)</button>
        <button id="toggleBoard" class="ghost">${game.showBoard ? 'Hide' : 'Show'} leaderboard to students</button>
        <button id="project" class="ghost">Project leaderboard</button>
      </div>
      <div class="round-btns" style="margin-top:12px">
        <button id="csv1" class="ghost">⬇ Results CSV (one row per student)</button>
        <button id="csv2" class="ghost">⬇ Answers CSV (one row per answer)</button>
        <button id="new" class="ghost">New game</button>
        <button id="del" class="warn">End &amp; delete data</button>
      </div>
      <div id="summary" class="stats" style="margin-top:14px"></div></div>
  </div>
  <div class="tabs">${[['students', 'Students'], ['items', 'Messages'], ['flags', 'Red flags']].map(([k, t]) => `<button class="tab ${tab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>
  <div id="body" class="card"></div>
  <div id="projector" class="fullscreen card hidden"></div>`;
  $('#start').onclick = () => db.update(`polGames/${code}`, { status: 'open' });
  $('#close').onclick = () => db.update(`polGames/${code}`, { status: 'closed' });
  $('#toggleBoard').onclick = () => db.update(`polGames/${code}`, { showBoard: !game.showBoard });
  $('#project').onclick = () => { projecting = true; renderProjector(); };
  $('#csv1').onclick = exportSummary;
  $('#csv2').onclick = exportAnswers;
  $('#new').onclick = () => { if (confirm('Start a new game? This game and its data stay available until you delete them (re-open with the same tab).')) { sessionStorage.removeItem('pol-teacher-code'); unsub.forEach(u => u()); unsub = []; code = ''; game = null; showStart(); } };
  $('#del').onclick = async () => {
    if (!confirm('Delete this game and ALL student answers? Download the CSVs first if you need them for records.')) return;
    await db.remove(`polPlayers/${code}`); await db.remove(`polGames/${code}`);
  };
  app.querySelectorAll('.tab').forEach(t => t.onclick = () => { tab = t.dataset.t; viewing = null; app.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); renderBody(); });
  renderBody();
}

function rows() {
  return Object.entries(players).map(([id, p]) => ({ id, p, s: scorePlayer(p) })).sort((a, b) => a.p.name.localeCompare(b.p.name));
}

function renderBody() {
  if (!game || !$('#body')) return;
  const R = rows();
  const fin = R.filter(r => r.p.finishedAt).length;
  const avg = R.length ? Math.round(R.reduce((t, r) => t + (r.s.max ? r.s.pts / r.s.max : 0), 0) / R.length * 100) : 0;
  const answers = R.flatMap(r => r.s.per.filter(x => x.answered));
  const ph = answers.filter(x => x.item.verdict === 'phish'), lg = answers.filter(x => x.item.verdict === 'legit');
  $('#summary').innerHTML = `<div><b>${R.length}</b><br>joined</div><div><b>${fin}</b><br>finished</div><div><b>${avg}%</b><br>average score</div>
    <div><b>${pc(ph.filter(x => x.correct).length, ph.length)}</b><br>phish caught</div><div><b>${pc(lg.filter(x => x.correct).length, lg.length)}</b><br>legit trusted</div>`;
  if (projecting) renderProjector();
  if (viewing) return; // keep the open drill-down steady while students keep answering
  const body = $('#body');
  if (tab === 'students') {
    if (!R.length) { body.innerHTML = `<p class="muted center">No students yet. They join with code <b>${code}</b>.</p>`; return; }
    body.innerHTML = `<table class="prog"><tr><th>Name</th><th>Progress</th><th>Score</th><th>Right calls</th><th>Phish caught</th><th>Legit trusted</th><th>Reason bonuses</th><th>Time</th><th></th></tr>
    ${R.map(({ id, p, s }) => {
      const phI = s.per.filter(x => x.answered && x.item.verdict === 'phish'), lgI = s.per.filter(x => x.answered && x.item.verdict === 'legit');
      const time = p.finishedAt && p.startedAt ? p.finishedAt - p.startedAt : (p.startedAt && game.status === 'open' ? db.now() - p.startedAt : 0);
      return `<tr><td><b>${esc(p.name)}</b></td>
        <td><span class="pill ${p.finishedAt ? 'ok' : s.answered ? 'go' : ''}">${s.answered}/${s.total}${p.finishedAt ? ' ✔' : ''}</span></td>
        <td><b>${s.pts}</b>/${s.max} <span class="muted">(${pc(s.pts, s.max)})</span></td>
        <td>${s.correct}/${s.answered}</td><td>${phI.filter(x => x.correct).length}/${phI.length}</td><td>${lgI.filter(x => x.correct).length}/${lgI.length}</td>
        <td>${s.reasons}/${phI.length}</td><td>${fmtTime(time)}</td>
        <td><button class="small" data-view="${id}">View</button> <button class="small ghost" data-kick="${id}" title="Remove student">✕</button></td></tr>`;
    }).join('')}</table>`;
    body.querySelectorAll('[data-view]').forEach(b => b.onclick = () => showStudent(b.dataset.view));
    body.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => { if (confirm(`Remove ${players[b.dataset.kick].name} and their answers?`)) db.remove(`polPlayers/${code}/${b.dataset.kick}`); });
  } else if (tab === 'items') {
    const stats = itemStats(R);
    if (!stats.length) { body.innerHTML = '<p class="muted center">No answers yet.</p>'; return; }
    body.innerHTML = `<p class="muted">Sorted by most missed. Click a message to see it, plus what students wrote.</p>
      ${stats.map(st => `<details class="rev ${st.right / st.n >= 0.7 ? 'right' : 'wrong'}" data-id="${st.item.id}"><summary>
        <span class="rnum">#${st.item.id}</span><span class="rtitle">${esc(st.item.subject || st.item.body.slice(0, 60))}</span>
        <span class="pill ${st.item.verdict === 'phish' ? 'bad' : 'ok'}">${st.item.verdict.toUpperCase()}</span>
        <span class="rpts">${st.right}/${st.n} right (${pc(st.right, st.n)})</span></summary><div class="ibody"></div></details>`).join('')}`;
    body.querySelectorAll('details').forEach(d => d.ontoggle = () => {
      if (!d.open) return;
      const st = stats.find(x => x.item.id === +d.dataset.id);
      const notes = st.answers.filter(a => a.ans.note).map(a => `<li><b>${esc(a.name)}</b> (${a.ans.v}): “${esc(a.ans.note)}”</li>`).join('');
      const wrongWho = st.answers.filter(a => !a.correct).map(a => esc(a.name)).join(', ');
      d.querySelector('.ibody').innerHTML = `<div class="row" style="margin-top:10px"><div class="col">${renderItem(st.item)}</div><div class="col">
        <div class="explain"><b>Why:</b> ${esc(st.item.why)}</div>
        ${st.item.verdict === 'phish' ? `<div class="rflags">${st.item.flags.map(f => `<span class="fl hit">${esc(FLAG_NAME[f])}: ${st.flagHits[f] || 0}/${st.right} spotted</span>`).join('')}</div>` : ''}
        ${wrongWho ? `<p><b>Got it wrong:</b> ${wrongWho}</p>` : ''}${notes ? `<p><b>Student notes</b></p><ul>${notes}</ul>` : ''}</div></div>`;
      wireLinks(d);
    });
  } else {
    const fs = flagStats(R);
    const fa = R.flatMap(r => r.s.per.filter(x => x.answered && x.item.verdict === 'legit' && !x.correct)).length;
    const mp = R.flatMap(r => r.s.per.filter(x => x.answered && x.item.verdict === 'phish' && !x.correct)).length;
    body.innerHTML = `<p class="muted">How often students spotted each red flag when they correctly called a message Phish. Low bars = teach this again.</p>
      <table class="prog"><tr><th>Red flag</th><th style="width:45%">Spotted</th><th>Ticked when not there</th></tr>
      ${FLAGS.map(f => { const x = fs[f.k]; const p = x.present ? Math.round(x.spotted / x.present * 100) : 0;
        return `<tr><td><b>${esc(f.t)}</b><br><small class="muted">${esc(f.d)}</small></td>
          <td><div class="meter"><div style="width:${p}%;background:${p >= 70 ? 'var(--green)' : p >= 40 ? 'var(--amber)' : 'var(--red)'}"></div></div> ${x.present ? `${x.spotted}/${x.present} (${p}%)` : '<span class="muted">not seen yet</span>'}</td>
          <td>${x.extra}</td></tr>`; }).join('')}</table>
      <div class="stats" style="margin-top:14px"><div><b>${mp}</b><br>phish called Legit (missed scams)</div><div><b>${fa}</b><br>legit called Phish (false alarms)</div></div>`;
  }
}

function pc(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }

function itemStats(R) {
  const m = {};
  R.forEach(({ p, s }) => s.per.forEach(x => {
    if (!x.answered) return;
    const st = m[x.item.id] ||= { item: x.item, n: 0, right: 0, flagHits: {}, answers: [] };
    st.n++; if (x.correct) st.right++;
    x.hit.forEach(f => st.flagHits[f] = (st.flagHits[f] || 0) + 1);
    st.answers.push({ name: p.name, ans: x.ans, correct: x.correct });
  }));
  return Object.values(m).sort((a, b) => a.right / a.n - b.right / b.n || b.n - a.n);
}

function flagStats(R) {
  const m = Object.fromEntries(FLAGS.map(f => [f.k, { present: 0, spotted: 0, extra: 0 }]));
  R.forEach(({ s }) => s.per.forEach(x => {
    if (!x.answered || x.ans.v !== 'phish') return;
    if (x.item.verdict === 'phish') x.item.flags.forEach(f => { m[f].present++; if (x.hit.includes(f)) m[f].spotted++; });
    x.wrong.forEach(f => m[f].extra++);
  }));
  return m;
}

function showStudent(id) {
  viewing = id;
  const p = players[id]; if (!p) { viewing = null; return renderBody(); }
  const s = scorePlayer(p);
  $('#body').innerHTML = `<button class="small ghost" id="back">← Back to class</button>
    <h2 style="margin-top:10px">${esc(p.name)} · ${s.pts}/${s.max} (${pc(s.pts, s.max)}) · ${s.answered}/${s.total} answered</h2>
    <div class="filters"><button class="small ghost on" data-f="all">All</button><button class="small ghost" data-f="wrong">Wrong only</button></div>
    ${s.per.map((x, i) => reviewCard(x, i)).join('')}`;
  wireLinks($('#body'));
  $('#back').onclick = () => { viewing = null; renderBody(); };
  app.querySelectorAll('#body .filters button').forEach(b => b.onclick = () => {
    app.querySelectorAll('#body .filters button').forEach(x => x.classList.toggle('on', x === b));
    app.querySelectorAll('#body .rev').forEach(r => r.classList.toggle('hidden', b.dataset.f === 'wrong' && r.classList.contains('right')));
  });
}

function renderProjector() {
  const el = $('#projector'); if (!el) return;
  el.classList.remove('hidden');
  const L = leaderboard(players).slice(0, 15);
  el.innerHTML = `<div style="max-width:900px;margin:0 auto"><div class="row" style="align-items:center"><h2 style="font-size:34px;flex:1">🎣 Phish or Legit · ${esc(game.title)}</h2>
    <button id="unproject" class="ghost">Close</button></div>
    <table class="board big"><tr><th>#</th><th>Name</th><th>Score</th><th>Time</th></tr>
    ${L.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}${r.done ? '' : ` <span class="muted">(${r.answered}/${r.total})</span>`}</td><td>${r.pts}/${r.max}</td><td>${fmtTime(r.time)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted center">No answers yet</td></tr>'}</table></div>`;
  el.querySelector('#unproject').onclick = () => { projecting = false; el.classList.add('hidden'); };
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const stamp = () => new Date().toISOString().slice(0, 10);

function exportSummary() {
  const out = [['Name', 'Answered', 'Messages', 'Score', 'Max', 'Score %', 'Right calls', 'Phish caught', 'Phish seen', 'Legit trusted', 'Legit seen', 'Reason bonuses', 'Time (m:ss)', 'Finished',
    ...FLAGS.map(f => `Spotted: ${f.t}`)]];
  rows().forEach(({ p, s }) => {
    const phI = s.per.filter(x => x.answered && x.item.verdict === 'phish'), lgI = s.per.filter(x => x.answered && x.item.verdict === 'legit');
    const fl = FLAGS.map(f => { const pres = phI.filter(x => x.correct && x.item.flags.includes(f.k)); return pres.length ? `${pres.filter(x => x.hit.includes(f.k)).length}/${pres.length}` : ''; });
    out.push([p.name, s.answered, s.total, s.pts, s.max, s.max ? Math.round(s.pts / s.max * 100) : 0, s.correct, phI.filter(x => x.correct).length, phI.length,
      lgI.filter(x => x.correct).length, lgI.length, s.reasons, p.finishedAt && p.startedAt ? fmtTime(p.finishedAt - p.startedAt) : '', p.finishedAt ? 'Yes' : 'No', ...fl]);
  });
  download(`Phish or Legit - ${game.title} - ${code} - results ${stamp()}.csv`, toCSV(out));
}

function exportAnswers() {
  const out = [['Name', 'Order', 'Message #', 'Type', 'Message', 'Correct answer', 'Student answer', 'Right?', 'Red flags in message', 'Flags ticked', 'Reason bonus', 'Points', 'Student note']];
  rows().forEach(({ p, s }) => s.per.forEach((x, i) => {
    out.push([p.name, i + 1, x.item.id, x.item.type, x.item.subject || x.item.body.slice(0, 80), x.item.verdict, x.ans ? x.ans.v : '(not answered)', x.correct ? 'Yes' : 'No',
      x.item.flags.map(f => FLAG_NAME[f]).join('; '), (x.ans && x.ans.flags || []).map(f => FLAG_NAME[f]).join('; '), x.reason ? 'Yes' : '', x.pts, x.ans && x.ans.note || '']);
  }));
  download(`Phish or Legit - ${game.title} - ${code} - answers ${stamp()}.csv`, toCSV(out));
}

startApp();
