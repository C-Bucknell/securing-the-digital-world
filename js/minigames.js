// In-lesson games (screen type 'play', s.play = which game). They run inside a lesson screen, so they work the same
// teacher-led, self-paced and in relief lessons. Each saves a small result (never what a student typed) with ctx.save.
//   crack-clock  – Password Lab: try made-up passwords against the crack clock, with goals to reach
//   crack-order  – Password Lab: put passwords in order from fastest to slowest to crack, with instant feedback
//   stranger     – Stranger Detective: find what a stranger could learn from a fictional student's posts, then fix them
// Instant feedback needs the answers in the page (like Phish or Legit). Password times are worked out live, and the
// Stranger Detective posts carry their own explanations, so there is no separate answer key to protect here.
// No imports, so the password maths can be tested on its own (and reused by the race games).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ------------------------------------------------------------------ password strength (shared) */
// Common passwords and words that a dictionary attack tries first (with capitals, numbers and symbol swaps added).
const WORDS = ['password', 'passw0rd', 'qwerty', 'qwertyuiop', 'asdfgh', 'letmein', 'welcome', 'admin', 'login', 'iloveyou', 'monkey', 'dragon', 'football',
  'footy', 'cricket', 'soccer', 'netball', 'basketball', 'baseball', 'sunshine', 'princess', 'shadow', 'superman', 'batman', 'master', 'hello', 'freedom',
  'whatever', 'trustno1', 'starwars', 'minecraft', 'fortnite', 'roblox', 'pokemon', 'summer', 'winter', 'spring', 'autumn', 'secret', 'tiger', 'puppy',
  'kitten', 'banana', 'chocolate', 'purple', 'orange', 'yellow', 'monday', 'friday', 'flower', 'horse', 'cheese', 'pizza', 'google', 'apple', 'samsung',
  'computer', 'internet', 'school', 'teacher', 'family', 'mother', 'father', 'sister', 'brother', 'love', 'angel', 'star', 'cookie', 'butterfly',
  'melbourne', 'sydney', 'australia', 'aussie', 'kangaroo', 'koala', 'charlie', 'jessica', 'michael', 'daniel', 'oliver', 'abc', 'abcd', 'abcdef'];
const NUMBERS = /^(\d{1,8})$/;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
export const GUESSES_PER_SECOND = 1e10;

function dictionaryHit(pw) {
  if (NUMBERS.test(pw) || /^(.)\1+$/.test(pw)) return true; // 12345678, aaaaaa
  let base = pw.toLowerCase().replace(/[^a-z0-9@$!]+$/, '').replace(/[\d!@#$%^&*?.]+$/, ''); // drop numbers/symbols on the end
  base = base.replace(/[0134578@$!]/g, c => LEET[c] || c);
  return base.length >= 3 && WORDS.some(w => base === w || (base.startsWith(w) && /^\d*$/.test(base.slice(w.length))));
}

// { seconds, pool, classes, dictionary }: the time to try every possible password of this length and character set.
export function crackTime(pw) {
  const classes = { lower: /[a-z]/.test(pw), upper: /[A-Z]/.test(pw), digits: /\d/.test(pw), symbols: /[^a-zA-Z0-9]/.test(pw) };
  const pool = (classes.lower ? 26 : 0) + (classes.upper ? 26 : 0) + (classes.digits ? 10 : 0) + (classes.symbols ? 33 : 0);
  if (!pw) return { seconds: 0, pool: 0, classes, dictionary: false };
  if (dictionaryHit(pw)) return { seconds: 0.001, pool, classes, dictionary: true };
  return { seconds: Math.pow(pool, pw.length) / GUESSES_PER_SECOND, pool, classes, dictionary: false };
}

const YEAR = 31557600;
export function humanTime(sec) {
  if (sec < 1) return 'less than a second';
  if (sec > 1.4e10 * YEAR) return 'longer than the age of the universe';
  const u = [['million years', 1e6 * YEAR], ['thousand years', 1e3 * YEAR], ['years', YEAR], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];
  for (const [n, s] of u) if (sec >= s) { const v = sec / s; return (v >= 1e6 ? v.toExponential(1).replace('e+', ' × 10^') : v >= 100 ? Math.round(v).toLocaleString('en-AU') : v.toFixed(v < 10 ? 1 : 0)) + ' ' + n; }
  return '';
}

// The clock face: the hand sweeps from "instant" to "universe" on a log scale.
const MARKS = [[0, 'instant'], [60, 'a minute'], [86400, 'a day'], [YEAR, 'a year'], [1e3 * YEAR, '1,000 years'], [1e6 * YEAR, 'a million years'], [1.4e10 * YEAR, 'the universe']];
const frac = sec => Math.max(0, Math.min(1, Math.log10(Math.max(1, sec)) / Math.log10(1.4e10 * YEAR)));
function clockSvg(sec) {
  const a = -120 + 240 * frac(sec), rad = d => (d * Math.PI) / 180, R = 80;
  const pt = (d, r) => [100 + r * Math.sin(rad(d)), 100 - r * Math.cos(rad(d))];
  const col = sec < 86400 ? '#e5484d' : sec < 1e3 * YEAR ? '#f5a623' : '#2e7d32';
  const ticks = MARKS.map(([s, l]) => { const d = -120 + 240 * frac(s), [x1, y1] = pt(d, R - 6), [x2, y2] = pt(d, R + 4), [tx, ty] = pt(d, R + 20); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5b6b7f" stroke-width="2"/><text x="${tx}" y="${ty}" font-size="8.5" text-anchor="middle" fill="#5b6b7f">${l}</text>`; }).join('');
  const [hx, hy] = pt(a, R - 12), [s0x, s0y] = pt(-120, R), [s1x, s1y] = pt(a, R);
  return `<svg viewBox="-10 -6 220 170" class="crack-clock" role="img" aria-label="Crack clock">
    <path d="M ${pt(-120, R).join(' ')} A ${R} ${R} 0 1 1 ${pt(120, R).join(' ')}" fill="none" stroke="#e3e8ee" stroke-width="10" stroke-linecap="round"/>
    ${a > -119 ? `<path d="M ${s0x} ${s0y} A ${R} ${R} 0 ${a + 120 > 180 ? 1 : 0} 1 ${s1x} ${s1y}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round"/>` : ''}
    ${ticks}<line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="#0b1f33" stroke-width="4" stroke-linecap="round" class="hand"/><circle cx="100" cy="100" r="7" fill="#0b1f33"/></svg>`;
}

/* ------------------------------------------------------------------ Password Lab: crack clock */
const GOALS = [
  { id: 'year', text: 'Make a password that would take more than a year to crack.', test: (r) => !r.dictionary && r.seconds > YEAR },
  { id: 'dict', text: 'Find one that looks strong (capital, number and symbol) but a dictionary attack cracks instantly.', test: (r) => r.dictionary && r.classes.upper && r.classes.digits && r.classes.symbols },
  { id: 'lower', text: 'Use only lowercase letters and still beat 1,000 years. (Hint: think length, like a passphrase.)', test: (r, pw) => !r.dictionary && /^[a-z ]+$/.test(pw) && r.seconds > 1e3 * YEAR },
  { id: 'million', text: 'Beat a million years.', test: (r) => !r.dictionary && r.seconds > 1e6 * YEAR },
];
function crackClock(el, s, ctx) {
  const got = new Set(Array.isArray(ctx.value?.goals) ? ctx.value.goals : []);
  const can = ctx.role === 'student' ? ctx.canAnswer && !ctx.locked : true;
  el.innerHTML = `<h2 class="screen-title">${esc(s.title)}</h2>${s.intro ? `<p>${s.intro}</p>` : ''}
    <div class="feedback info small">🔒 Never type a real password here. Make one up. Nothing you type is saved or sent anywhere.</div>
    <div class="lab">
      <div class="lab-left">
        <label>Try a made-up password</label>
        <input type="text" id="pw" autocomplete="off" spellcheck="false" maxlength="40" placeholder="e.g. Tiger2012" ${can || ctx.role !== 'student' ? '' : 'disabled'}>
        <div class="lab-facts" id="facts"></div>
        <h3>Goals</h3><ul class="goals">${GOALS.map(g => `<li data-g="${g.id}" class="${got.has(g.id) ? 'done' : ''}">${got.has(g.id) ? '✔' : '○'} ${esc(g.text)}</li>`).join('')}</ul>
        <p class="muted small" id="gcount"></p>
      </div>
      <div class="lab-right"><div id="clock">${clockSvg(0)}</div><div class="lab-time" id="time">Type a password to start the clock.</div></div>
    </div>
    <div id="lock"></div>`;
  const pw = el.querySelector('#pw');
  const drawLock = () => {
    el.querySelector('#gcount').textContent = `${got.size} of ${GOALS.length} goals reached.`;
    const lb = el.querySelector('#lock');
    if (ctx.role !== 'student') { lb.innerHTML = ''; return; }
    lb.innerHTML = ctx.locked ? '<div class="lockbar"><span class="pill ok">Saved ✔</span></div>'
      : !ctx.canAnswer ? '<div class="lockbar"><span class="muted">Your teacher will unlock this activity.</span></div>'
      : `<div class="lockbar"><button class="lock">I'm done – save my goals</button></div>`;
    const b = lb.querySelector('.lock'); if (b) b.onclick = () => ctx.save({ goals: [...got] }, true);
  };
  pw.oninput = () => {
    const v = pw.value, r = crackTime(v);
    el.querySelector('#clock').innerHTML = clockSvg(r.seconds);
    el.querySelector('#time').innerHTML = !v ? 'Type a password to start the clock.'
      : r.dictionary ? '<b class="t-red">Cracked in less than a second</b><br><span class="small">It\'s a common word or pattern, so a dictionary attack tries it first. Swapping letters for symbols (like @ for a) doesn\'t fool it.</span>'
      : `Cracked in <b>${esc(humanTime(r.seconds))}</b><br><span class="small muted">${r.pool} possible characters × ${v.length} characters long = ${Math.pow(r.pool, v.length) > 1e12 ? Math.pow(r.pool, v.length).toExponential(2) : Math.round(Math.pow(r.pool, v.length)).toLocaleString('en-AU')} passwords to try, at 10 billion guesses a second.</span>`;
    el.querySelector('#facts').innerHTML = v ? ['lower:a–z', 'upper:A–Z', 'digits:0–9', 'symbols:!@#…'].map(x => { const [k, l] = x.split(':'); return `<span class="pill ${r.classes[k] ? 'ok' : ''}">${l}</span>`; }).join(' ') + ` <span class="pill">${v.length} long</span>` : '';
    if (ctx.role === 'student' && !can) return;
    let changed = false;
    GOALS.forEach(g => { if (!got.has(g.id) && g.test(r, v)) { got.add(g.id); changed = true; const li = el.querySelector(`[data-g="${g.id}"]`); li.className = 'done just'; li.textContent = '✔ ' + g.text; } });
    if (changed) { drawLock(); if (ctx.role === 'student') ctx.save({ goals: [...got] }, false); }
  };
  drawLock();
}

/* ------------------------------------------------------------------ Password Lab: crack order */
function crackOrder(el, s, ctx) {
  const pws = s.passwords;
  const times = pws.map(p => crackTime(p).seconds);
  const right = pws.map((_, i) => i).sort((a, b) => times[a] - times[b]);
  const saved = ctx.value || {};
  let v = Array.isArray(saved.order) && saved.order.length === pws.length ? saved.order.slice() : pws.map((_, i) => i);
  let tries = saved.tries || 0, done = !!saved.done, last = null;
  const can = ctx.role === 'student' ? ctx.canAnswer && !ctx.locked : false;
  const draw = () => {
    el.innerHTML = `<h2 class="screen-title">${esc(s.title)}</h2><p>${esc(s.instructions || 'Put these passwords in order: fastest to crack at the top, slowest at the bottom.')}</p>
      <ol class="orderlist crack-order">${v.map((it, pos) => `<li class="${done ? 'right' : last ? (last[pos] ? 'right' : 'wrong') : ''}"><span class="mono">${esc(pws[it])}</span>
        ${done || ctx.role !== 'student' ? `<span class="small ${crackTime(pws[it]).dictionary ? 't-red' : ''}">${esc(humanTime(times[it]))}${crackTime(pws[it]).dictionary ? ' (dictionary)' : ''}</span>` : ''}
        <span class="ob"><button class="small ghost" data-up="${pos}" ${!can || done || pos === 0 ? 'disabled' : ''}>▲</button><button class="small ghost" data-dn="${pos}" ${!can || done || pos === v.length - 1 ? 'disabled' : ''}>▼</button></span></li>`).join('')}</ol>
      ${done ? `<div class="feedback ok">Correct${tries > 1 ? ` – in ${tries} tries` : ' first try!'} ${esc(s.good || '')}</div>` : last ? `<div class="feedback bad">${last.filter(Boolean).length} of ${pws.length} in the right place. The red ones need to move.</div>` : ''}
      ${ctx.role === 'student' ? (done || ctx.locked ? '<div class="lockbar"><span class="pill ok">Saved ✔</span></div>' : !ctx.canAnswer ? '<div class="lockbar"><span class="muted">Your teacher will unlock this activity.</span></div>' : '<div class="lockbar"><button class="lock">Check my order</button></div>') : ''}
      ${ctx.role !== 'student' ? `<p class="muted small">Fastest to slowest: ${right.map(i => esc(pws[i])).join(' → ')}</p>` : ''}`;
    const swap = (a, b) => { [v[a], v[b]] = [v[b], v[a]]; last = null; draw(); };
    el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
    el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
    const ck = el.querySelector('.lock');
    if (ck) ck.onclick = () => {
      tries++;
      const same = (a, b) => (a < 1 && b < 1) || a === b; // anything under a second counts as a tie
      last = v.map((it, pos) => same(times[it], times[right[pos]]));
      done = last.every(Boolean);
      ctx.save({ order: v, tries, done }, done);
      draw();
    };
  };
  draw();
}

/* ------------------------------------------------------------------ Stranger Detective */
function stranger(el, s, ctx) {
  const saved = ctx.value || {};
  const res = Array.isArray(saved.rounds) ? saved.rounds.slice() : [];
  let r = Math.min(res.length, s.rounds.length - 1), step = 'find', found = new Set(), wrong = new Set(), fixes = {};
  if (res.length >= s.rounds.length) step = 'end';
  const can = ctx.role === 'student' ? ctx.canAnswer && !ctx.locked : true;
  const save = lock => { if (ctx.role === 'student') ctx.save({ rounds: res }, lock); };
  const draw = () => {
    if (step === 'end') {
      const f = res.reduce((a, x) => a + x.found, 0), t = res.reduce((a, x) => a + x.total, 0), ok = res.reduce((a, x) => a + x.fixed, 0);
      el.innerHTML = `<h2 class="screen-title">${esc(s.title)}</h2><div class="feedback ok">Case closed. You found ${f} of ${t} clues and made ${ok} of ${t} posts safe.</div>
        <p>${esc(s.wrap || '')}</p>${ctx.role === 'student' ? '<div class="lockbar"><span class="pill ok">Saved ✔</span></div>' : ''}`;
      return;
    }
    const R = s.rounds[r], risky = R.posts.filter(p => p.clue);
    const known = risky.filter(p => found.has(p.id) || step !== 'find');
    el.innerHTML = `<h2 class="screen-title">${esc(s.title)} <span class="muted small">· Round ${r + 1} of ${s.rounds.length}</span></h2>
      <p>${esc(step === 'find' ? R.intro : 'Now fix each post that gave something away. What should ' + R.name + ' do with it?')}</p>
      <div class="sd">
        <div class="sd-feed">${R.posts.map(p => {
          const st = found.has(p.id) ? 'hit' : wrong.has(p.id) ? 'miss' : step !== 'find' && p.clue ? 'missed' : '';
          if (step === 'fix' && !p.clue) return '';
          return `<div class="sd-post ${st}" data-p="${p.id}"><div class="sd-icon">${p.icon || '💬'}</div><div class="sd-text"><div class="small muted">@${esc(R.handle)}</div>${esc(p.text)}
            ${wrong.has(p.id) && step === 'find' ? '<div class="small muted">Nothing a stranger could use here.</div>' : ''}
            ${step === 'fix' ? `<div class="sd-fix">${[['delete', 'Delete it'], ['edit', p.edit || 'Change it'], ['keep', 'It\'s fine']].map(([k, l]) => `<button class="small ${fixes[p.id] === k ? (k === 'keep' || (p.mustDelete && k === 'edit') ? 'wrong' : 'right') : 'ghost'}" data-fix="${k}" ${fixes[p.id] || !can ? 'disabled' : ''}>${esc(l)}</button>`).join(' ')}
              ${fixes[p.id] ? `<div class="small ${fixes[p.id] === 'keep' || (p.mustDelete && fixes[p.id] === 'edit') ? 't-red' : 't-green'}">${esc(fixes[p.id] === 'keep' ? 'Not safe: ' + p.why : p.mustDelete && fixes[p.id] === 'edit' ? 'Editing isn\'t enough: ' + p.why : p.why)}</div>` : ''}</div>` : ''}</div></div>`;
        }).join('')}</div>
        <div class="sd-card"><h3>🕵️ What a stranger now knows about ${esc(R.name)}</h3>
          ${risky.map(p => `<div class="sd-clue ${known.includes(p) ? 'on' : ''}"><b>${esc(p.clue)}</b>${known.includes(p) ? `<span>${esc(p.reveals)}</span>` : '<span class="muted">?</span>'}</div>`).join('')}
          ${step === 'find' ? `<p class="small muted">${found.size} of ${risky.length} clues found${wrong.size ? ` · ${wrong.size} harmless post${wrong.size > 1 ? 's' : ''} checked` : ''}</p>` : ''}
        </div>
      </div>
      <div class="lockbar">${!can ? (ctx.role === 'student' ? '<span class="muted">Your teacher will unlock this activity.</span>' : '') : step === 'find'
        ? `<button class="${found.size === risky.length ? '' : 'ghost'}" id="next">${found.size === risky.length ? 'Next: fix the posts' : 'I\'ve found them all'}</button>`
        : `<button id="next" ${risky.every(p => fixes[p.id]) ? '' : 'disabled'}>${r + 1 < s.rounds.length ? 'Next round' : 'Close the case'}</button>`}</div>`;
    if (!can) return;
    if (step === 'find') el.querySelectorAll('.sd-post').forEach(d => d.onclick = () => {
      const p = R.posts.find(x => x.id === d.dataset.p); if (found.has(p.id) || wrong.has(p.id)) return;
      (p.clue ? found : wrong).add(p.id); draw();
    });
    el.querySelectorAll('[data-fix]').forEach(b => b.onclick = e => { e.stopPropagation(); fixes[b.closest('.sd-post').dataset.p] = b.dataset.fix; draw(); });
    const nx = el.querySelector('#next');
    if (nx) nx.onclick = () => {
      if (step === 'find') { step = 'fix'; return draw(); }
      res[r] = { found: found.size, wrong: wrong.size, total: risky.length, fixed: risky.filter(p => fixes[p.id] && fixes[p.id] !== 'keep' && !(p.mustDelete && fixes[p.id] === 'edit')).length };
      if (r + 1 < s.rounds.length) { r++; step = 'find'; found = new Set(); wrong = new Set(); fixes = {}; save(false); }
      else { step = 'end'; save(true); }
      draw();
    };
  };
  draw();
}

export const PLAYS = { 'crack-clock': crackClock, 'crack-order': crackOrder, stranger };

// One line for the teacher's live summary of a play screen.
export function playSummary(s, v) {
  if (!v) return '';
  if (s.play === 'crack-clock') return `${(v.goals || []).length}/${GOALS.length} goals`;
  if (s.play === 'crack-order') return v.done ? `✔ in ${v.tries} ${v.tries === 1 ? 'try' : 'tries'}` : `${v.tries || 0} tries`;
  if (s.play === 'stranger') { const rs = v.rounds || []; return `${rs.length}/${s.rounds.length} rounds · ${rs.reduce((a, x) => a + x.found, 0)} clues · ${rs.reduce((a, x) => a + x.fixed, 0)} fixed`; }
  return '';
}
export const PLAY_GOALS = GOALS.length;
