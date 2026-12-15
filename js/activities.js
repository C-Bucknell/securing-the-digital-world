// Screen and activity rendering, shared by the student player, the teacher's lead view and projector mode.
// renderScreen(el, screen, ctx) draws one screen and returns a clean-up function.
// ctx = {
//   role: 'student' | 'teacher' | 'projector',
//   canAnswer: bool        – the student may interact (self-paced, or unlocked by the teacher)
//   value, locked          – the student's saved response
//   key                    – the answer key, only when revealed (students) or shown (teacher/projector)
//   save(value, lock)      – saves the student's response
//   game, startGame()      – Packet Puzzle game state for game screens
//   spotlight              – a Think/Pair/Share answer the teacher put on the board
// }
import { esc } from './ui.js';
import { PLAYS, playSummary } from './minigames.js';

export const fmt = s => String(s || '').replace(/\[\[(.+?)\]\]/g, '<span class="red">$1</span>');
const plain = s => String(s || '').replace(/\[\[(.+?)\]\]/g, '$1');
const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const LETTERS = 'ABCD';

export const TYPE_NAMES = {
  slide: 'Notes', reveal: 'Reveal cards', quick: 'Quick check', sort: 'Sort it', order: 'Put it in order', spot: 'Spot it',
  path: 'Choose a path', sim: 'Simulator', tps: 'Think · Pair · Share', notes: 'Notes check', exit: 'Exit ticket', game: 'Game', play: 'Game',
};

// Screens where students give an answer the teacher can see.
export function takesResponse(s) {
  return ['quick', 'sort', 'order', 'spot', 'path', 'tps', 'notes', 'exit', 'play'].includes(s.type) || (s.type === 'sim' && !!s.task);
}
// Screens whose answers can be auto-marked against a key.
export function hasKey(s) {
  return ['quick', 'sort', 'order', 'spot', 'notes'].includes(s.type) || (s.type === 'sim' && !!s.task);
}

// Returns { correct: true|false, parts: [bool…] } or null when there is nothing to mark.
export function mark(s, v, key) {
  if (v == null || key == null) return null;
  switch (s.type) {
    case 'quick': return { correct: v === key };
    case 'sort': { const parts = key.map((b, i) => v[i] === b); return { correct: parts.every(Boolean), parts }; }
    case 'order': { const parts = key.map((k, i) => v[i] === k); return { correct: parts.every(Boolean), parts }; }
    case 'spot': { const set = new Set(v || []); const correct = key.length === set.size && key.every(k => set.has(k)); return { correct, hits: key.filter(k => set.has(k)).length }; }
    case 'notes': { const parts = key.map((alts, i) => alts.map(norm).includes(norm((v || [])[i]))); return { correct: parts.every(Boolean), parts }; }
    case 'sim': return { correct: (Array.isArray(key) ? key : [key]).map(norm).includes(norm(v)) };
    default: return null;
  }
}

/* ------------------------------------------------------------------ common pieces */
function lockBar(ctx, label = 'Lock in answer', extra = '') {
  if (ctx.role !== 'student') return '';
  if (ctx.locked) return `<div class="lockbar"><span class="pill ok">Locked in ✔</span>${ctx.key == null ? '<span class="muted small">Your teacher will go through the answers.</span>' : ''}</div>`;
  if (!ctx.canAnswer) return `<div class="lockbar"><span class="muted">Your teacher will unlock this activity.</span></div>`;
  return `<div class="lockbar">${extra}<button class="lock">${label}</button></div>`;
}
function feedback(m, good = 'Correct!', bad = 'Not quite – check the answer shown.') {
  if (!m) return '';
  return `<div class="feedback ${m.correct ? 'ok' : 'bad'}">${m.correct ? good : bad}</div>`;
}
function head(s) {
  return `<h2 class="screen-title">${esc(s.title)}</h2>`;
}
const disabled = ctx => (ctx.role !== 'student' || !ctx.canAnswer || ctx.locked ? 'disabled' : '');

/* ------------------------------------------------------------------ renderers */
const R = {};

R.slide = (el, s) => {
  el.innerHTML = `${head(s)}<div class="slide-body">${fmt(s.body)}</div>`;
};

R.reveal = (el, s) => {
  el.innerHTML = `${head(s)}${s.intro ? `<p>${fmt(s.intro)}</p>` : ''}
    <div class="reveal-cards">${s.cards.map((c, i) => `<button class="rcard" data-i="${i}"><span class="front">${esc(c.front)}</span><span class="back">${esc(c.back)}</span><span class="hint">Click to reveal</span></button>`).join('')}</div>`;
  el.querySelectorAll('.rcard').forEach(b => b.onclick = () => b.classList.toggle('flipped'));
};

R.quick = (el, s, ctx) => {
  let v = ctx.value ?? null;
  const draw = () => {
    const m = mark(s, v, ctx.key);
    el.innerHTML = `${head(s)}<p class="q">${fmt(s.question)}</p>
      <div class="options">${s.options.map((o, i) => {
        const cls = ['opt', v === i ? 'on' : '', ctx.key != null && i === ctx.key ? 'right' : '', ctx.key != null && v === i && i !== ctx.key ? 'wrong' : ''].join(' ');
        return `<button class="${cls}" data-i="${i}" ${disabled(ctx)}><b>${LETTERS[i]}</b> ${esc(o)}</button>`;
      }).join('')}</div>
      ${ctx.role === 'student' && ctx.locked ? feedback(m) : ''}${lockBar(ctx)}`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => { v = +b.dataset.i; ctx.save(v, false); draw(); });
    const lk = el.querySelector('.lock'); if (lk) lk.onclick = () => { if (v == null) { lk.textContent = 'Choose an answer first'; return; } ctx.save(v, true); };
  };
  draw();
};

R.sort = (el, s, ctx) => {
  const v = Array.isArray(ctx.value) ? ctx.value.slice() : s.items.map(() => null);
  let sel = null;
  const draw = () => {
    const m = mark(s, v, ctx.key);
    const chip = i => {
      const st = m && m.parts ? (m.parts[i] ? 'right' : 'wrong') : '';
      return `<button class="chip ${sel === i ? 'sel' : ''} ${st}" data-i="${i}" draggable="${!disabled(ctx)}" ${disabled(ctx)}>${esc(s.items[i])}</button>`;
    };
    el.innerHTML = `${head(s)}<p class="muted">${esc(s.instructions || 'Put each item in the right group.')}</p>
      <div class="pool" data-b="-1">${s.items.map((_, i) => (v[i] == null ? chip(i) : '')).join('') || '<span class="muted small">All placed.</span>'}</div>
      <div class="buckets">${s.buckets.map((b, bi) => `<div class="bucket" data-b="${bi}"><h3>${esc(b)}</h3>${s.items.map((_, i) => (v[i] === bi ? chip(i) : '')).join('')}</div>`).join('')}</div>
      ${ctx.role === 'student' && ctx.locked ? feedback(m, 'All correct!', 'Some are in the wrong group – the red ones.') : ''}
      ${ctx.role !== 'student' && ctx.key != null ? `<p class="muted small">Answers: ${s.items.map((it, i) => `${esc(it)} → <b>${esc(s.buckets[ctx.key[i]].split(' – ')[0])}</b>`).join(' · ')}</p>` : ''}
      ${lockBar(ctx, 'Lock in answer')}`;
    if (disabled(ctx)) return;
    const place = (i, b) => { v[i] = b < 0 ? null : b; sel = null; ctx.save(v, false); draw(); };
    el.querySelectorAll('.chip').forEach(c => {
      c.onclick = e => { e.stopPropagation(); const i = +c.dataset.i; sel = sel === i ? null : i; draw(); };
      c.ondragstart = e => e.dataTransfer.setData('text/plain', c.dataset.i);
    });
    el.querySelectorAll('.bucket, .pool').forEach(z => {
      z.onclick = () => { if (sel != null) place(sel, +z.dataset.b); };
      z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
      z.ondragleave = () => z.classList.remove('over');
      z.ondrop = e => { e.preventDefault(); place(+e.dataTransfer.getData('text/plain'), +z.dataset.b); };
    });
    const lk = el.querySelector('.lock');
    if (lk) lk.onclick = () => { if (v.some(x => x == null)) { lk.textContent = 'Place every item first'; return; } ctx.save(v, true); };
  };
  draw();
};

R.order = (el, s, ctx) => {
  let v = Array.isArray(ctx.value) && ctx.value.length === s.items.length ? ctx.value.slice() : s.items.map((_, i) => i);
  const draw = () => {
    const m = mark(s, v, ctx.key);
    el.innerHTML = `${head(s)}<p class="muted">${esc(s.instructions || 'Put these in order.')}</p>
      <ol class="orderlist">${v.map((it, pos) => `<li class="${m && m.parts ? (m.parts[pos] ? 'right' : 'wrong') : ''}"><span>${esc(s.items[it])}</span>
        <span class="ob"><button class="small ghost" data-up="${pos}" ${disabled(ctx) || (pos === 0 ? 'disabled' : '')}>▲</button><button class="small ghost" data-dn="${pos}" ${disabled(ctx) || (pos === v.length - 1 ? 'disabled' : '')}>▼</button></span></li>`).join('')}</ol>
      ${ctx.role !== 'student' && ctx.key != null ? `<p class="muted small">Correct order: ${ctx.key.map((k, i) => `${i + 1}. ${esc(s.items[k])}`).join(' · ')}</p>` : ''}
      ${ctx.role === 'student' && ctx.locked ? feedback(m, 'Right order!', 'Not quite – the red steps are in the wrong place.') : ''}${lockBar(ctx)}`;
    const swap = (a, b) => { [v[a], v[b]] = [v[b], v[a]]; ctx.save(v, false); draw(); };
    el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
    el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
    const lk = el.querySelector('.lock'); if (lk) lk.onclick = () => ctx.save(v, true);
  };
  draw();
};

const SCENES = {
  cafe: `<svg class="scene-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
    <line x1="8" y1="30" x2="90" y2="30" stroke="#2b4a6b" stroke-width="0.8" stroke-dasharray="2 1.5"/></svg>`,
};
R.spot = (el, s, ctx) => {
  const v = new Set(Array.isArray(ctx.value) ? ctx.value : []);
  const draw = () => {
    const key = ctx.key ? new Set(ctx.key) : null;
    el.innerHTML = `${head(s)}<p>${esc(s.instructions)}</p>
      <div class="scene">${SCENES[s.scene] || ''}${s.spots.map(p => {
        const cls = ['spotb', v.has(p.id) ? 'on' : '', key && key.has(p.id) ? 'right' : '', key && v.has(p.id) && !key.has(p.id) ? 'wrong' : ''].join(' ');
        return `<button class="${cls}" data-id="${p.id}" style="left:${p.x}%;top:${p.y}%" ${disabled(ctx)}>${esc(p.label)}</button>`;
      }).join('')}</div>
      ${ctx.role === 'student' ? `<p class="muted small">${v.size} selected</p>` : ''}
      ${ctx.role === 'student' && ctx.locked ? feedback(mark(s, [...v], ctx.key), s.good || 'You found them all!', s.bad || (s.scene === 'cafe' ? 'Not quite – the green ones are the places someone could read it.' : 'Not quite – the green ones are the right answers.')) : ''}
      ${lockBar(ctx)}`;
    el.querySelectorAll('.spotb').forEach(b => b.onclick = () => { const id = b.dataset.id; v.has(id) ? v.delete(id) : v.add(id); ctx.save([...v], false); draw(); });
    const lk = el.querySelector('.lock'); if (lk) lk.onclick = () => ctx.save([...v], true);
  };
  draw();
};

R.path = (el, s, ctx) => {
  let trail = Array.isArray(ctx.value) ? ctx.value.slice() : [s.start];
  if (!trail.length || !s.nodes[trail[0]]) trail = [s.start];
  let done = !!ctx.locked;
  const draw = () => {
    const node = s.nodes[trail[trail.length - 1]];
    const canPick = ctx.role === 'student' ? ctx.canAnswer : true;
    el.innerHTML = `${head(s)}
      <div class="path-trail">${trail.slice(0, -1).map(id => `<div class="pt">${esc(s.nodes[id].text)}</div>`).join('')}</div>
      <div class="path-node ${node.end || ''}"><p>${esc(node.text)}</p>
        ${node.choices ? `<div class="options">${node.choices.map((c, i) => `<button class="opt" data-i="${i}" ${canPick ? '' : 'disabled'}>${esc(c.label)}</button>`).join('')}</div>`
          : `<p class="path-end">${node.end === 'good' ? '✔ Good outcome' : node.end === 'ok' ? '◐ Better, not best' : '✖ Poor outcome'}</p>
             <button class="ghost" id="again" ${canPick ? '' : 'disabled'}>Try another path</button>
             ${ctx.role === 'student' && done ? '<p class="muted small">Your first path has been sent to your teacher. Explore the others as much as you like.</p>' : ''}`}</div>
      ${ctx.role === 'student' && !ctx.canAnswer ? '<p class="muted">Your teacher will unlock this activity.</p>' : ''}`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      trail.push(node.choices[+b.dataset.i].to);
      // The first path a student finishes is saved for the teacher; after that they can explore the others freely.
      if (ctx.role === 'student' && !ctx.locked && !done) { done = !!s.nodes[trail[trail.length - 1]].end; ctx.save(trail, done); }
      draw();
    });
    const again = el.querySelector('#again'); if (again) again.onclick = () => { trail = [s.start]; draw(); };
  };
  draw();
};

R.tps = (el, s, ctx) => {
  const v = { think: '', pair: '', partner: '', ...(ctx.value || {}) };
  const ro = ctx.role !== 'student' || !ctx.canAnswer || ctx.locked;
  el.innerHTML = `${head(s)}<p class="q">${fmt(s.prompt)}</p>
    ${ctx.spotlight ? `<div class="spotlight"><span class="muted small">On the board</span><div>${esc(ctx.spotlight)}</div></div>` : ''}
    ${ctx.role === 'student' ? `
    <div class="tps"><div><h3>1 · Think</h3><p class="muted small">On your own. Only you see this.</p>
        <textarea id="think" rows="3" maxlength="400" ${ro ? 'disabled' : ''}>${esc(v.think)}</textarea></div>
      <div><h3>2 · Pair</h3><p class="muted small">Agree on one answer. Only one of you sends it.</p>
        <textarea id="pair" rows="3" maxlength="400" ${ro ? 'disabled' : ''}>${esc(v.pair)}</textarea>
        <label>Your partner's alias</label><input id="partner" type="text" maxlength="24" value="${esc(v.partner)}" ${ro ? 'disabled' : ''}></div></div>
    <p class="muted small">3 · Share: your teacher may show some pair answers on the board (without names).</p>
    ${lockBar(ctx, 'Send our pair answer')}` : `<div class="tps-phases"><span>1 · Think – on your own</span><span>2 · Pair – agree on one answer</span><span>3 · Share</span></div>`}`;
  if (ro) return;
  const grab = () => ({ think: el.querySelector('#think').value.slice(0, 400), pair: el.querySelector('#pair').value.slice(0, 400), partner: el.querySelector('#partner').value.slice(0, 24) });
  el.querySelectorAll('textarea, input').forEach(t => t.onchange = () => ctx.save(grab(), false));
  el.querySelector('.lock').onclick = e => { const g = grab(); if (g.pair.trim().length < 3) { e.target.textContent = 'Write your pair answer first'; return; } ctx.save(g, true); };
};

R.notes = (el, s, ctx) => {
  const v = Array.isArray(ctx.value) ? ctx.value.slice() : s.blanks.map(() => '');
  const m = mark(s, v, ctx.key);
  const ro = ctx.role !== 'student' || !ctx.canAnswer || ctx.locked;
  el.innerHTML = `${head(s)}<p class="muted">${esc(s.instructions || '')}</p>
    <ol class="blanks">${s.blanks.map((b, i) => {
      const [pre, post] = b.text.split('___');
      const st = m && m.parts ? (m.parts[i] ? 'right' : 'wrong') : '';
      const ans = ctx.key != null && (ctx.role !== 'student' || ctx.locked) ? ` <span class="ans">${esc(ctx.key[i][0])}</span>` : '';
      return `<li class="${st}"><span class="tag">${esc(b.tag)}</span> ${esc(pre)}<input type="text" data-i="${i}" maxlength="40" value="${esc(v[i] || '')}" ${ro ? 'disabled' : ''}>${esc(post || '')}${ans}</li>`;
    }).join('')}</ol>
    ${ctx.role === 'student' && ctx.locked ? feedback(m, 'All correct!', 'Check the red ones against your OneNote.') : ''}${lockBar(ctx, 'Check my notes')}`;
  if (ro) return;
  const grab = () => [...el.querySelectorAll('input[data-i]')].map(i => i.value.slice(0, 40));
  el.querySelectorAll('input[data-i]').forEach(i => i.onchange = () => ctx.save(grab(), false));
  el.querySelector('.lock').onclick = () => ctx.save(grab(), true);
};

R.exit = (el, s, ctx) => {
  const v = { a: s.prompts.map(() => ''), c: null, ...(ctx.value || {}) };
  const ro = ctx.role !== 'student' || !ctx.canAnswer || ctx.locked;
  el.innerHTML = `${head(s)}${s.prompts.map((p, i) => `<label>${i + 1}. ${esc(p)}</label>
      ${ctx.role === 'student' ? `<textarea data-i="${i}" rows="2" maxlength="300" ${ro ? 'disabled' : ''}>${esc(v.a[i] || '')}</textarea>` : ''}`).join('')}
    ${ctx.role === 'student' ? `<label>How confident do you feel about today's lesson?</label>
    <div class="conf">${['Not yet', 'A bit', 'Mostly', 'I could teach it'].map((t, i) => `<button class="toggle ${v.c === i + 1 ? 'on' : ''}" data-c="${i + 1}" ${ro ? 'disabled' : ''}>${i + 1} · ${t}</button>`).join('')}</div>
    ${lockBar(ctx, 'Hand in exit ticket')}` : ''}`;
  if (ro) return;
  const grab = () => ({ a: [...el.querySelectorAll('textarea[data-i]')].map(t => t.value.slice(0, 300)), c: v.c });
  el.querySelectorAll('textarea').forEach(t => t.onchange = () => ctx.save(grab(), false));
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    v.c = +b.dataset.c; el.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); ctx.save(grab(), false);
  });
  el.querySelector('.lock').onclick = () => { const g = grab(); if (g.a.some(a => a.trim().length < 2) || !g.c) { el.querySelector('.lock').textContent = 'Answer every question first'; return; } ctx.save(g, true); };
};

// Games that run in their own page (games/<kind>/). s.game names the game; the live game is { kind, code }.
export const GAMES = {
  'packet-puzzle': { name: 'Packet Puzzle', solo: 'The solo version runs on your own device, one round at a time.' },
  'phish-or-legit': { name: 'Phish or Legit', solo: 'The solo version gives you 15 messages on your own device. Nothing is saved.' },
  'xor-vault': { name: 'XOR Vault', dir: 'race', solo: 'The solo version opens all six vaults on your own device. Nothing is saved.' },
  'code-breakers': { name: 'Code Breakers', dir: 'race', solo: 'The solo version gives you all four intercepts on your own device. Nothing is saved.' },
};
R.game = (el, s, ctx) => {
  const kind = s.game || 'packet-puzzle', info = GAMES[kind];
  // A game started on another screen (a different game) doesn't count here.
  const g = ctx.game && (ctx.game.kind || 'packet-puzzle') === kind ? ctx.game : null;
  const here = encodeURIComponent(location.pathname.split('/').pop() + location.search);  // the lesson page, for the game's Back button
  const url = (page, q) => { const u = ctx.link(`games/${info.dir || kind}/` + page); return u + (u.includes('?') ? '&' : '?') + q + (info.dir && q === 'solo' ? '&kind=' + kind : '') + '&back=' + here; };
  let action = '';
  if (ctx.role === 'teacher') {
    action = g && g.code
      ? `<div class="game-code">Game code <b>${esc(g.code)}</b></div><a class="btn" href="${url('teacher.html', 'code=' + esc(g.code))}" target="_blank">Open game dashboard</a>`
      : `<button id="startGame">Start ${esc(info.name)} game</button>`;
  } else if (ctx.role === 'student') {
    action = g && g.code
      ? `<a class="btn" href="${url('index.html', 'code=' + esc(g.code))}" target="_blank">Open ${esc(info.name)} (game ${esc(g.code)})</a>`
      : ctx.live ? '<p class="muted">Your teacher will start the game.</p>'
        : `<a class="btn" href="${url('index.html', 'solo')}" target="_blank">Play the solo version</a>
           <p class="muted small">Missed the class game? ${esc(info.solo)}</p>`;
  } else if (g && g.code) {
    action = `<div class="game-code">Game code <b>${esc(g.code)}</b></div>`;
  }
  el.innerHTML = `${head(s)}<ol class="steps">${s.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    ${s.watch ? `<div class="watch"><b>Watch for:</b> ${esc(s.watch)}</div>` : ''}<div class="game-action">${action}</div>`;
  const b = el.querySelector('#startGame'); if (b) b.onclick = () => ctx.startGame(kind);
};

/* ---------- simulators ---------- */
// In-lesson games (see minigames.js).
R.play = (el, s, ctx) => (PLAYS[s.play] || R.slide)(el, s, ctx);

const SIMS = {};
SIMS.none = () => {}; // text-answer tasks that need no simulator
SIMS.caesar = (el, s, ctx) => {
  const box = document.createElement('div');
  el.appendChild(box);
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let shift = s.shift ?? 3;
  const enc = (t, k) => t.toUpperCase().replace(/[A-Z]/g, c => A[(A.indexOf(c) + k + 26) % 26]);
  box.innerHTML = `<div class="sim caesar">
      ${s.fixed ? `<p><b>Shift: ${shift}</b></p>` : `<label>Shift: <b id="sv">${shift}</b></label><input type="range" id="shift" min="1" max="25" value="${shift}">`}
      <table class="rot-table"><tr>${[...A].map(c => `<td>${c}</td>`).join('')}</tr><tr id="shifted"></tr></table>
      <label>Type a message</label><input type="text" id="msg" maxlength="60" value="HELLO">
      <div class="sim-out">Encoded: <b id="out"></b></div></div>`;
  const upd = () => {
    box.querySelector('#shifted').innerHTML = [...A].map(c => `<td>${enc(c, shift)}</td>`).join('');
    box.querySelector('#out').textContent = enc(box.querySelector('#msg').value, shift);
  };
  box.querySelector('#msg').oninput = upd;
  const sl = box.querySelector('#shift'); if (sl) sl.oninput = () => { shift = +sl.value; box.querySelector('#sv').textContent = shift; upd(); };
  upd();
};
SIMS.xor = (el) => {
  const box = document.createElement('div'); el.appendChild(box);
  let key = [0, 0, 0, 0, 1, 1, 1, 1];
  box.innerHTML = `<div class="sim xor"><label>Letter</label><input type="text" id="ch" maxlength="1" value="C" style="width:80px">
    <table class="bits"><tr><th>Letter</th><td id="b1" colspan="8"></td><th>Number</th></tr><tr id="r1"></tr><tr id="rk"></tr><tr id="rr"></tr></table>
    <p class="muted small">Click a key bit to flip it. Same bits → 0, different bits → 1.</p></div>`;
  const bits = n => n.toString(2).padStart(8, '0').split('').map(Number);
  const upd = () => {
    const c = (box.querySelector('#ch').value || 'A').toUpperCase().charCodeAt(0) & 255;
    const kb = parseInt(key.join(''), 2), r = c ^ kb;
    const row = (lbl, arr, n, ch, isKey) => `<th>${lbl}</th>${arr.map((b, i) => `<td class="bit ${b ? 'one' : ''}" ${isKey ? `data-k="${i}"` : ''}>${b}</td>`).join('')}<td>${n}${ch ? ' = ' + esc(ch) : ''}</td>`;
    box.querySelector('#b1').textContent = '';
    box.querySelector('#r1').innerHTML = row('Letter', bits(c), c, String.fromCharCode(c));
    box.querySelector('#rk').innerHTML = row('Key', key, kb, '', true);
    box.querySelector('#rr').innerHTML = row('XOR', bits(r), r, r >= 32 && r < 127 ? String.fromCharCode(r) : '');
    box.querySelectorAll('[data-k]').forEach(t => t.onclick = () => { key[+t.dataset.k] ^= 1; upd(); });
  };
  box.querySelector('#ch').oninput = upd; upd();
};
SIMS.crack = (el) => {
  const box = document.createElement('div'); el.appendChild(box);
  box.innerHTML = `<div class="sim crack"><label>Password length: <b id="lv">8</b></label><input type="range" id="len" min="4" max="20" value="8">
    <div class="counts">${[['lower', 'a–z', 26, true], ['upper', 'A–Z', 26, false], ['digits', '0–9', 10, false], ['symbols', '!@#…', 32, false]]
      .map(([id, t, n, on]) => `<label class="check"><input type="checkbox" data-n="${n}" ${on ? 'checked' : ''}> ${t}</label>`).join('')}</div>
    <div class="sim-out">Possible passwords: <b id="combos"></b><br>Time to try them all at 10 billion guesses a second: <b id="time"></b></div></div>`;
  const human = sec => {
    const u = [['years', 31557600], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];
    if (sec < 1) return 'less than a second';
    for (const [n, s] of u) if (sec >= s) { const v = sec / s; return (v > 1e6 ? v.toExponential(1) : Math.round(v).toLocaleString('en-AU')) + ' ' + n; }
    return '';
  };
  const upd = () => {
    const len = +box.querySelector('#len').value; box.querySelector('#lv').textContent = len;
    const pool = [...box.querySelectorAll('[data-n]')].filter(c => c.checked).reduce((a, c) => a + +c.dataset.n, 0) || 26;
    const combos = Math.pow(pool, len);
    box.querySelector('#combos').textContent = combos > 1e12 ? combos.toExponential(2) : Math.round(combos).toLocaleString('en-AU');
    box.querySelector('#time').textContent = human(combos / 1e10);
  };
  box.querySelectorAll('input').forEach(i => i.oninput = upd); upd();
};
SIMS.packets = (el) => {
  const box = document.createElement('div'); el.appendChild(box);
  const NODES = { S: [6, 50], A: [36, 22], B: [36, 78], C: [66, 22], D: [66, 78], R: [94, 50] };
  const L = (a, b) => `<line x1="${NODES[a][0]}%" y1="${NODES[a][1]}%" x2="${NODES[b][0]}%" y2="${NODES[b][1]}%" stroke="#2b4a6b" stroke-width="3"/>`;
  box.innerHTML = `<div class="sim packets-sim">
    <div class="row" style="gap:10px;align-items:flex-end"><div class="col"><label>Message</label><input type="text" id="pm" maxlength="40" value="MEET AT THE OLD BRIDGE AT NOON"></div>
      <label class="check" style="flex:0 0 auto"><input type="checkbox" id="busy"> Busy router</label><button id="send" style="flex:0 0 auto">Send</button></div>
    <div class="net" id="net" style="margin-top:12px"><svg>${L('S', 'A')}${L('S', 'B')}${L('A', 'C')}${L('B', 'D')}${L('A', 'D')}${L('B', 'C')}${L('C', 'R')}${L('D', 'R')}</svg>
      ${Object.entries(NODES).map(([k, [x, y]]) => `<div class="node ${k === 'S' || k === 'R' ? 'end' : ''}" style="left:${x}%;top:${y}%">${k === 'S' ? 'Sender' : k === 'R' ? 'Receiver' : 'Router ' + k}</div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><div class="col"><h3>Arrived (in arrival order)</h3><div class="packets small-packets" id="arr"></div></div>
      <div class="col"><h3>Receiver</h3><div id="rx" class="muted">Waiting…</div></div></div></div>`;
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; box.querySelectorAll('.pkt').forEach(p => p.remove()); };
  const send = () => {
    clear();
    const words = box.querySelector('#pm').value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    const n = Math.min(4, words.length);
    const parts = Array.from({ length: n }, (_, i) => words.slice(Math.round(i * words.length / n), Math.round((i + 1) * words.length / n)).join(' '));
    const lost = box.querySelector('#busy').checked && n > 1 ? 2 + Math.floor(Math.random() * (n - 1)) : -1;
    const arrived = [];
    const arr = box.querySelector('#arr'), rx = box.querySelector('#rx');
    arr.innerHTML = ''; rx.textContent = 'Packets in transit…';
    const net = box.querySelector('#net');
    const finish = () => {
      const got = arrived.slice().sort((a, b) => a - b);
      const missing = parts.map((_, i) => i + 1).filter(k => !got.includes(k));
      rx.innerHTML = `<p>Put back in order by packet number: <b>${got.map(k => esc(parts[k - 1])).join(' ')}</b>${missing.length ? ' <b class="t-red">[ … ]</b>' : ''}</p>
        <p>ACKs sent: ${got.map(k => 'ACK ' + k).join(', ')}</p>
        ${missing.length ? `<p class="t-red"><b>No ACK for packet ${missing.join(', ')} → TCP resends it.</b></p><button class="small" id="resend">Resend packet ${missing.join(', ')}</button>` : '<p class="t-green"><b>Every packet arrived – message complete.</b></p>'}`;
      const rs = rx.querySelector('#resend'); if (rs) rs.onclick = () => { missing.forEach(k => fly(k, 0, 1500, false)); };
    };
    const fly = (k, delay, dur, drop) => {
      const path = ['S', Math.random() < .5 ? 'A' : 'B', Math.random() < .5 ? 'C' : 'D', 'R'];
      const p = document.createElement('div'); p.className = 'pkt'; p.textContent = k;
      const at = i => NODES[path[i]];
      p.style.left = at(0)[0] + '%'; p.style.top = at(0)[1] + '%';
      timers.push(setTimeout(() => {
        net.appendChild(p);
        const stepT = dur / 3;
        [1, 2, 3].forEach(i => timers.push(setTimeout(() => {
          if (drop && i === 3) { p.classList.add('lost'); p.textContent = '✖'; return; }
          p.style.transition = `left ${stepT}ms linear, top ${stepT}ms linear`;
          p.style.left = at(i)[0] + '%'; p.style.top = at(i)[1] + '%';
        }, (i - 1) * stepT + 20)));
        timers.push(setTimeout(() => {
          if (drop) { p.remove(); return; }
          p.remove(); arrived.push(k);
          arr.insertAdjacentHTML('beforeend', `<div class="packet"><div class="hdr"><b>Packet ${k} of ${n}</b><br>From 192.0.2.5 → 203.0.113.7</div><div class="data">${esc(parts[k - 1])}</div></div>`);
          if (arrived.length === parts.length) finish();
        }, dur + 60));
      }, delay));
    };
    parts.forEach((_, i) => fly(i + 1, Math.random() * 1800, 1800 + Math.random() * 1600, i + 1 === lost));
    timers.push(setTimeout(finish, 5600));
  };
  box.querySelector('#send').onclick = send;
  return clear;
};
R.sim = (el, s, ctx) => {
  el.innerHTML = `${head(s)}${s.intro ? `<div class="intro">${fmt(s.intro)}</div>` : ''}<div class="simhost"></div>`;
  const lock = ctx.role === 'student' && ctx.simLock && ctx.simLock.sims.includes(s.sim);
  if (lock) el.querySelector('.simhost').innerHTML = `<div class="feedback info">🔒 This tool is locked ${esc(ctx.simLock.why || 'for now')}. Work it out by hand: write out the alphabet and count along.</div>`;
  const cleanup = lock ? null : (SIMS[s.sim] || (() => {}))(el.querySelector('.simhost'), s, ctx);
  if (s.task) {
    const t = document.createElement('div'); t.className = 'sim-task';
    const ro = ctx.role !== 'student' || !ctx.canAnswer || ctx.locked;
    const m = mark(s, ctx.value, ctx.key);
    t.innerHTML = `<h3>Your turn</h3><p>${esc(s.task.prompt)}</p>
      ${ctx.role === 'student' ? `<input type="text" id="taskAns" maxlength="60" value="${esc(ctx.value || '')}" ${ro ? 'disabled' : ''}>` : ''}
      ${ctx.key != null && ctx.role !== 'student' ? `<p>Answer: <b>${esc(ctx.key[0])}</b></p>` : ''}
      ${ctx.role === 'student' && ctx.locked ? feedback(m) : ''}${lockBar(ctx, 'Check answer')}`;
    el.appendChild(t);
    if (!ro) {
      const inp = t.querySelector('#taskAns');
      inp.onchange = () => ctx.save(inp.value.slice(0, 60), false);
      t.querySelector('.lock').onclick = e => { if (!inp.value.trim()) { e.target.textContent = 'Type an answer first'; return; } ctx.save(inp.value.slice(0, 60), true); };
    }
  }
  return cleanup;
};

export function renderScreen(el, s, ctx) {
  [...el.classList].filter(c => c.startsWith('screen-')).forEach(c => el.classList.remove(c));
  el.classList.add('screen', 'screen-' + s.type);
  const fn = R[s.type] || R.slide;
  const tag = s.note ? `<span class="onenote">📓 Notes ${esc(s.note)}</span>` : '';
  const meta = s.group || s.minutes ? `<div class="activity-meta">${[TYPE_NAMES[s.type], s.group, s.minutes ? s.minutes + ' min' : ''].filter(Boolean).map(esc).join(' · ')}</div>` : '';
  const holder = document.createElement('div');
  el.innerHTML = tag + meta;
  el.appendChild(holder);
  const cleanup = fn(holder, s, ctx);
  return typeof cleanup === 'function' ? cleanup : () => {};
}

/* ------------------------------------------------------------------ teacher summaries */
// results = { uid: { v, locked } } for one screen; names = { uid: alias }
export function summarise(s, results, key, names = {}) {
  const rows = Object.entries(results || {}).filter(([, r]) => r && r.v !== undefined);
  const locked = rows.filter(([, r]) => r.locked);
  const n = locked.length;
  const nm = uid => esc(names[uid] || 'Student');
  if (!rows.length) return '<p class="muted small">No answers yet.</p>';
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const count = `<p class="muted small">${n} locked in · ${rows.length - n} still working</p>`;
  switch (s.type) {
    case 'quick': {
      const c = s.options.map((_, i) => locked.filter(([, r]) => r.v === i).length);
      const max = Math.max(1, ...c);
      return `<p class="small">${esc(s.question)}</p>${s.options.map((o, i) => `<div class="bar-row"><b>${LETTERS[i]}</b>
        <div class="bar"><div style="width:${(100 * c[i]) / max}%" class="${key === i ? 'good' : ''}"></div></div><span>${c[i]}</span></div>`).join('')}
        ${key != null ? `<p class="muted small">${LETTERS[key]} = ${esc(s.options[key])} ✔ · ${pct(c[key], n)}% correct</p>` : '<p class="muted small">Answer key not loaded.</p>'}${count}`;
    }
    case 'sort': case 'order': case 'notes': case 'spot': case 'sim': {
      const marks = locked.map(([, r]) => mark(s, r.v, key)).filter(Boolean);
      const right = marks.filter(m => m.correct).length;
      let detail = '';
      if (s.type === 'sort' && key) detail = s.items.map((it, i) => `<div class="bar-row"><span class="lbl">${esc(it)}</span><div class="bar"><div class="good" style="width:${pct(marks.filter(m => m.parts[i]).length, marks.length)}%"></div></div><span>${pct(marks.filter(m => m.parts[i]).length, marks.length)}%</span></div>`).join('');
      if (s.type === 'notes' && key) detail = s.blanks.map((b, i) => `<div class="bar-row"><span class="lbl">${esc(b.tag)} · ${esc(key[i][0])}</span><div class="bar"><div class="good" style="width:${pct(marks.filter(m => m.parts[i]).length, marks.length)}%"></div></div><span>${pct(marks.filter(m => m.parts[i]).length, marks.length)}%</span></div>`).join('');
      if (s.type === 'spot') detail = s.spots.map(p => { const k = locked.filter(([, r]) => (r.v || []).includes(p.id)).length; return `<div class="bar-row"><span class="lbl">${esc(p.label)}${key && key.includes(p.id) ? ' ✔' : ''}</span><div class="bar"><div class="${key && key.includes(p.id) ? 'good' : ''}" style="width:${pct(k, n)}%"></div></div><span>${k}</span></div>`; }).join('');
      if (s.type === 'sim') detail = locked.map(([uid, r]) => `<div class="small">${nm(uid)}: <b>${esc(r.v)}</b></div>`).join('');
      return `${key != null ? `<p><b>${pct(right, n)}%</b> fully correct (${right} of ${n})</p>` : '<p class="muted small">Answer key not loaded.</p>'}${detail}${count}`;
    }
    case 'play':
      return rows.map(([uid, r]) => `<div class="small">${nm(uid)}: <b>${esc(playSummary(s, r.v))}</b>${r.locked ? ' ✔' : ''}</div>`).join('') + count;
    case 'path': {
      const ends = {}; rows.forEach(([, r]) => { const last = (r.v || []).slice(-1)[0]; const e = s.nodes[last] && s.nodes[last].end; if (e) ends[e] = (ends[e] || 0) + 1; });
      return `<p class="small">Good ${ends.good || 0} · Better ${ends.ok || 0} · Poor ${ends.bad || 0}</p>${count}`;
    }
    case 'tps':
      return locked.map(([uid, r]) => `<div class="tps-ans"><div class="small muted">${nm(uid)}${r.v.partner ? ' + ' + esc(r.v.partner) : ''}</div>
        <div>${esc(r.v.pair)}</div><button class="small ghost" data-spot="${esc(uid)}">Show on board</button></div>`).join('') + count;
    case 'exit': {
      const conf = [1, 2, 3, 4].map(c => locked.filter(([, r]) => r.v.c === c).length);
      return `<p class="small">Confidence: ${conf.map((c, i) => `${i + 1}: <b>${c}</b>`).join(' · ')}</p>` +
        locked.map(([uid, r]) => `<details class="small"><summary>${nm(uid)} · confidence ${r.v.c || '–'}</summary>${(r.v.a || []).map((a, i) => `<p><b>${i + 1}.</b> ${esc(a)}</p>`).join('')}</details>`).join('') + count;
    }
    default: return '';
  }
}

export { plain };
