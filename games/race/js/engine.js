// Shared parts of the race games: answer checking, scoring, the leaderboard and the puzzle helpers (XOR, Caesar, substitution).
import { PACKS } from './packs.js';
export { PACKS };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cleanName = s => String(s || '').replace(/[^\w .'-]/g, '').trim().slice(0, 24);
export const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const fmtTime = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Answers are checked against a SHA-256 fingerprint, so the page never holds the plain answer.
export async function checkAnswer(kind, p, guess) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${kind}:${p.id}:${norm(guess)}`));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') === p.hash;
}

/* ------------------------------------------------------------------ scoring */
// 100 points a puzzle. 'all' mode (everything open at once): +50 / +30 / +20 for the first three to solve each puzzle.
// 'rounds' mode (teacher releases one at a time): a speed bonus from +100 down to 0 over the 10 minutes after release.
export const BASE = 100, RANK_BONUS = [50, 30, 20];
export function scores(kind, game, players) {
  const pack = PACKS[kind], rel = (game && game.released) || {};
  const rows = Object.entries(players || {}).map(([uid, p]) => ({ uid, name: p.name || '?', solved: p.solved || {}, tries: p.tries || {}, score: 0, last: 0, n: 0 }));
  pack.puzzles.forEach(z => {
    const got = rows.filter(r => r.solved[z.id]).sort((a, b) => a.solved[z.id] - b.solved[z.id]);
    got.forEach((r, i) => {
      const bonus = pack.mode === 'all' ? (RANK_BONUS[i] || 0) : Math.max(0, 100 - Math.floor((r.solved[z.id] - (rel[z.id] || r.solved[z.id])) / 6000));
      r.score += BASE + bonus; r.n++; r.last = Math.max(r.last, r.solved[z.id]);
    });
  });
  rows.sort((a, b) => b.score - a.score || a.last - b.last || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].score === r.score && rows[i - 1].last === r.last ? rows[i - 1].rank : i + 1; });
  return rows;
}

export function leaderboard(rows, { me = null, top = 10, big = false } = {}) {
  if (!rows.length) return '<p class="muted">No players yet.</p>';
  const shown = rows.slice(0, top), mine = rows.find(r => r.uid === me);
  if (mine && !shown.includes(mine)) shown.push(mine);
  return `<table class="board ${big ? 'big' : ''}">${shown.map(r => `<tr class="${r.uid === me ? 'me' : ''}"><td class="rk">${r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</td>
    <td>${esc(r.name)}</td><td class="n">${r.n} ✔</td><td class="sc">${r.score}</td></tr>`).join('')}</table>`;
}

/* ------------------------------------------------------------------ puzzle helpers */
// Each helper draws into el and keeps its own working (never saved). onFill(text) puts a decoding into the answer box.
const bitsOf = s => s.replace(/\s/g, '').split('').map(Number);
const PLACE = [128, 64, 32, 16, 8, 4, 2, 1];
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function xorTool(el, z, state, onFill) {
  state.res = state.res || z.bytes.map(() => Array(8).fill(null));
  state.key = state.key || (z.key ? bitsOf(z.key) : Array(8).fill(null));
  const free = !z.key;
  const draw = () => {
    const letters = state.res.map(r => r.some(b => b === null) ? null : r.reduce((a, b, i) => a + b * PLACE[i], 0));
    el.innerHTML = `<div class="xor">
      <div class="xrow head"><span class="lab"></span>${PLACE.map(p => `<span class="pv">${p}</span>`).join('')}<span></span></div>
      <div class="xrow key"><span class="lab">Key ${free ? '<small>(click to set)</small>' : ''}</span>${state.key.map((b, i) => `<button class="bit ${free ? 'free' : ''} ${b === null ? 'blank' : ''}" data-k="${i}" ${free ? '' : 'disabled'}>${b ?? '?'}</button>`).join('')}<span></span></div>
      ${z.bytes.map((by, j) => `<div class="xbyte">
        <div class="xrow"><span class="lab">Byte ${j + 1}</span>${bitsOf(by).map(b => `<span class="bit fixed">${b}</span>`).join('')}<span></span></div>
        <div class="xrow res"><span class="lab">XOR =</span>${state.res[j].map((b, i) => `<button class="bit ${b === null ? 'blank' : ''}" data-r="${j}.${i}">${b ?? '·'}</button>`).join('')}
          <span class="out">${letters[j] === null ? '' : `= ${letters[j]} → <b>${letters[j] >= 65 && letters[j] <= 90 ? A[letters[j] - 65] : '?'}</b>`}</span></div></div>`).join('')}
      <p class="small muted">Click a result bit to switch it between 0 and 1. XOR rule: the same bits give 0, different bits give 1.</p>
      <details class="small"><summary>Letter codes</summary><div class="ascii">${[...A].map((c, i) => `<span>${c} = ${65 + i}</span>`).join('')}</div></details>
      ${letters.every(l => l !== null) ? `<button class="small ghost" id="fill">Use these letters</button>` : ''}</div>`;
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const [j, i] = b.dataset.r.split('.').map(Number); state.res[j][i] = state.res[j][i] === 1 ? 0 : 1; draw(); });
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const i = +b.dataset.k; state.key[i] = state.key[i] === 1 ? 0 : 1; draw(); });
    const f = el.querySelector('#fill');
    if (f) f.onclick = () => onFill(letters.map(l => l >= 65 && l <= 90 ? A[l - 65] : '?').join(''));
  };
  draw();
}

function freqChart(text) {
  const n = {}; [...text].forEach(c => { if (/[A-Z]/.test(c)) n[c] = (n[c] || 0) + 1; });
  const max = Math.max(1, ...Object.values(n));
  return `<div class="freq">${[...A].map(c => `<div class="fb ${n[c] === max ? 'top' : ''}" title="${c}: ${n[c] || 0}"><span class="bar" style="height:${((n[c] || 0) / max) * 100}%"></span><span class="fn">${n[c] || ''}</span><span class="fl">${c}</span></div>`).join('')}</div>
    <p class="small muted">How often each letter appears in the intercept. In English the most common letters are E, T, A, O, I and N.</p>`;
}

function caesarTool(el, z, state, onFill) {
  state.shift = state.shift || 0;
  const draw = () => {
    const dec = z.cipher.replace(/[A-Z]/g, c => A[(A.indexOf(c) - state.shift + 26) % 26]);
    el.innerHTML = `<div class="cipher mono">${esc(z.cipher)}</div>${freqChart(z.cipher)}
      <div class="shift"><b>Try a shift back:</b> <button class="small ghost" id="dn">−</button> <span class="sh">${state.shift}</span> <button class="small ghost" id="up">+</button>
      <span class="small muted">(cipher letter ${A[state.shift]} → A)</span></div>
      <div class="decoded mono">${esc(dec)}</div><button class="small ghost" id="fill">Use this decoding</button>`;
    el.querySelector('#dn').onclick = () => { state.shift = (state.shift + 25) % 26; draw(); };
    el.querySelector('#up').onclick = () => { state.shift = (state.shift + 1) % 26; draw(); };
    el.querySelector('#fill').onclick = () => onFill(dec);
  };
  draw();
}

function substTool(el, z, state, onFill) {
  state.map = state.map || { ...(z.givens || {}) };
  const n = {}; [...z.cipher].forEach(c => { if (/[A-Z]/.test(c)) n[c] = (n[c] || 0) + 1; });
  const letters = Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b));
  const decode = () => z.cipher.replace(/[A-Z]/g, c => state.map[c] || '_');
  el.innerHTML = `<div class="cipher mono">${esc(z.cipher)}</div>${freqChart(z.cipher)}
    <p><b>Your key:</b> type the real letter under each cipher letter (most common first).${z.givens ? ' The grey ones are given.' : ''}</p>
    <div class="smap">${letters.map(c => `<label><span>${c}</span><input maxlength="1" data-c="${c}" value="${esc(state.map[c] || '')}" ${z.givens && z.givens[c] ? 'disabled class="given"' : ''}></label>`).join('')}</div>
    <div class="decoded mono" id="dec"></div><button class="small ghost" id="fill">Use this decoding</button>`;
  const show = () => {
    const used = Object.values(state.map).filter(Boolean), dup = used.filter((v, i) => used.indexOf(v) !== i);
    el.querySelector('#dec').innerHTML = esc(decode()).replace(/_/g, '<span class="unk">_</span>');
    el.querySelectorAll('.smap input').forEach(i => i.classList.toggle('dup', !!i.value && dup.includes(i.value)));
  };
  el.querySelectorAll('.smap input:not([disabled])').forEach(i => i.oninput = () => {
    i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ''); state.map[i.dataset.c] = i.value; show();
    if (i.value) { const all = [...el.querySelectorAll('.smap input:not([disabled])')]; const nx = all[all.indexOf(i) + 1]; if (nx) nx.focus(); }
  });
  el.querySelector('#fill').onclick = () => onFill(decode());
  show();
}

export const TOOLS = { xor: xorTool, caesar: caesarTool, subst: substTool };
