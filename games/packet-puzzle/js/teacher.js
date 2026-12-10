import { backend as db, DEMO } from './backend.js';
import { makeCode, esc } from './content.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
let uid, code = new URLSearchParams(location.search).get('code') || sessionStorage.getItem('pp-teacher-code') || '', game = null, groups = {}, traffic = {}, unsub = [];
let blurPlain = true, full = false;

if (DEMO) document.getElementById('demo').classList.remove('hidden');

const PROMPTS = {
  lobby: ['Everyone plays on their own device (or share one in pairs if devices are short). Students open the game page and type the code.', 'Remind them: packets, routers, TCP, ACK, resend, plaintext, ciphertext.'],
  r1: ['Why do packets need numbers?', 'What happens if you ACK a packet that never arrived?', 'Why would ACKing too few packets waste bandwidth?'],
  r2: ['How many intercepted packets could you read without a key?', 'Would you send a credit card number in plaintext packets? (read out a few reflections)', 'Why is ROT13 not real security? (no secret key)'],
  r3: ['Turn off "Hide plaintext" on the router view: whose messages could the whole class read?', 'Who chose ROT13 – and could we still crack it easily?', 'What does HTTPS do that ROT13 doesn\'t? (uses a secret key)'],
  ended: ['Exit: write one key fact each about packets, TCP and encryption.'],
};

async function startApp() {
  uid = await db.init();
  if (code) { const g = await db.get(`games/${code}`); if (g && g.teacher === uid) return attach(); code = ''; }
  showStart();
}

function showStart(msg = '') {
  app.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto"><h2>Start a Packet Puzzle game</h2>
    <p class="muted">Creates a new game with a 4-letter code for this class. No points are stored – progress lasts only for this game.</p>
    <button id="create" style="width:100%">Create new game</button>${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}</div>`;
  $('#create').onclick = async () => {
    let c, tries = 0;
    do { c = makeCode(); tries++; } while ((await db.get(`games/${c}`)) && tries < 10);
    await db.set(`games/${c}`, { teacher: uid, status: 'lobby', createdAt: db.now() });
    code = c; sessionStorage.setItem('pp-teacher-code', c); attach();
  };
}

function attach() {
  unsub.forEach(u => u()); unsub = [];
  render();
  unsub.push(db.on(`games/${code}`, g => { game = g; if (!g) { sessionStorage.removeItem('pp-teacher-code'); code = ''; return showStart(); } render(); }));
  unsub.push(db.on(`groups/${code}`, g => { groups = g || {}; renderBody(); }));
  unsub.push(db.on(`traffic/${code}`, t => { traffic = t || {}; renderRouter(); }));
}

function render() {
  if (!game) return;
  const labels = { lobby: 'Waiting room', r1: 'Round 1 · Rebuild', r2: 'Round 2 · Eavesdropper', r3: 'Round 3 · Send securely', ended: 'Finished' };
  const b = document.getElementById('round'); b.textContent = labels[game.status]; b.classList.remove('hidden');
  const url = location.href.replace(/teacher\.html.*$/, '');
  app.innerHTML = `
  <div class="row">
    <div class="col card center" style="flex:0 0 330px"><div class="muted">Game code</div><div class="big-code">${code}</div>
      <div class="muted" style="font-size:14px;word-break:break-all">Students go to<br><b>${esc(url)}</b></div></div>
    <div class="col card"><h2>Rounds</h2>
      <div class="round-btns">
        ${[['r1', 'Start Round 1 · Rebuild'], ['r2', 'Start Round 2 · Eavesdropper'], ['r3', 'Start Round 3 · Send securely']].map(([s, t]) =>
          `<button data-s="${s}" class="${game.status === s ? 'current' : ''}">${t}</button>`).join('')}
        <button data-s="ended" class="secondary ${game.status === 'ended' ? 'current' : ''}">End game</button>
      </div>
      <h3 style="margin-top:16px">Ask the class</h3>${(PROMPTS[game.status] || []).map(p => `<div class="prompt">${esc(p)}</div>`).join('')}
    </div>
  </div>
  <div class="card"><h2 id="ptitle"></h2><div id="body"></div></div>
  <div class="card ${game.status === 'r3' || game.status === 'ended' ? '' : 'hidden'}" id="routerCard">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 style="margin:0">Router view – everything that crossed the network</h2>
      <span style="margin-left:auto"></span>
      <button class="small ghost" id="blur">${blurPlain ? 'Reveal plaintext' : 'Hide plaintext'}</button>
      <button class="small secondary" id="full">Projector view</button></div>
    <p class="muted">Plaintext is hidden until you reveal it, so you can check messages first. Use <b>Hide</b> to remove any message.</p>
    <div class="router-view" id="router"></div></div>
  <div class="card"><button class="small ghost" id="wipe">Delete this game's data</button> <span class="muted" style="font-size:14px">Removes the game, players and messages from the database.</span></div>`;
  app.querySelectorAll('.round-btns button').forEach(btn => btn.onclick = () => setStatus(btn.dataset.s));
  $('#blur').onclick = () => { blurPlain = !blurPlain; $('#blur').textContent = blurPlain ? 'Reveal plaintext' : 'Hide plaintext'; renderRouter(); };
  $('#full').onclick = () => { full = !full; $('#router').classList.toggle('fullscreen', full); renderRouter(); };
  $('#wipe').onclick = async () => {
    if (!confirm('Delete this game and all its messages?')) return;
    await db.remove(`traffic/${code}`); await db.remove(`groups/${code}`); await db.remove(`games/${code}`);
  };
  renderBody(); renderRouter();
}

async function setStatus(s) {
  if (s === 'r3') {
    const ids = Object.entries(groups).sort((a, b) => (a[1].joinedAt || 0) - (b[1].joinedAt || 0)).map(([id]) => id);
    if (ids.length >= 2) {
      const upd = {};
      ids.forEach((id, i) => { const p = ids[(i + 1) % ids.length]; upd[`${id}/partner`] = p; upd[`${id}/partnerName`] = groups[p].name; });
      await db.update(`groups/${code}`, upd);
    }
  }
  await db.update(`games/${code}`, { status: s, roundStartedAt: db.now() });
}

const pill = (cls, t) => `<span class="pill ${cls}">${t}</span>`;
const mins = (a, b) => { if (!a || !b) return ''; const s = Math.round((a - b) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function renderBody() {
  const body = $('#body'); if (!body || !game) return;
  const list = Object.entries(groups).sort((a, b) => (a[1].joinedAt || 0) - (b[1].joinedAt || 0));
  const st = game.status;
  $('#ptitle').textContent = st === 'lobby' ? `Players joined (${list.length})` : `Progress · ${list.length} players`;
  if (!list.length) { body.innerHTML = '<p class="muted">No players yet – waiting for students to join.</p>'; return; }
  let head = '<th>Player</th>', rows = '';
  if (st === 'lobby') {
    head += '<th>Joined</th><th></th>';
    rows = list.map(([id, g]) => `<tr><td><b>${esc(g.name)}</b></td><td>${new Date(g.joinedAt).toLocaleTimeString()}</td><td><button class="small warn" data-kick="${id}">Remove</button></td></tr>`).join('');
  } else if (st === 'r1') {
    head += '<th>Arrived</th><th>Placed</th><th>ACKs</th><th>Resend</th><th>Done</th>';
    rows = list.map(([, g]) => { const r = g.r1 || {};
      return `<tr><td><b>${esc(g.name)}</b></td><td>${r.arrived || 0}</td><td>${(r.placed || []).length}/8</td>
        <td>${r.ackOk ? pill('ok', `✔ ${r.ackTries} ${r.ackTries === 1 ? 'try' : 'tries'}`) : r.ackTries ? pill('bad', `${r.ackTries} wrong`) : pill('', '–')}</td>
        <td>${r.resendOk ? pill('ok', `✔ ${r.resendTries} ${r.resendTries === 1 ? 'try' : 'tries'}`) : r.resendTries ? pill('bad', `${r.resendTries} wrong`) : pill('', '–')}</td>
        <td>${r.done ? pill('ok', '✔ ' + mins(r.doneAt, game.roundStartedAt)) : pill('go', 'working')}</td></tr>`; }).join('');
  } else if (st === 'r2') {
    head += '<th>Intercepts right</th><th>Placed</th><th>Decoded</th><th>Reflection</th>';
    rows = list.map(([, g]) => { const r = g.r2 || {};
      return `<tr><td><b>${esc(g.name)}</b></td><td>${r.clsRight || 0}/10</td><td>${(r.placed || []).length}/8</td><td>${(r.decoded || []).length}/4</td>
        <td style="max-width:420px">${r.reflection ? esc(r.reflection) : r.done ? '' : pill('go', 'working')}</td></tr>`; }).join('');
  } else {
    head += '<th>Sends to</th><th>Sent</th><th>Encrypted</th><th>Decoded</th><th>R1</th><th>R2</th>';
    rows = list.map(([, g]) => { const r = g.r3 || {};
      return `<tr><td><b>${esc(g.name)}</b></td><td>${esc(g.partnerName || '–')}</td><td>${r.sent || 0}</td><td>${r.sentEnc || 0}</td><td>${r.decoded || 0}</td>
        <td>${g.r1?.done ? pill('ok', '✔') : pill('', '–')}</td><td>${g.r2?.done ? pill('ok', '✔') : pill('', '–')}</td></tr>`; }).join('');
  }
  body.innerHTML = `<table class="prog"><tr>${head}</tr>${rows}</table>`;
  body.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => db.remove(`groups/${code}/${b.dataset.kick}`));
}

function renderRouter() {
  const box = $('#router'); if (!box) return;
  const items = Object.entries(traffic).sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0));
  box.innerHTML = (full ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:24px">Router view</b><button class="small" id="exitFull">Exit projector view</button></div>` : '') +
    (items.length ? items.map(([id, t]) => `<div class="tline"><div class="from">${esc(t.fromName)} → ${esc(t.toName)}<br>${t.enc ? 'ROT13' : 'plaintext'}</div>
      <div class="ttext ${t.enc ? 'enc' : 'plain'} ${!t.enc && blurPlain ? 'blur' : ''}">${t.hidden ? '[hidden]' : esc(t.text)}</div>
      <div>${full ? '' : `<button class="small ghost" style="color:#fff;border-color:#2b4a6b" data-hide="${id}">${t.hidden ? 'Unhide' : 'Hide'}</button>`}</div></div>`).join('')
      : '<p style="color:#9fb3c8">No messages yet. In Round 3, every message players send appears here exactly as a router sees it.</p>');
  box.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => db.update(`traffic/${code}/${b.dataset.hide}`, { hidden: !traffic[b.dataset.hide].hidden }));
  const ex = box.querySelector('#exitFull'); if (ex) ex.onclick = () => { full = false; box.classList.remove('fullscreen'); renderRouter(); };
}

startApp();
