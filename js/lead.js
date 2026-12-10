// Teacher lead view: drives students' screens and shows the live lesson dashboard.
// lead.html?c=<classId>&l=<lessonId>
import { backend } from './backend.js';
import { esc, showDemoBanner, link, loadAccess } from './ui.js';
import { loadLesson, lessonInfo } from './lessons.js';
import { renderScreen, summarise, takesResponse, hasKey, TYPE_NAMES } from './activities.js';

const app = document.getElementById('app');
const who = document.getElementById('who');
const sub = document.getElementById('sub');
const q = new URLSearchParams(location.search);
const cid = q.get('c'), lid = q.get('l');
let resetArmed = 0;
let user, lesson, cls = null, members = {}, presence = {}, responses = {}, keys = {}, shown = '', cleanup = () => {}, projector = false;
const ONLINE_MS = 60000;

showDemoBanner();

const L = () => (cls && cls.live && cls.live.lessonId === lid ? cls.live : null);
const cur = () => Math.min((L() ? L().screen : 0) || 0, lesson.screens.length - 1);
const setLive = obj => backend.update(`classes/${cid}/live`, obj);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

async function start() {
  user = await backend.init();
  if (!user) { app.innerHTML = `<div class="card">Please <a href="${link('teacher.html')}">sign in</a> first.</div>`; return; }
  who.innerHTML = `<span class="badge">LEADING</span> <span>${esc(user.displayName || user.email)}</span>`;
  const access = await loadAccess(user);
  if (!access.isTeacher) { app.innerHTML = '<div class="card">Only teachers can lead lessons.</div>'; return; }
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  keys = (await backend.get('lessonKeys/' + lid).catch(() => null)) || {};
  document.title = `Leading ${lessonInfo(lid).n}. ${lesson.title}`;
  backend.on('classes/' + cid, c => { cls = c; draw(); });
  backend.on('members/' + cid, m => { members = m || {}; drawSide(); });
  backend.on('presence/' + cid, p => { presence = p || {}; drawSide(); });
  backend.on(`responses/${cid}/${lid}`, r => { responses = r || {}; drawSide(); });
  setInterval(() => { drawSide(); const t = document.getElementById('ltimer'); if (t && L()?.ends) t.textContent = mmss(L().ends - backend.now()); }, 5000);
  document.addEventListener('keydown', e => {
    if (!L() || e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(cur() + 1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(cur() - 1);
    if (e.key === 'Escape' && projector) toggleProjector();
  });
}

function goTo(i) {
  if (i < 0 || i >= lesson.screens.length) return;
  setLive({ screen: i, open: null, ends: null });
}

function draw() {
  if (!cls) { app.innerHTML = '<div class="card">Class not found.</div>'; return; }
  sub.textContent = `${cls.name} · Lesson ${lessonInfo(lid).n} · ${lesson.title}`;
  if (!L()) {
    app.innerHTML = `<div class="card" style="max-width:640px;margin:30px auto"><h2>${esc(lesson.title)}</h2>
      ${cls.live && cls.live.lessonId ? `<p>You're leading <b>${esc(lessonInfo(cls.live.lessonId).title)}</b> with this class at the moment.</p>` : '<p>You are not leading this lesson.</p>'}
      <button id="go">Lead ${esc(lesson.title)}</button> <a class="btn" href="${link('teacher.html')}">Back to my classes</a></div>`;
    app.querySelector('#go').onclick = () => backend.update('classes/' + cid, { live: { lessonId: lid, screen: 0, startedAt: backend.now(), by: user.uid } });
    shown = ''; return;
  }
  if (!app.querySelector('.lead')) {
    app.innerHTML = `<div class="lead"><div class="lead-main"><div class="card lesson-card" id="screen"></div><div class="controls" id="controls"></div><div id="tnotes"></div></div>
      <aside class="lead-side" id="side"></aside></div>`;
    shown = '';
  }
  const i = cur(), s = lesson.screens[i];
  const reveal = ((cls.reveals || {})[lid] || {})[s.id];
  const sig = JSON.stringify([i, reveal != null, L().game?.code || '', L().spotlight?.text || '']);
  if (shown !== sig) {
    shown = sig; cleanup();
    cleanup = renderScreen(app.querySelector('#screen'), s, {
      role: 'teacher', key: reveal ?? undefined, game: L().game || null, link,
      spotlight: L().spotlight && L().spotlight.screen === s.id ? L().spotlight.text : null,
      startGame,
    });
  }
  drawControls(); drawSide();
}

function drawControls() {
  const i = cur(), s = lesson.screens[i], live = L();
  const open = live.open === i;
  const reveal = ((cls.reveals || {})[lid] || {})[s.id];
  const box = app.querySelector('#controls');
  box.innerHTML = `<button class="ghost" id="prev" ${i === 0 ? 'disabled' : ''}>◀ Previous</button>
    <span class="pos">Screen ${i + 1} of ${lesson.screens.length}</span>
    <button id="next" ${i === lesson.screens.length - 1 ? 'disabled' : ''}>Next ▶</button>
    <span class="gap"></span>
    ${takesResponse(s) ? (open ? `<button class="secondary" id="lockAct">Close activity${live.ends ? ` · <span id="ltimer">${mmss(live.ends - backend.now())}</span>` : ''}</button>` : `<button class="secondary" id="openAct">Your turn: unlock activity</button>`) : ''}
    ${hasKey(s) ? (reveal != null ? '<span class="pill ok">Answer shown</span>' : `<button class="ghost" id="reveal" ${keys[s.id] == null ? 'disabled title="Answer key not loaded"' : ''}>Reveal answer</button>`) : ''}
    <button class="ghost" id="proj">Projector mode</button>
    <button class="warn" id="stop">Stop leading</button>`;
  box.querySelector('#prev').onclick = () => goTo(i - 1);
  box.querySelector('#next').onclick = () => goTo(i + 1);
  const oa = box.querySelector('#openAct'); if (oa) oa.onclick = () => setLive({ open: i, ends: s.minutes ? backend.now() + s.minutes * 60000 : null });
  const la = box.querySelector('#lockAct'); if (la) la.onclick = () => setLive({ open: null, ends: null });
  const rv = box.querySelector('#reveal'); if (rv) rv.onclick = () => backend.set(`classes/${cid}/reveals/${lid}/${s.id}`, keys[s.id]);
  box.querySelector('#proj').onclick = toggleProjector;
  box.querySelector('#stop').onclick = async () => { await backend.update('classes/' + cid, { live: null }); location.href = link('teacher.html'); };
  app.querySelector('#tnotes').innerHTML = s.teacher ? `<div class="teacher-note"><b>Teacher notes:</b> ${esc(s.teacher)}</div>` : '';
}

function toggleProjector() {
  projector = !projector;
  const el = app.querySelector('#screen');
  el.classList.toggle('projector', projector);
  if (projector) {
    el.insertAdjacentHTML('beforeend', '<div class="proj-hint">← → to move · Esc to exit</div>');
    el.requestFullscreen?.().catch(() => {});
  } else {
    el.querySelector('.proj-hint')?.remove();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && projector) toggleProjector(); });

function drawSide() {
  const side = app.querySelector('#side'); if (!side || !lesson || !L()) return;
  const i = cur(), now = backend.now();
  const names = Object.fromEntries(Object.entries(members).map(([u, m]) => [u, m.alias]));
  const total = Object.keys(members).length;
  const here = Object.entries(presence).filter(([u, p]) => members[u] && p.lessonId === lid && now - (p.at || 0) < ONLINE_MS);
  const onScreen = here.filter(([, p]) => p.screen === i).length;
  const missing = Object.keys(members).filter(u => !here.some(([h]) => h === u)).map(u => members[u].alias).sort();
  // Results: this screen if it takes answers, otherwise the most recent one before it.
  let ri = -1; for (let k = i; k >= 0; k--) if (takesResponse(lesson.screens[k])) { ri = k; break; }
  const rs = ri >= 0 ? lesson.screens[ri] : null;
  const results = {};
  if (rs) Object.entries(responses).forEach(([u, r]) => { const x = r && r[rs.id]; if (x) { try { results[u] = { v: JSON.parse(x.v), locked: !!x.locked }; } catch { /* skip */ } } });
  const upcoming = lesson.screens.slice(i + 1, i + 4).map((s, k) => `<div>${i + k + 2} · ${esc(s.title)}${s.type !== 'slide' ? ` <span class="muted">(${esc(TYPE_NAMES[s.type])})</span>` : ''}</div>`).join('');
  const keep = side.querySelector('details[open]') ? [...side.querySelectorAll('details[open] summary')].map(s => s.textContent) : [];
  side.innerHTML = `<div class="card"><h3>Class right now</h3>
      <div class="big-num">${here.length} / ${total}</div>
      <div class="muted">connected · ${onScreen} on this screen · ${here.length - onScreen} elsewhere</div>
      ${missing.length ? `<p class="muted small">Not here: ${missing.map(esc).join(', ')} (attendance is confirmed in Phase 3)</p>` : ''}</div>
    ${rs ? `<div class="card"><h3>${ri === i ? '' : 'Last '}${esc(TYPE_NAMES[rs.type])} · Screen ${ri + 1}</h3>${summarise(rs, results, keys[rs.id], names)}</div>` : ''}
    <div class="card"><h3>Coming up</h3><div class="small">${upcoming || '<span class="muted">End of the lesson.</span>'}</div>
      <p class="small" style="margin-top:10px"><button class="small ghost" id="releaseAll">Release all answers for self-paced</button></p></div>
    <div class="card"><h3>Start fresh</h3><p class="muted small">Clears every student's answers for this lesson and hides any revealed answers. Use it before re-running a lesson.</p>
      <button class="small warn" id="resetAll">${Date.now() - resetArmed < 4000 ? 'Click again to clear all answers' : 'Clear all answers'}</button></div>`;
  side.querySelectorAll('details').forEach(d => { if (keep.includes(d.querySelector('summary').textContent)) d.open = true; });
  side.querySelectorAll('[data-spot]').forEach(b => b.onclick = () => {
    const r = results[b.dataset.spot];
    if (r) setLive({ spotlight: { screen: rs.id, text: r.v.pair } });
  });
  const rb = side.querySelector('#resetAll');
  rb.onclick = async () => {
    if (Date.now() - resetArmed >= 4000) { resetArmed = Date.now(); drawSide(); setTimeout(drawSide, 4100); return; }
    resetArmed = 0;
    await backend.remove(`responses/${cid}/${lid}`);
    await backend.remove(`classes/${cid}/reveals/${lid}`);
    await setLive({ spotlight: null });
  };
  side.querySelector('#releaseAll').onclick = async () => {
    const upd = {}; Object.entries(keys).forEach(([sid, k]) => { upd[sid] = k; });
    if (!Object.keys(upd).length) return;
    await backend.update(`classes/${cid}/reveals/${lid}`, upd);
    side.querySelector('#releaseAll').textContent = 'Answers released ✔';
  };
}

async function startGame() {
  const L4 = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code, tries = 0;
  do { code = Array.from({ length: 4 }, () => L4[Math.floor(Math.random() * L4.length)]).join(''); tries++; }
  while ((await backend.get('ppGames/' + code).catch(() => null)) && tries < 10);
  await backend.set('ppGames/' + code, { teacher: user.uid, status: 'lobby', createdAt: backend.now(), classId: cid });
  await setLive({ game: { kind: 'packet-puzzle', code } });
}

start();
