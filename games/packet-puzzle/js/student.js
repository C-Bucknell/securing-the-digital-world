import { backend as db, DEMO, SOLO } from './backend.js';
import { ROUND1_MESSAGES, ROUND2_MESSAGES, R2_ENCRYPTED, SRC_IPS, DST_IPS, split8, rot13, rng, shuffle, cleanName, cleanMessage, esc, interceptPool } from './content.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
const norm = s => (s || '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
let uid, code = new URLSearchParams(location.search).get('code') || sessionStorage.getItem('pp-code') || '', game = null, me = null, view = '', unsub = [];
let loop = null, defaultName = '';
const listJoin = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pk = a => (a.length > 1 ? 'Packets ' : 'Packet ') + listJoin(a);

if (DEMO && !SOLO) document.getElementById('demo').classList.remove('hidden');

function setHeader() {
  document.getElementById('who').textContent = me ? `${me.name} · Game ${code}` : '';
  const r = document.getElementById('round');
  const labels = { lobby: 'Waiting room', r1: 'Round 1', r2: 'Round 2', r3: 'Round 3', ended: 'Finished' };
  if (game && labels[game.status]) { r.textContent = labels[game.status]; r.classList.remove('hidden'); } else r.classList.add('hidden');
}

async function start() {
  uid = await db.init();
  if (SOLO) return startSolo();
  // Fill in the student's class alias when the game was started from a lesson.
  if (code) {
    try {
      const g = await db.get(`games/${code}`);
      if (g && g.classId) defaultName = ((await db.get(`members/${g.classId}/${uid}`)) || {}).alias || '';
    } catch { /* not in that class: type a name */ }
  }
  const fromLink = new URLSearchParams(location.search).get('code');
  if (fromLink && sessionStorage.getItem('pp-code') !== fromLink) return showJoin();
  if (code) attach(); else showJoin();
}

// Solo version: one device, no teacher. The student moves between rounds with the bar at the bottom.
async function startSolo() {
  code = 'SOLO';
  await db.set('games/SOLO', { teacher: 'solo', status: 'r1', roundStartedAt: db.now() });
  await db.set(`groups/SOLO/${uid}`, { name: 'Solo player', idx: Math.floor(Math.random() * 8), joinedAt: db.now() });
  const bar = document.createElement('div');
  bar.className = 'solo-bar';
  document.body.appendChild(bar);
  const steps = [['r1', 'Round 1 – rebuild the message'], ['r2', 'Round 2 – intercept and decode'], ['ended', 'Finished']];
  const drawBar = () => {
    const i = steps.findIndex(([k]) => k === game?.status);
    bar.innerHTML = `<span>Solo version · ${steps[i]?.[1] || ''} · Round 3 needs a partner, so it is played in class only.</span>
      ${i < steps.length - 1 ? `<button class="small" id="soloNext">Go to ${steps[i + 1][1].split(' – ')[0]} ▶</button>` : ''}`;
    const b = bar.querySelector('#soloNext');
    if (b) b.onclick = async () => { await db.update('games/SOLO', { status: steps[i + 1][0], roundStartedAt: db.now() }); setTimeout(drawBar, 20); };
  };
  attach();
  setTimeout(drawBar, 20);
}

function showJoin(msg = '') {
  view = 'join'; stopLoop();
  app.innerHTML = `
  <div class="card" style="max-width:520px;margin:30px auto">
    <h2>Join your class game</h2>
    <p class="muted">Everyone plays on their own device. Type the game code on the board and your alias.</p>
    <label>Game code</label><input id="code" class="code" maxlength="4" autocomplete="off" value="${esc(code)}">
    <p></p><label>Your alias</label><input id="name" type="text" maxlength="20" placeholder="e.g. Agent Falcon" value="${esc(defaultName)}">
    <p></p><button id="join" style="width:100%">Join game</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
  </div>`;
  $('#join').onclick = async () => {
    const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, '');
    const name = cleanName($('#name').value);
    if (c.length !== 4) return showJoin('Enter the 4-letter game code.');
    if (name.length < 2) return showJoin('Enter your alias (letters and numbers only).');
    const g = await db.get(`games/${c}`);
    if (!g || g.status === 'ended') return showJoin('No live game with that code – check the board.');
    const groups = (await db.get(`groups/${c}`)) || {};
    const idx = groups[uid]?.idx ?? Object.keys(groups).length % 8;
    await db.set(`groups/${c}/${uid}`, { name, idx, joinedAt: db.now() });
    code = c; sessionStorage.setItem('pp-code', c); attach();
  };
}

function attach() {
  unsub.forEach(u => u()); unsub = [];
  unsub.push(db.on(`games/${code}`, g => { game = g; route(); }));
  unsub.push(db.on(`groups/${code}/${uid}`, m => {
    const first = !me; me = m;
    if (!m) { if (view !== 'join') { sessionStorage.removeItem('pp-code'); code = ''; game = null; setHeader(); showJoin('You have left the game (or your teacher removed you).'); } return; }
    if (first) route(); else onMeUpdate();
  }));
}

function route() {
  if (!game) { sessionStorage.removeItem('pp-code'); code = ''; return showJoin('That game has finished.'); }
  if (!me) return;
  setHeader();
  const want = game.status + ':' + (game.roundStartedAt || 0);
  if (view === want) return;
  view = want; stopLoop();
  ({ lobby: showLobby, r1: showR1, r2: showR2, r3: showR3, ended: showEnded })[game.status]?.();
}
function onMeUpdate() { if (game?.status === 'r3') renderR3Inbox(); }
function stopLoop() { if (loop) cancelAnimationFrame(loop); loop = null; }
const save = (round, obj) => db.update(`groups/${code}/${uid}/${round}`, obj);

// ---------------- Lobby ----------------
function showLobby() {
  app.innerHTML = `<div class="card center" style="max-width:640px;margin:30px auto">
    <h2>You're in, ${esc(me.name)}!</h2>
    <p class="muted">Waiting for your teacher to start Round 1.</p>
    <div class="prompt" style="text-align:left"><b>Your mission:</b> messages travel across a network in small numbered pieces called <b>packets</b>. Some go missing. Some get read by people they shouldn't. Get your messages through – and keep them secret.</div>
  </div>`;
}

// ---------------- Network animation ----------------
const NODES = { S: [6, 50], A: [36, 24], B: [36, 76], C: [66, 24], D: [66, 76], R: [94, 50] };
function netHTML() {
  const L = (a, b) => `<line x1="${NODES[a][0]}%" y1="${NODES[a][1]}%" x2="${NODES[b][0]}%" y2="${NODES[b][1]}%" stroke="#2b4a6b" stroke-width="3"/>`;
  return `<div class="net" id="net"><svg>${L('S', 'A')}${L('S', 'B')}${L('A', 'C')}${L('B', 'D')}${L('A', 'D')}${L('B', 'C')}${L('C', 'R')}${L('D', 'R')}</svg>
    ${Object.entries(NODES).map(([k, [x, y]]) => `<div class="node ${k === 'S' || k === 'R' ? 'end' : ''}" id="node-${k}" style="left:${x}%;top:${y}%">${k === 'S' ? 'Sender' : k === 'R' ? 'Your device' : 'Router ' + k}</div>`).join('')}
    <div class="status" id="netstatus"></div></div>`;
}
function posOnPath(path, p) {
  const segs = path.length - 1, f = Math.min(p, 0.9999) * segs, i = Math.floor(f), t = f - i;
  const [x1, y1] = NODES[path[i]], [x2, y2] = NODES[path[i + 1]];
  return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
}

// ---------------- Round 1 ----------------
let r1;
function r1Plan() {
  const r = rng(code + uid + 'r1');
  const parts = split8(ROUND1_MESSAGES[me.idx % 8]);
  const lost = shuffle([2, 3, 4, 5, 6, 7], r).slice(0, 2).sort((a, b) => a - b);
  const pk = parts.map((data, i) => {
    const depart = 300 + r() * 5200, dur = 1600 + r() * 2200;
    return { n: i + 1, data, depart, dur, path: ['S', r() < .5 ? 'A' : 'B', r() < .5 ? 'C' : 'D', 'R'], lost: lost.includes(i + 1) };
  });
  return { parts, lost, pk, quietAt: Math.max(...pk.map(p => p.depart + p.dur)) + 800 };
}
function showR1() {
  const plan = r1Plan();
  const st = me.r1 || {};
  r1 = { ...plan, placed: new Set(st.placed || []), selected: null, ackOk: !!st.ackOk, resendOk: !!st.resendOk, resentAt: st.resentAt || null, done: !!st.done, arrived: new Set() };
  const src = SRC_IPS[me.idx % 8], dst = DST_IPS[me.idx % 8];
  r1.src = src; r1.dst = dst;
  app.innerHTML = `
  <div class="card"><h2>Round 1 · Rebuild the message</h2>
    <p class="muted">Your message is on its way in 8 numbered packets. Watch the network – packets take different routes, arrive out of order, and busy routers sometimes drop them.</p>
    ${netHTML()}</div>
  <div class="row">
    <div class="col card"><h3>Packets that have arrived</h3><p class="muted" style="margin-top:0">Click a packet, then click its slot on the right.</p><div class="packets" id="inbox"></div></div>
    <div class="col card"><h3>Rebuild the message</h3><div class="slots" id="slots"></div><div id="slotfb"></div></div>
  </div>
  <div class="card" id="tcp"></div>
  <div id="r1done"></div>`;
  renderSlots(); renderTCP(); tickR1();
  if (r1.done) renderR1Done();
}
function r1Elapsed() { return db.now() - (game.roundStartedAt || db.now()); }
function packetCard(p, enc = false) {
  return `<div class="packet ${enc ? 'enc' : ''}" data-n="${p.n}"><div class="hdr"><b>Packet ${p.n} of 8</b><br>From ${r1?.src || p.src} → To ${r1?.dst || p.dst}<br>Protocol: TCP</div><div class="data">${esc(p.data)}</div></div>`;
}
function tickR1() {
  const el = r1Elapsed();
  const net = $('#net'); if (!net) return;
  net.querySelectorAll('.pkt').forEach(e => e.remove());
  const busy = new Set();
  let flying = 0;
  r1.pk.forEach(p => {
    let depart = p.depart, dur = p.dur, path = p.path, lost = p.lost;
    if (p.lost && r1.resentAt) { const rs = r1.resentAt - (game.roundStartedAt || 0); depart = rs + (p.n % 3) * 300; dur = 1800; path = ['S', p.path[1] === 'A' ? 'B' : 'A', p.path[2] === 'C' ? 'D' : 'C', 'R']; lost = false; }
    const t = (el - depart) / dur;
    if (t < 0) return;
    if (lost) {
      if (t < 0.66) { flying++; const [x, y] = posOnPath(path, t); net.insertAdjacentHTML('beforeend', `<div class="pkt" style="left:${x}%;top:${y}%">${p.n}</div>`); }
      else if (t < 1.1) { const [x, y] = NODES[path[2]]; busy.add(path[2]); net.insertAdjacentHTML('beforeend', `<div class="pkt lost" style="left:${x}%;top:${y + 12}%">✖</div>`); }
      return;
    }
    if (t < 1) { flying++; const [x, y] = posOnPath(path, t); net.insertAdjacentHTML('beforeend', `<div class="pkt" style="left:${x}%;top:${y}%">${p.n}</div>`); }
    else if (!r1.arrived.has(p.n)) { r1.arrived.add(p.n); renderInbox(); }
  });
  ['A', 'B', 'C', 'D'].forEach(k => net.querySelector('#node-' + k).classList.toggle('busy', busy.has(k)));
  const quiet = el > r1.quietAt && flying === 0;
  const s = net.querySelector('#netstatus');
  s.textContent = busy.size ? 'A busy router dropped a packet!' : quiet ? 'Network quiet – no more packets are coming.' : 'Packets in transit…';
  if (quiet && !r1.quiet) { r1.quiet = true; renderTCP(); }
  if (r1.done && flying === 0) { stopLoop(); return; }
  loop = requestAnimationFrame(tickR1);
}
function renderInbox() {
  const box = $('#inbox'); if (!box) return;
  const order = [...r1.arrived];
  box.innerHTML = order.map(n => packetCard(r1.pk[n - 1])).join('') || '<p class="muted">Nothing yet…</p>';
  box.querySelectorAll('.packet').forEach(el => {
    const n = +el.dataset.n;
    if (r1.placed.has(n)) el.classList.add('placed');
    if (r1.selected === n) el.classList.add('selected');
    el.onclick = () => { if (r1.placed.has(n)) return; r1.selected = n; renderInbox(); };
  });
  save('r1', { arrived: r1.arrived.size });
}
function renderSlots() {
  const box = $('#slots');
  box.innerHTML = Array.from({ length: 8 }, (_, i) => {
    const n = i + 1, f = r1.placed.has(n);
    return `<div class="slot ${f ? 'filled' : ''}" data-n="${n}"><span class="num">Slot ${n}</span><span class="txt">${f ? esc(r1.parts[i]) : ''}</span></div>`;
  }).join('');
  box.querySelectorAll('.slot').forEach(el => el.onclick = () => {
    const n = +el.dataset.n;
    if (r1.placed.has(n) || r1.selected == null) return;
    if (r1.selected !== n) {
      el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400);
      $('#slotfb').innerHTML = `<div class="feedback bad">That packet doesn't go there – check the packet number in its header.</div>`; return;
    }
    r1.placed.add(n); r1.selected = null; $('#slotfb').innerHTML = '';
    renderSlots(); renderInbox(); save('r1', { placed: [...r1.placed] }); checkR1Done();
  });
}
function toggles(id, sel, red = false) {
  return `<div class="toggles" id="${id}">${Array.from({ length: 8 }, (_, i) => `<button class="toggle ${sel.has(i + 1) ? 'on' : ''} ${red ? 'red' : ''}" data-n="${i + 1}">${i + 1}</button>`).join('')}</div>`;
}
function bindToggles(id, set) {
  $('#' + id).querySelectorAll('.toggle').forEach(b => b.onclick = () => { const n = +b.dataset.n; set.has(n) ? set.delete(n) : set.add(n); b.classList.toggle('on'); });
}
function renderTCP() {
  const box = $('#tcp'); if (!box) return;
  if (!r1.quiet && !r1.ackOk) { box.innerHTML = `<h3>TCP check</h3><p class="muted">Wait until the network is quiet, then tell the sender which packets arrived.</p>`; return; }
  if (!r1.ackOk) {
    r1.ackSel = r1.ackSel || new Set();
    box.innerHTML = `<h3>Step 1 · Send acknowledgements (ACKs)</h3>
      <p>TCP makes the receiver send an <b>ACK</b> for every packet that arrived. Select the packets you received, then send your ACKs.</p>
      ${toggles('acks', r1.ackSel)}<button id="sendAck">Send ACKs</button><div id="ackfb"></div>`;
    bindToggles('acks', r1.ackSel);
    $('#sendAck').onclick = () => {
      const got = new Set(r1.pk.filter(p => !p.lost).map(p => p.n));
      const wrongLost = [...r1.ackSel].filter(n => !got.has(n));
      const missed = [...got].filter(n => !r1.ackSel.has(n));
      const tries = (me.r1?.ackTries || 0) + 1;
      if (!wrongLost.length && !missed.length) { r1.ackOk = true; save('r1', { ackOk: true, ackTries: tries }); renderTCP(); return; }
      let msg = '';
      if (wrongLost.length) msg += `You acknowledged ${pk(wrongLost).toLowerCase()} – but ${wrongLost.length > 1 ? 'they' : 'it'} never arrived! The sender now thinks ${wrongLost.length > 1 ? 'they were' : 'it was'} delivered and will never resend ${wrongLost.length > 1 ? 'them' : 'it'}. `;
      if (missed.length) msg += `${pk(missed)} arrived but you didn't ACK ${missed.length > 1 ? 'them' : 'it'}, so the sender would resend ${missed.length > 1 ? 'them' : 'it'} for nothing (wasting bandwidth).`;
      save('r1', { ackTries: tries });
      $('#ackfb').innerHTML = `<div class="feedback bad">${msg}</div>`;
    };
    return;
  }
  if (!r1.resendOk) {
    r1.resSel = r1.resSel || new Set();
    box.innerHTML = `<h3>Step 2 · Request resends</h3>
      <div class="feedback ok" style="margin-top:0">ACKs sent ✔</div>
      <p>The sender waits for an ACK for every packet. Which packets got no ACK and need to be <b>resent</b>?</p>
      ${toggles('res', r1.resSel, true)}<button id="sendRes" class="warn">Request resend</button><div id="resfb"></div>`;
    bindToggles('res', r1.resSel);
    $('#sendRes').onclick = () => {
      const ok = r1.lost.length === r1.resSel.size && r1.lost.every(n => r1.resSel.has(n));
      const tries = (me.r1?.resendTries || 0) + 1;
      if (ok) { r1.resendOk = true; r1.resentAt = db.now(); save('r1', { resendOk: true, resendTries: tries, resentAt: r1.resentAt }); renderTCP(); if (!loop) tickR1(); return; }
      save('r1', { resendTries: tries });
      $('#resfb').innerHTML = `<div class="feedback bad">Not quite. Look at your slots – which numbers are still empty?</div>`;
    };
    return;
  }
  box.innerHTML = `<h3>TCP check</h3><div class="feedback ok">ACKs sent ✔ · Resend requested ✔ – the missing packets are on their way. Put them in their slots.</div>`;
}
function checkR1Done() {
  if (r1.placed.size < 8 || r1.done) return;
  r1.done = true; save('r1', { done: true, doneAt: db.now() });
  renderR1Done();
}
function renderR1Done() {
  $('#r1done').innerHTML = `<div class="card"><h2>Message rebuilt!</h2><div class="message-reveal">${esc(ROUND1_MESSAGES[me.idx % 8])}</div>
    <p><b>What just happened:</b> the packet numbers let you put the message back in order, your <b>ACKs</b> told the sender what arrived, and the missing packets were <b>resent</b>. That's how TCP makes sure nothing is lost.</p>
    <p class="muted">Wait for your teacher to start Round 2.</p></div>`;
}

// ---------------- Round 2 ----------------
let r2;
function showR2() {
  const st = me.r2 || {};
  const r = rng(code + uid + 'r2');
  const parts = split8(ROUND2_MESSAGES[me.idx % 8]);
  r2 = {
    parts, pool: interceptPool(code + uid, me.idx % 8), cls: st.cls || {}, placed: new Set(st.placed || []),
    decoded: new Set(st.decoded || []), order: shuffle([1, 2, 3, 4, 5, 6, 7, 8], r), selected: null, done: !!st.done,
  };
  r1 = null;
  const top = 'ABCDEFGHIJKLM'.split(''), bot = 'NOPQRSTUVWXYZ'.split('');
  app.innerHTML = `
  <div class="card"><h2>Round 2 · The eavesdropper</h2>
    <p>Every packet passes through routers on its way. <b>Any router can read plaintext.</b> Part A: you are a router – what can you read? Part B: rebuild and decode your own message.</p></div>
  <div class="row">
    <div class="col card"><h3>Part A · Router's-eye view</h3><p class="muted" style="margin-top:0">These packets passed through your router. Could you read each one?</p><div id="pool"></div><div id="poolfb"></div></div>
    <div class="col card"><h3>Part B · Rebuild your incoming message</h3>
      <ol class="howto">
        <li><b>Click a packet</b> below. It lights up.</li>
        <li><b>Click the slot with the same number</b> (look at "Packet 3 of 8" in the header).</li>
        <li><b>Red packets are encrypted with ROT13.</b> In the slot, type the decoded words and click <b>Check</b>.</li>
      </ol>
      <div class="packets" id="inbox2" style="margin-top:10px"></div></div>
  </div>
  <div class="card"><h3>Part B · Message slots <span class="muted small" id="r2count"></span></h3>
    <div id="r2hint" class="hint-line"></div>
    <div class="slots" id="slots2"></div><div id="slotfb2"></div>
    <details class="rot-help" open><summary><b>How to decode ROT13</b></summary>
      <p>Find each letter in the table and swap it for the letter directly above or below it. Spaces stay as spaces.</p>
      <table class="rot-table"><tr>${top.map(c => `<td>${c}</td>`).join('')}</tr><tr>${bot.map(c => `<td>${c}</td>`).join('')}</tr></table>
      <p class="muted">Example: <b style="color:var(--red)">URYYB</b> → U↔H, R↔E, Y↔L, Y↔L, B↔O → <b>HELLO</b></p></details></div>
  <div id="r2done"></div>`;
  renderPool(); renderInbox2(); renderSlots2(); checkR2();
}
function renderPool() {
  const box = $('#pool');
  box.innerHTML = r2.pool.map((p, i) => {
    const a = r2.cls[i];
    const right = a && ((a === 'e') === p.enc);
    return `<div class="intercept ${a ? (right ? 'right' : 'wrong') : ''}">
      <div><div class="meta">Packet ${p.n} · ${p.src} → ${p.dst}</div><div class="data">${esc(p.data)}</div>
      ${a ? `<div class="meta">${p.enc ? 'Encrypted (ROT13) – the router can\'t read it.' : 'Plaintext – any router can read this!'}</div>` : ''}</div>
      <div>${a ? (right ? '✔' : '✖') : `<button class="small" data-i="${i}" data-a="r">I can read it</button> <button class="small secondary" data-i="${i}" data-a="e">Encrypted</button>`}</div></div>`;
  }).join('');
  box.querySelectorAll('button').forEach(b => b.onclick = () => { r2.cls[b.dataset.i] = b.dataset.a; save('r2', { cls: r2.cls, clsRight: poolRight() }); renderPool(); checkR2(); });
  const n = Object.keys(r2.cls).length;
  $('#poolfb').innerHTML = n === r2.pool.length ? `<div class="feedback info">You read ${r2.pool.filter(p => !p.enc).length} of ${r2.pool.length} packets without any key. Would you send your password like that?</div>` : '';
}
const poolRight = () => r2.pool.filter((p, i) => r2.cls[i] && ((r2.cls[i] === 'e') === p.enc)).length;
function r2Data(n) { const d = r2.parts[n - 1]; return R2_ENCRYPTED.includes(n) ? rot13(d) : d; }
function renderInbox2() {
  const box = $('#inbox2');
  box.innerHTML = r2.order.map(n => {
    const enc = R2_ENCRYPTED.includes(n);
    return `<div class="packet ${enc ? 'enc' : ''} ${r2.placed.has(n) ? 'placed' : ''} ${r2.selected === n ? 'selected' : ''}" data-n="${n}"><div class="hdr"><b>Packet ${n} of 8</b><br>Protocol: TCP</div><div class="data">${esc(r2Data(n))}</div></div>`;
  }).join('');
  box.querySelectorAll('.packet').forEach(el => el.onclick = () => { const n = +el.dataset.n; if (r2.placed.has(n)) return; r2.selected = n; renderInbox2(); r2Hint(); });
  r2Hint();
}
function r2Hint() {
  const h = $('#r2hint'); if (!h) return;
  const toDecode = R2_ENCRYPTED.filter(n => r2.placed.has(n) && !r2.decoded.has(n));
  $('#r2count').textContent = `· placed ${r2.placed.size} of 8 · decoded ${R2_ENCRYPTED.filter(n => r2.decoded.has(n)).length} of ${R2_ENCRYPTED.length}`;
  h.innerHTML = r2.selected != null ? `👉 Packet ${r2.selected} selected – now click <b>Slot ${r2.selected}</b>.`
    : toDecode.length ? `👉 Decode the red packet${toDecode.length > 1 ? 's' : ''} in slot ${toDecode.join(', ')}: type the words, then click Check.${r2.placed.size < 8 ? ' Or click another packet in Part B.' : ''}`
    : r2.placed.size < 8 ? '👉 Click a packet in Part B to pick it up.'
    : '✔ Message rebuilt and decoded.';
}
function renderSlots2() {
  const box = $('#slots2');
  box.innerHTML = Array.from({ length: 8 }, (_, i) => {
    const n = i + 1, f = r2.placed.has(n), enc = R2_ENCRYPTED.includes(n);
    let inner = '';
    if (f && enc && !r2.decoded.has(n)) inner = `<span class="txt" style="color:var(--red)">${esc(r2Data(n))}</span><input type="text" data-n="${n}" placeholder="Type the decoded words" style="margin-top:6px;font-size:14px;padding:5px"><button class="small" data-dec="${n}" style="margin-top:4px">Check</button>`;
    else if (f) inner = `<span class="txt">${esc(r2.parts[i])}</span>`;
    return `<div class="slot ${f ? 'filled' : ''} ${f && enc && !r2.decoded.has(n) ? 'enc' : ''}" data-n="${n}"><span class="num">Slot ${n}</span>${inner}</div>`;
  }).join('');
  box.querySelectorAll('.slot').forEach(el => el.onclick = e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
    const n = +el.dataset.n;
    if (r2.placed.has(n) || r2.selected == null) return;
    if (r2.selected !== n) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); $('#slotfb2').innerHTML = `<div class="feedback bad">Check the packet number in the header.</div>`; return; }
    r2.placed.add(n); r2.selected = null; $('#slotfb2').innerHTML = '';
    save('r2', { placed: [...r2.placed] }); renderSlots2(); renderInbox2(); r2Hint(); checkR2();
  });
  box.querySelectorAll('button[data-dec]').forEach(b => b.onclick = () => {
    const n = +b.dataset.dec, inp = box.querySelector(`input[data-n="${n}"]`);
    if (norm(inp.value) === norm(r2.parts[n - 1])) { r2.decoded.add(n); save('r2', { decoded: [...r2.decoded] }); renderSlots2(); r2Hint(); checkR2(); }
    else { $('#slotfb2').innerHTML = `<div class="feedback bad">Not quite – swap each letter with the one above or below it in the ROT13 table.</div>`; }
  });
}
function checkR2() {
  const allCls = Object.keys(r2.cls).length === r2.pool.length;
  const rebuilt = r2.placed.size === 8 && R2_ENCRYPTED.every(n => r2.decoded.has(n));
  if (!allCls || !rebuilt) return;
  const box = $('#r2done');
  if (box.dataset.shown) return; box.dataset.shown = '1';
  box.innerHTML = `<div class="card"><h2>Message decoded!</h2><div class="message-reveal">${esc(ROUND2_MESSAGES[me.idx % 8])}</div>
    <p><b>Think:</b> four of your packets were in plaintext – every router on the path could read them. Would you send a credit card number in those packets? Why or why not?</p>
    <textarea id="refl" rows="3" placeholder="Our answer…">${esc(me.r2?.reflection || '')}</textarea>
    <p><button id="saveRefl">Send answer to teacher</button> <span id="reflok" class="muted"></span></p></div>`;
  $('#saveRefl').onclick = () => {
    const t = $('#refl').value.trim().slice(0, 300);
    if (t.length < 5) { $('#reflok').textContent = 'Write a sentence first.'; return; }
    save('r2', { reflection: t, done: true, doneAt: db.now() }); $('#reflok').textContent = 'Sent ✔ – wait for Round 3.';
  };
}

// ---------------- Round 3 ----------------
let r3traffic = {};
function showR3() {
  r2 = null;
  app.innerHTML = `
  <div class="card"><h2>Round 3 · Send it securely</h2>
    <p>Send a short message to <b id="partner">${esc(me.partnerName || '…')}</b>. Choose whether to encrypt it with ROT13 first. Your teacher's screen shows <b>everything the router sees</b>.</p></div>
  <div class="row">
    <div class="col card"><h3>Send a message</h3>
      <input id="msg" type="text" maxlength="40" placeholder="Letters and spaces only (max 40)">
      <p><label><input type="checkbox" id="enc"> Encrypt with ROT13 before sending</label></p>
      <div class="prompt"><span class="muted">What the router will see:</span><div id="preview" style="font-family:var(--mono);font-weight:700;font-size:18px;min-height:24px"></div></div>
      <button id="send">Send</button> <span id="sendfb" class="muted"></span>
      <h3 style="margin-top:16px">Sent</h3><div id="sent"></div></div>
    <div class="col card"><h3>Inbox</h3><div id="inbox3"><p class="muted">No messages yet…</p></div></div>
  </div>`;
  const upd = () => { const m = cleanMessage($('#msg').value); $('#preview').textContent = $('#enc').checked ? rot13(m) : m; };
  $('#msg').oninput = upd; $('#enc').onchange = upd;
  $('#send').onclick = async () => {
    if (!me.partner) { $('#sendfb').textContent = 'Waiting for your teacher to pair everyone up.'; return; }
    const m = cleanMessage($('#msg').value).trim();
    if (m.length < 3) { $('#sendfb').textContent = 'Write a message first.'; return; }
    const sent = Object.values(r3traffic).filter(t => t.fromUid === uid).length;
    if (sent >= 3) { $('#sendfb').textContent = 'You can send up to 3 messages.'; return; }
    const enc = $('#enc').checked;
    await db.push(`traffic/${code}`, { fromUid: uid, fromName: me.name, toUid: me.partner, toName: me.partnerName || '', text: enc ? rot13(m) : m, enc, ts: db.now() });
    $('#msg').value = ''; upd(); $('#sendfb').textContent = 'Sent ✔';
  };
  unsub.push(db.on(`traffic/${code}`, t => { r3traffic = t || {}; renderR3Inbox(); }));
}
function renderR3Inbox() {
  if (!$('#inbox3')) return;
  $('#partner').textContent = me.partnerName || '…';
  const read = me.r3?.read || {};
  const mine = Object.entries(r3traffic).filter(([, t]) => t.fromUid === uid);
  $('#sent').innerHTML = mine.map(([, t]) => `<div class="intercept"><div><div class="meta">To ${esc(t.toName)} · ${t.enc ? 'ROT13' : 'plaintext'}</div><div class="data">${t.hidden ? '[removed by teacher]' : esc(t.text)}</div></div><div></div></div>`).join('') || '<p class="muted">Nothing sent yet.</p>';
  const inc = Object.entries(r3traffic).filter(([, t]) => t.toUid === uid);
  const box = $('#inbox3');
  const keep = {}; box.querySelectorAll('input[data-id]').forEach(i => keep[i.dataset.id] = i.value);
  box.innerHTML = inc.length ? inc.map(([id, t]) => {
    if (t.hidden) return `<div class="intercept"><div class="data muted">[removed by teacher]</div><div></div></div>`;
    if (!t.enc) return `<div class="intercept"><div><div class="meta">From ${esc(t.fromName)} · plaintext – every router could read this</div><div class="data">${esc(t.text)}</div></div><div>✔</div></div>`;
    if (read[id]) return `<div class="intercept right"><div><div class="meta">From ${esc(t.fromName)} · ROT13 – decoded</div><div class="data">${esc(rot13(t.text))}</div></div><div>✔</div></div>`;
    return `<div class="intercept"><div><div class="meta">From ${esc(t.fromName)} · encrypted with ROT13</div><div class="data" style="color:var(--red)">${esc(t.text)}</div>
      <input type="text" data-id="${id}" placeholder="Decode it…" value="${esc(keep[id] || '')}" style="margin-top:6px"></div><div><button class="small" data-dec="${id}">Check</button></div></div>`;
  }).join('') : '<p class="muted">No messages yet…</p>';
  box.querySelectorAll('button[data-dec]').forEach(b => b.onclick = () => {
    const id = b.dataset.dec, t = r3traffic[id], v = box.querySelector(`input[data-id="${id}"]`).value;
    if (norm(v) === norm(rot13(t.text))) save('r3', { read: { ...(me.r3?.read || {}), [id]: true } });
    else b.textContent = 'Try again';
  });
  const decodedCount = Object.keys(read).length;
  if (mine.length !== (me.r3?.sent || 0) || decodedCount !== (me.r3?.decoded || 0)) save('r3', { sent: mine.length, sentEnc: mine.filter(([, t]) => t.enc).length, decoded: decodedCount });
}

// ---------------- End ----------------
function showEnded() {
  app.innerHTML = `<div class="card" style="max-width:720px;margin:30px auto"><h2>Mission complete</h2>
    <ul><li>Data travels in numbered <b>packets</b> that can take different routes.</li>
    <li><b>TCP</b> uses <b>acknowledgements</b> so lost packets are <b>resent</b>.</li>
    <li>Every router on the path can read <b>plaintext</b> – that's why we <b>encrypt</b> (HTTPS).</li>
    <li>ROT13 hides text from a quick look, but it has no secret key – real encryption needs one.</li></ul></div>`;
  sessionStorage.removeItem('pp-code');
}

start();
