import { backend as db, DEMO, SOLO } from './backend.js';
import { FLAGS, BY_ID, pickItems, scorePlayer, cleanName, cleanNote, esc, fmtTime, renderItem } from './content.js';
import { wireLinks, reviewCard, leaderboard } from './view.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
const who = document.getElementById('who');
const badge = document.getElementById('prog');
let uid, code = '', game = null, me = null, players = {}, unsub = [];
let starting = false, finishing = false;
let choice = null, ticked = new Set(), screen = '';

if (DEMO && !SOLO) document.getElementById('demo').classList.remove('hidden');

async function startApp() {
  uid = await db.init();
  if (SOLO) {
    // Solo (self-paced): a private game on this device only. Nothing is saved and there's no leaderboard.
    await db.set('polGames/SOLO', { teacher: 'solo', status: 'open', count: 15, showBoard: false, createdAt: db.now() });
    await db.set(`polPlayers/SOLO/${uid}`, { name: 'You', joinedAt: db.now(), items: pickItems(15, 'solo' + Date.now()), answers: {}, startedAt: 0, finishedAt: 0 });
    code = 'SOLO'; return attach();
  }
  const saved = sessionStorage.getItem('pol-code') || localStorage.getItem('pol-code');
  const urlCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (saved && (!urlCode || urlCode === saved)) {
    const p = await db.get(`polPlayers/${saved}/${uid}`);
    const g = await db.get(`polGames/${saved}`);
    if (p && g) { code = saved; return attach(); }
  }
  showJoin();
}

async function showJoin(msg = '') {
  screen = 'join';
  const pre = (new URLSearchParams(location.search).get('code') || '').toUpperCase().slice(0, 4);
  // Fill in the student's class alias when the game was started from a lesson.
  let alias = '';
  if (pre.length === 4) {
    const g = await db.get(`polGames/${pre}`).catch(() => null);
    if (g && g.classId) alias = ((await db.get(`members/${g.classId}/${uid}`).catch(() => null)) || {}).alias || '';
  }
  app.innerHTML = `<div class="card" style="max-width:520px;margin:30px auto">
    <h2>Join Phish or Legit</h2>
    <p class="muted">Your teacher will give you a 4-letter game code.</p>
    <label>Game code</label><input id="code" class="code" type="text" maxlength="4" autocomplete="off" value="${esc(pre)}">
    <label style="display:block;margin-top:14px">Your alias</label>
    <input id="name" type="text" maxlength="24" autocomplete="off" value="${esc(alias)}" placeholder="e.g. Agent Falcon">
    <button id="go" style="width:100%;margin-top:16px">Join game</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
    <p class="muted" style="font-size:14px;margin-top:14px">Every message in this game is made up. Never type a real password or personal details.</p></div>`;
  $('#code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  const go = async () => {
    const c = $('#code').value.trim().toUpperCase(), name = cleanName($('#name').value);
    if (c.length !== 4) return showJoin('Type the 4-letter code.');
    if (name.length < 2) return showJoin('Type your alias.');
    $('#go').disabled = true;
    const g = await db.get(`polGames/${c}`);
    if (!g) return showJoin('No game with that code. Check with your teacher.');
    if (g.status === 'closed') return showJoin('That game has finished.');
    const existing = await db.get(`polPlayers/${c}/${uid}`);
    if (!existing) {
      await db.set(`polPlayers/${c}/${uid}`, { name, joinedAt: db.now(), items: pickItems(g.count || 20, uid + c), answers: {}, startedAt: 0, finishedAt: 0 });
    }
    code = c; sessionStorage.setItem('pol-code', c); localStorage.setItem('pol-code', c);
    attach();
  };
  $('#go').onclick = go;
  $('#name').onkeydown = e => { if (e.key === 'Enter') go(); };
}

function attach() {
  unsub.forEach(u => u()); unsub = [];
  let gotG = false, gotP = false;
  unsub.push(db.on(`polGames/${code}`, g => { game = g; gotG = true; if (gotP) route(); }));
  unsub.push(db.on(`polPlayers/${code}/${uid}`, p => { me = p; gotP = true; if (gotG) route(); }));
  unsub.push(db.on(`polPlayers/${code}`, p => { players = p || {}; if (screen === 'results') renderBoard(); }));
}

function leave(msg) {
  starting = finishing = false;
  unsub.forEach(u => u()); unsub = []; code = ''; me = null; game = null;
  sessionStorage.removeItem('pol-code'); localStorage.removeItem('pol-code');
  who.textContent = ''; badge.classList.add('hidden');
  showJoin(msg);
}

function nextIndex() {
  const a = me.answers || {};
  for (let i = 0; i < me.items.length; i++) if (!a[i]) return i;
  return -1;
}

function route() {
  if (!game) return leave('That game has been closed by your teacher.');
  if (!me) return leave('You were removed from the game. Join again.');
  who.textContent = me.name;
  const idx = nextIndex();
  const done = me.finishedAt || idx === -1;
  if (done && !me.finishedAt && !finishing) { finishing = true; db.update(`polPlayers/${code}/${uid}`, { finishedAt: db.now() }); }
  if (done || game.status === 'closed') return showResults();
  if (game.status === 'lobby') return showLobby();
  if (!me.startedAt && !starting) { starting = true; db.update(`polPlayers/${code}/${uid}`, { startedAt: db.now() }); }
  if (screen === 'play' && Number(app.dataset.idx) === idx) return updateBadge(idx);
  showItem(idx);
}

function updateBadge(idx) {
  badge.textContent = `${Math.min(idx + 1, me.items.length)} / ${me.items.length}`; badge.classList.remove('hidden');
}

function showLobby() {
  screen = 'lobby';
  app.innerHTML = `<div class="card center" style="max-width:620px;margin:30px auto">
    <h2>You're in, ${esc(me.name)}!</h2><p>Game <b>${esc(code)}</b> · ${me.items.length} messages to check.</p>
    <p class="muted">Waiting for your teacher to start…</p>
    <div class="howto"><b>How to play</b><ol style="text-align:left">
      <li>Read each message carefully. Hover over (or tap) links to see where they really go.</li>
      <li>Choose <b class="t-red">Phish</b> or <b class="t-green">Legit</b>.</li>
      <li>If it's Phish, tick the red flags that gave it away. You get a bonus point for good reasons.</li>
      <li>You find out your score and the answers at the end.</li></ol></div></div>`;
}

function showItem(idx) {
  screen = 'play'; app.dataset.idx = idx; choice = null; ticked = new Set();
  updateBadge(idx);
  const it = BY_ID[me.items[idx]];
  const pct = Math.round((idx / me.items.length) * 100);
  app.innerHTML = `
  <div class="progress"><div style="width:${pct}%"></div></div>
  <div class="row">
    <div class="col" style="flex:1 1 460px">${renderItem(it)}</div>
    <div class="col card" style="flex:1 1 340px">
      <h2>Phish or Legit?</h2>
      <div class="choice">
        <button id="phish" class="choose phish">🎣 Phish</button>
        <button id="legit" class="choose legit">✅ Legit</button>
      </div>
      <div id="why" class="hidden">
        <h3 style="margin-top:14px">Why is it Phish? Tick the red flags</h3>
        <div class="flags">${FLAGS.map(f => `<label class="flag" data-k="${f.k}"><input type="checkbox" value="${f.k}"><span><b>${esc(f.t)}</b><br><small>${esc(f.d)}</small></span></label>`).join('')}</div>
        <label style="display:block;margin-top:10px">In your own words <span class="muted">(optional)</span></label>
        <textarea id="note" rows="2" maxlength="140" placeholder="e.g. the domain is spelt with a zero"></textarea>
      </div>
      <button id="submit" style="width:100%;margin-top:14px" disabled>Lock in answer</button>
      <div id="hint" class="muted" style="font-size:14px;margin-top:6px"></div>
    </div>
  </div>`;
  wireLinks(app);
  const sync = () => {
    $('#phish').classList.toggle('on', choice === 'phish');
    $('#legit').classList.toggle('on', choice === 'legit');
    $('#why').classList.toggle('hidden', choice !== 'phish');
    const ok = choice === 'legit' || (choice === 'phish' && ticked.size > 0);
    $('#submit').disabled = !ok;
    $('#hint').textContent = choice === 'phish' && !ticked.size ? 'Tick at least one red flag to say why.' : '';
  };
  $('#phish').onclick = () => { choice = 'phish'; sync(); };
  $('#legit').onclick = () => { choice = 'legit'; sync(); };
  app.querySelectorAll('.flag input').forEach(cb => cb.onchange = () => {
    cb.checked ? ticked.add(cb.value) : ticked.delete(cb.value);
    cb.closest('.flag').classList.toggle('on', cb.checked); sync();
  });
  $('#submit').onclick = async () => {
    $('#submit').disabled = true;
    const ans = { v: choice, t: db.now() };
    if (choice === 'phish') { ans.flags = [...ticked]; const n = cleanNote($('#note').value); if (n) ans.note = n; }
    const upd = { [`answers/${idx}`]: ans };
    if (!me.startedAt) upd.startedAt = ans.t;
    if (idx === me.items.length - 1) upd.finishedAt = db.now();
    await db.update(`polPlayers/${code}/${uid}`, upd);
  };
  sync();
}


function showResults() {
  const s = scorePlayer(me);
  badge.textContent = `${s.pts} / ${s.max} pts`; badge.classList.remove('hidden');
  if (screen === 'results' && app.dataset.pts === String(s.pts)) return renderBoard();
  screen = 'results'; app.dataset.pts = String(s.pts);
  const legitSeen = s.total - s.phishSeen;
  const legitRight = s.per.filter(p => p.item.verdict === 'legit' && p.correct).length;
  const phishRight = s.per.filter(p => p.item.verdict === 'phish' && p.correct).length;
  const closedEarly = game.status === 'closed' && s.answered < s.total;
  app.innerHTML = `
  <div class="row">
    <div class="col card center" style="flex:1 1 320px">
      <div class="muted">Your score</div><div class="score">${s.pts}<span> / ${s.max}</span></div>
      ${closedEarly ? `<div class="feedback info">Your teacher ended the game. You answered ${s.answered} of ${s.total}.</div>` : ''}
      <div class="stats">
        <div><b>${s.correct}/${s.total}</b><br>right calls</div>
        <div><b>${phishRight}/${s.phishSeen}</b><br>phish caught</div>
        <div><b>${legitRight}/${legitSeen}</b><br>legit trusted</div>
        <div><b>${s.reasons}</b><br>reason bonuses</div>
      </div>
    </div>
    <div class="col card" id="board" style="flex:1 1 320px"></div>
  </div>
  <div class="card"><h2>Check your answers</h2>
    <div class="filters"><button class="small ghost on" data-f="all">All</button><button class="small ghost" data-f="wrong">Wrong only</button><button class="small ghost" data-f="right">Right only</button></div>
    <div id="review">${s.per.map((p, i) => reviewCard(p, i)).join('')}</div></div>`;
  wireLinks(app);
  app.querySelectorAll('.filters button').forEach(b => b.onclick = () => {
    app.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === b));
    app.querySelectorAll('.rev').forEach(r => {
      const ok = r.classList.contains('right');
      r.classList.toggle('hidden', (b.dataset.f === 'wrong' && ok) || (b.dataset.f === 'right' && !ok));
    });
  });
  renderBoard();
}



function renderBoard() {
  const el = document.getElementById('board'); if (!el) return;
  if (SOLO) { el.innerHTML = `<h2>Solo game</h2><p>This was a practice game on your own device, so there's no class leaderboard and nothing was saved.</p><p><button id="again">Play again with new messages</button></p>`; el.querySelector('#again').onclick = () => location.reload(); return; }
  if (!game.showBoard) { el.innerHTML = `<h2>Class leaderboard</h2><p class="muted">Your teacher will show the leaderboard soon.</p>`; return; }
  const rows = leaderboard(players);
  const myRank = rows.findIndex(r => r.id === uid);
  const top = rows.slice(0, 10);
  el.innerHTML = `<h2>Class leaderboard · ${esc(code)}</h2>
    <table class="board"><tr><th>#</th><th>Name</th><th>Score</th><th>Time</th></tr>
    ${top.map((r, i) => `<tr class="${r.id === uid ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name)}${r.done ? '' : ' <span class="muted">(playing)</span>'}</td><td>${r.pts}/${r.max}</td><td>${fmtTime(r.time)}</td></tr>`).join('')}
    ${myRank >= 10 ? `<tr class="me"><td>${myRank + 1}</td><td>${esc(rows[myRank].name)}</td><td>${rows[myRank].pts}/${rows[myRank].max}</td><td>${fmtTime(rows[myRank].time)}</td></tr>` : ''}
    </table><p class="muted" style="font-size:13px">Ranked by score, then fastest time. This leaderboard is for this game only.</p>`;
}

startApp();
