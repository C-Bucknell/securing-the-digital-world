// Teacher dashboard for the race games. Opened from a lesson's game screen (teacher.html?code=XXXX), or start a game here.
import { backend as db, DEMO } from './backend.js';
import { PACKS, esc, scores, leaderboard, fmtTime } from './engine.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
const q = new URLSearchParams(location.search);
let uid, code = '', game = null, players = {}, unsub = [], keys = null, showKeys = false, projecting = false, sig = '';

if (DEMO) document.getElementById('demo').classList.remove('hidden');
const pack = () => PACKS[game && game.kind];

async function start() {
  uid = await db.init();
  code = (q.get('code') || sessionStorage.getItem('race-teacher-code') || '').toUpperCase();
  if (code) { const g = await db.get(`raceGames/${code}`).catch(() => null); if (g && g.teacher === uid) return attach(); code = ''; }
  showStart();
}

function showStart(err = '') {
  app.innerHTML = `<div class="card narrow"><h2>Start a race game</h2><p class="muted">Usually you start these from the game screen in a lesson. You can also start one here.</p>
    ${Object.entries(PACKS).map(([k, p]) => `<button class="pick" data-k="${k}">${p.icon} <b>${esc(p.name)}</b> <span class="muted small">(lesson ${p.lesson.slice(1)} · ${p.puzzles.length} puzzles)</span></button>`).join('')}
    ${err ? `<div class="feedback bad">${esc(err)}</div>` : ''}</div>`;
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    const L4 = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c, n = 0;
    do { c = Array.from({ length: 4 }, () => L4[Math.floor(Math.random() * L4.length)]).join(''); n++; } while ((await db.get(`raceGames/${c}`).catch(() => null)) && n < 10);
    try { await db.set(`raceGames/${c}`, { teacher: uid, kind: b.dataset.k, status: 'lobby', showBoard: true, createdAt: db.now() }); }
    catch (e) { return showStart('Only teacher accounts can start a game.'); }
    code = c; attach();
  });
}

function attach() {
  sessionStorage.setItem('race-teacher-code', code);
  unsub.forEach(u => u()); unsub = [];
  unsub.push(db.on(`raceGames/${code}`, g => { game = g; draw(); }));
  unsub.push(db.on(`racePlayers/${code}`, p => { players = p || {}; draw(); }));
}

// The answers live in lessonKeys (teacher-only), never in the page.
async function loadKeys() {
  const P = pack(); if (!P) return;
  keys = (await db.get(`lessonKeys/${P.lesson}/${game.kind}`).catch(() => null)) || {};
}

const joinUrl = () => location.href.split('?')[0].replace(/teacher\.html$/, 'index.html') + '?code=' + code + (DEMO ? '&demo' : '');

function draw() {
  if (!game) return;
  const P = pack(); if (!P) return;
  document.title = P.name + ' – Teacher'; document.getElementById('title').textContent = `${P.icon} ${P.name}`;
  const st = document.getElementById('status'); st.textContent = { lobby: 'Waiting to start', live: 'Live', closed: 'Finished' }[game.status]; st.classList.remove('hidden');
  const s = JSON.stringify([game, players, showKeys, keys, projecting]); if (s === sig) return; sig = s;
  const rows = scores(game.kind, game, players), rel = game.released || {};
  const next = P.puzzles.find(z => !rel[z.id]);
  if (projecting) {
    app.innerHTML = `<div class="project"><h1>${P.icon} ${esc(P.name)} – leaderboard</h1>${leaderboard(rows, { top: 10, big: true })}<button class="ghost" id="unproj">Back to the dashboard</button></div>`;
    $('#unproj').onclick = () => { projecting = false; sig = ''; draw(); };
    return;
  }
  const n = rows.length;
  app.innerHTML = `<div class="dash">
    <div class="card codebox"><div>Game code</div><div class="big-code">${esc(code)}</div><div class="small muted">Students open the game from the lesson screen, or go to<br><span class="mono small">${esc(joinUrl())}</span></div></div>
    <div class="card controls"><h3>${n} player${n === 1 ? '' : 's'}</h3>
      ${game.status === 'lobby' ? `<p>${esc(P.intro)}</p><button id="go">Start the game${P.mode === 'rounds' ? ' (releases intercept 1)' : ''}</button>` : ''}
      ${game.status === 'live' && P.mode === 'rounds' ? (next ? `<button id="rel">Release ${esc(next.title.split(':')[0])}</button>` : '<p class="muted">All intercepts released.</p>') : ''}
      ${game.status === 'live' ? `<button class="warn" id="end">End the game</button>` : ''}
      ${game.status === 'closed' ? '<p>The game has finished. Students can see their final score.</p>' : ''}
      <div class="row"><label class="check"><input type="checkbox" id="board" ${game.showBoard ? 'checked' : ''}> Show the leaderboard to students</label>
      <button class="secondary small" id="proj">Project leaderboard</button> <button class="ghost small" id="keys">${showKeys ? 'Hide answers' : 'Show answers'}</button></div>
      ${showKeys ? `<ol class="keys">${P.puzzles.map(z => `<li><b>${esc(z.title)}:</b> ${esc((keys || {})[z.id] || '(not found in lessonKeys)')}</li>`).join('')}</ol>` : ''}</div>
    <div class="card wide"><h3>Progress</h3><table class="prog"><tr><th>#</th><th>Alias</th>${P.puzzles.map(z => `<th class="${rel[z.id] ? '' : 'dim'}">${esc(z.title.split(':')[0].replace('Intercept', 'Int.'))}</th>`).join('')}<th>Score</th><th></th></tr>
      ${rows.map(r => `<tr><td>${r.rank}</td><td>${esc(r.name)}</td>${P.puzzles.map(z => `<td>${r.solved[z.id] ? `<span class="pill ok" title="${r.tries[z.id] || 0} wrong tries">✔ ${fmtTime(r.solved[z.id] - (rel[z.id] || r.solved[z.id]))}</span>` : r.tries[z.id] ? `<span class="pill bad">${r.tries[z.id]} ✗</span>` : ''}</td>`).join('')}
        <td><b>${r.score}</b></td><td><button class="ghost small" data-rm="${r.uid}" title="Remove from the game">✕</button></td></tr>`).join('')}
      <tr class="tot"><td></td><td>Cracked</td>${P.puzzles.map(z => `<td>${rows.filter(r => r.solved[z.id]).length}/${n}</td>`).join('')}<td></td><td></td></tr></table>
      <p class="small muted">Times are from when each puzzle opened. ✗ = wrong tries. Scoring: 100 a puzzle, ${P.mode === 'all' ? 'plus 50 / 30 / 20 for the first three to crack each one' : 'plus a speed bonus of up to 100 that runs down over 10 minutes'}.</p></div>
  </div>`;
  const now = () => db.now();
  const b = id => $(id);
  if (b('#go')) b('#go').onclick = () => db.update(`raceGames/${code}`, { status: 'live', startedAt: now(), released: P.mode === 'all' ? Object.fromEntries(P.puzzles.map(z => [z.id, now()])) : { [P.puzzles[0].id]: now() } });
  if (b('#rel')) b('#rel').onclick = () => db.update(`raceGames/${code}`, { [`released/${next.id}`]: now() });
  if (b('#end')) b('#end').onclick = () => { if (confirm('End the game for everyone?')) db.update(`raceGames/${code}`, { status: 'closed', endedAt: now() }); };
  b('#board').onchange = e => db.update(`raceGames/${code}`, { showBoard: e.target.checked });
  b('#proj').onclick = () => { projecting = true; sig = ''; draw(); };
  b('#keys').onclick = async () => { showKeys = !showKeys; if (showKeys && !keys) await loadKeys(); sig = ''; draw(); };
  app.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { if (confirm('Remove this player? Their score is deleted.')) db.remove(`racePlayers/${code}/${x.dataset.rm}`); });
}

start();
