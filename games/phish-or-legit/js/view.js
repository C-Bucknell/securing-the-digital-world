// Shared views: answer review cards and the class leaderboard
import { FLAG_NAME, scorePlayer, esc, renderItem } from './content.js';

export function wireLinks(root) {
  root.querySelectorAll('.fake-link').forEach(a => a.onclick = e => { e.preventDefault(); a.parentElement.classList.toggle('revealed'); });
}

export function reviewCard(p, i) {
  const it = p.item, a = p.ans;
  const yours = !a ? '<span class="pill">Not answered</span>' : `<span class="pill ${p.correct ? 'ok' : 'bad'}">You said ${a.v === 'phish' ? 'PHISH' : 'LEGIT'}</span>`;
  const truth = `<span class="pill ${it.verdict === 'phish' ? 'bad' : 'ok'}">It was ${it.verdict === 'phish' ? 'PHISH 🎣' : 'LEGIT ✅'}</span>`;
  let flags = '';
  if (it.verdict === 'phish') {
    flags = `<div class="rflags">${it.flags.map(f => `<span class="fl ${p.hit.includes(f) ? 'hit' : 'miss'}">${p.hit.includes(f) ? '✔' : '○'} ${esc(FLAG_NAME[f])}</span>`).join('')}
      ${p.wrong.map(f => `<span class="fl wrong">✘ ${esc(FLAG_NAME[f])}</span>`).join('')}</div>
      <div class="muted" style="font-size:13px">✔ red flag you spotted · ○ red flag you missed · ✘ ticked but not in this message${p.reason ? ' · <b>reason bonus earned</b>' : ''}</div>`;
  } else if (a && a.v === 'phish' && a.flags) {
    flags = `<div class="rflags">${a.flags.map(f => `<span class="fl wrong">✘ ${esc(FLAG_NAME[f])}</span>`).join('')}</div>`;
  }
  return `<details class="rev ${p.correct ? 'right' : 'wrong'}"><summary><span class="rnum">${i + 1}</span>
      <span class="rtitle">${esc(it.subject || it.body.slice(0, 60) + (it.body.length > 60 ? '…' : ''))}</span>${yours} ${truth}
      <span class="rpts">${p.pts}/${p.max}</span></summary>
    <div class="row" style="margin-top:10px"><div class="col">${renderItem(it)}</div>
      <div class="col"><div class="explain"><b>Why:</b> ${esc(it.why)}</div>${flags}
      ${a && a.note ? `<div class="muted" style="margin-top:8px">Your note: “${esc(a.note)}”</div>` : ''}</div></div></details>`;
}

export function leaderboard(players) {
  return Object.entries(players || {}).map(([id, p]) => {
    const s = scorePlayer(p);
    return { id, name: p.name, pts: s.pts, max: s.max, done: !!p.finishedAt, time: p.finishedAt && p.startedAt ? p.finishedAt - p.startedAt : 0, answered: s.answered, total: s.total };
  }).filter(r => r.answered > 0).sort((a, b) => b.pts - a.pts || (b.done - a.done) || (a.time || 9e15) - (b.time || 9e15));
}
