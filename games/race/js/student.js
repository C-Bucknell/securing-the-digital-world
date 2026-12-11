// Student page for the race games (XOR Vault, Code Breakers). Join with a 4-letter code and your class alias.
// ?solo&kind=xor-vault plays on your own device: everything is open at once, nothing is saved and there's no leaderboard.
import { backend as db, DEMO, SOLO } from './backend.js';
import { PACKS, TOOLS, esc, cleanName, checkAnswer, scores, leaderboard, fmtTime } from './engine.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
const q = new URLSearchParams(location.search);
let uid, code = '', game = null, me = null, players = {}, unsub = [];
let cur = null, work = {}, typed = {}, msg = {}, busy = false;

if (DEMO && !SOLO) document.getElementById('demo').classList.remove('hidden');
const pack = () => PACKS[game && game.kind];
const setTitle = p => { if (!p) return; document.title = p.name; document.getElementById('title').textContent = `${p.icon} ${p.name}`; };

async function start() {
  uid = await db.init();
  if (SOLO) {
    const kind = PACKS[q.get('kind')] ? q.get('kind') : 'xor-vault', now = db.now();
    await db.set('raceGames/SOLO', { teacher: 'solo', kind, status: 'live', showBoard: false, createdAt: now, released: Object.fromEntries(PACKS[kind].puzzles.map(z => [z.id, now])) });
    await db.set(`racePlayers/SOLO/${uid}`, { name: 'You', joinedAt: now });
    code = 'SOLO'; return attach();
  }
  const saved = sessionStorage.getItem('race-code'), urlCode = (q.get('code') || '').toUpperCase();
  if (saved && (!urlCode || urlCode === saved)) {
    const [g, p] = await Promise.all([db.get(`raceGames/${saved}`), db.get(`racePlayers/${saved}/${uid}`)]);
    if (g && p) { code = saved; return attach(); }
  }
  showJoin();
}

async function showJoin(err = '') {
  const pre = (q.get('code') || '').toUpperCase().slice(0, 4);
  let alias = '';
  if (pre.length === 4) {
    const g = await db.get(`raceGames/${pre}`).catch(() => null);
    if (g) setTitle(PACKS[g.kind]);
    if (g && g.classId) alias = ((await db.get(`members/${g.classId}/${uid}`).catch(() => null)) || {}).alias || '';
  }
  app.innerHTML = `<div class="card narrow"><h2>Join the game</h2><p class="muted">Your teacher will give you a 4-letter game code.</p>
    <label>Game code</label><input id="code" class="code" type="text" maxlength="4" autocomplete="off" value="${esc(pre)}">
    <label style="display:block;margin-top:14px">Your alias</label><input id="name" type="text" maxlength="24" autocomplete="off" value="${esc(alias)}" placeholder="e.g. Agent Falcon">
    <button id="go" style="width:100%;margin-top:16px">Join game</button>${err ? `<div class="feedback bad">${esc(err)}</div>` : ''}</div>`;
  $('#code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  const go = async () => {
    const c = $('#code').value.trim(), name = cleanName($('#name').value);
    if (c.length !== 4) return showJoin('Type the 4-letter code.');
    if (name.length < 2) return showJoin('Type your alias.');
    $('#go').disabled = true;
    const g = await db.get(`raceGames/${c}`).catch(() => null);
    if (!g || !PACKS[g.kind]) return showJoin('No game with that code. Check with your teacher.');
    if (g.status === 'closed') return showJoin('That game has finished.');
    if (!(await db.get(`racePlayers/${c}/${uid}`))) await db.set(`racePlayers/${c}/${uid}`, { name, joinedAt: db.now() });
    code = c; sessionStorage.setItem('race-code', c); attach();
  };
  $('#go').onclick = go;
  $('#name').onkeydown = e => { if (e.key === 'Enter') go(); };
}

function attach() {
  unsub.forEach(u => u()); unsub = []; loaded = 0; sig = '';
  unsub.push(db.on(`raceGames/${code}`, g => { game = g; loaded |= 1; route(); }));
  unsub.push(db.on(`racePlayers/${code}`, p => { players = p || {}; me = players[uid] || null; loaded |= 2; route(); }));
}

let sig = '', loaded = 0;
function route() {
  if (loaded !== 3 || !game || !pack()) return;
  if (!me) { sessionStorage.removeItem('race-code'); unsub.forEach(u => u()); return showJoin('You were removed from the game. Join again if you need to.'); }
  setTitle(pack());
  const s = JSON.stringify([game.status, game.released, game.showBoard, me.solved, me.tries, cur, game.showBoard ? scores(game.kind, game, players).map(r => [r.uid, r.score]) : 0]);
  if (s === sig) return; sig = s;
  if (game.status === 'lobby') return lobby();
  if (game.status === 'closed') return finished();
  play();
}

function lobby() {
  const n = Object.keys(players).length;
  app.innerHTML = `<div class="card narrow center"><h2>You're in, ${esc(me.name)}!</h2><p>${esc(pack().intro)}</p>
    <p class="muted">Waiting for your teacher to start the game… (${n} player${n === 1 ? '' : 's'} in)</p></div>`;
}

function myScore() { const r = scores(game.kind, game, players).find(x => x.uid === uid); return r || { score: 0, n: 0, rank: '-' }; }

function play() {
  const P = pack(), rel = game.released || {}, open = P.puzzles.filter(z => rel[z.id]), solved = me.solved || {};
  if (!cur || !rel[cur]) cur = (open.find(z => !solved[z.id]) || open[open.length - 1] || {}).id || null;
  const z = P.puzzles.find(x => x.id === cur), mine = myScore();
  const doneAll = open.length && open.every(x => solved[x.id]);
  app.innerHTML = `<div class="race">
    <div class="tabs">${open.map(x => `<button class="tab ${x.id === cur ? 'on' : ''} ${solved[x.id] ? 'done' : ''}" data-z="${x.id}">${solved[x.id] ? '✔ ' : ''}${esc(x.title)}</button>`).join('')}
      ${P.mode === 'rounds' && open.length < P.puzzles.length ? `<span class="tab wait">Next intercept soon…</span>` : ''}</div>
    <div class="race-main">
      <div class="card puzzle">${z ? `<h2>${esc(z.title)}</h2><p>${esc(z.note)}</p><div id="tool"></div>
        <div class="answer">${solved[z.id]
          ? `<div class="feedback ok">✔ Cracked${SOLO ? ` in ${fmtTime(solved[z.id] - (rel[z.id] || 0))}` : ''}! ${doneAll ? (P.mode === 'rounds' && open.length < P.puzzles.length ? 'Wait for the next intercept.' : 'You\'ve cracked them all!') : 'On to the next one.'}</div>`
          : `<label>${z.tool === 'xor' ? 'Codeword' : 'Decoded message'}</label><div class="arow"><input id="ans" type="text" autocomplete="off" spellcheck="false" value="${esc(typed[z.id] || '')}"><button id="check">Check</button></div>
             ${msg[z.id] ? `<div class="feedback bad">${esc(msg[z.id])}</div>` : ''}`}</div>` : '<p class="muted">Waiting for the first puzzle…</p>'}</div>
      <div class="side">${SOLO ? `<div class="card"><h3>Solo practice</h3><p>${Object.keys(solved).length} of ${P.puzzles.length} cracked.</p><p class="small muted">Nothing is saved. In class you'd race the others for points.</p></div>`
        : `<div class="card"><h3>${esc(me.name)}</h3><div class="myscore">${mine.score}<small> points</small></div><p class="small muted">${mine.n} cracked${game.showBoard ? ` · rank ${mine.rank}` : ''}</p></div>
           ${game.showBoard ? `<div class="card"><h3>Leaderboard</h3>${leaderboard(scores(game.kind, game, players), { me: uid, top: 5 })}</div>` : ''}`}</div>
    </div></div>`;
  app.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { cur = b.dataset.z; route(); });
  if (!z) return;
  const fill = t => { const a = $('#ans'); if (a) { a.value = t; typed[z.id] = t; a.focus(); } };
  TOOLS[z.tool]($('#tool'), z, work[z.id] = work[z.id] || {}, fill);
  const ans = $('#ans');
  if (!ans) return;
  ans.oninput = () => { typed[z.id] = ans.value; };
  const check = async () => {
    if (busy || !ans.value.trim()) return; busy = true; $('#check').disabled = true;
    const ok = await checkAnswer(game.kind, z, ans.value);
    if (ok) { delete msg[z.id]; await db.update(`racePlayers/${code}/${uid}`, { [`solved/${z.id}`]: db.now() }); }
    else {
      msg[z.id] = z.tool === 'xor' ? 'Not quite. Check each XOR bit and letter code.' : 'Not quite. Check the decoding makes sense all the way through.';
      await db.update(`racePlayers/${code}/${uid}`, { [`tries/${z.id}`]: ((me.tries || {})[z.id] || 0) + 1 });
    }
    busy = false; sig = ''; route();
  };
  $('#check').onclick = check;
  ans.onkeydown = e => { if (e.key === 'Enter') check(); };
}

function finished() {
  const rows = scores(game.kind, game, players), mine = rows.find(r => r.uid === uid) || { score: 0, n: 0, rank: '-' };
  app.innerHTML = `<div class="card narrow center"><h2>Game over</h2><div class="myscore">${mine.score}<small> points</small></div>
    <p>You cracked ${mine.n} of ${pack().puzzles.length}${game.showBoard ? ` and came ${mine.rank} of ${rows.length}` : ''}.</p>
    ${game.showBoard ? leaderboard(rows, { me: uid, top: 10 }) : ''}</div>`;
}

start();
