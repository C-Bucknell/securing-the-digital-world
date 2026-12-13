// Teacher lead view: drives students' screens and shows the live lesson dashboard.
// lead.html?c=<classId>&l=<lessonId>
// Tabs: Lead (the current screen + class dashboard) · Students (attendance and who is where) · All screens (jump anywhere).
// "Presenter window" opens present.html, which follows the live screen – put it on the projector and keep this view on your laptop.
import { backend } from './backend.js';
import { esc, showDemoBanner, link, loadAccess } from './ui.js';
import { loadLesson, lessonInfo } from './lessons.js';
import { renderScreen, summarise, takesResponse, hasKey, mark, TYPE_NAMES } from './activities.js';
import { startLeading, stopLeading, LATE_AFTER_MS, ATT } from './live.js';

const app = document.getElementById('app');
const who = document.getElementById('who');
const sub = document.getElementById('sub');
const q = new URLSearchParams(location.search);
const cid = q.get('c'), lid = q.get('l');
let resetArmed = 0, tab = 'lead';
let user, lesson, cls = null, members = {}, presence = {}, responses = {}, keys = {}, progress = {}, attendance = null;
let shown = '', cleanup = () => {}, projector = false, attUnsub = null, attSession = null;
const ONLINE_MS = 60000;

showDemoBanner();

const L = () => (cls && cls.live && cls.live.lessonId === lid ? cls.live : null);
const cur = () => Math.min((L() ? L().screen : 0) || 0, lesson.screens.length - 1);
const setLive = obj => backend.update(`classes/${cid}/live`, obj);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const online = () => Object.entries(presence).filter(([u, p]) => members[u] && p.lessonId === lid && backend.now() - (p.at || 0) < ONLINE_MS);
const parsed = (u, sid) => { const x = responses[u] && responses[u][sid]; if (!x) return null; try { return { v: JSON.parse(x.v), locked: !!x.locked }; } catch { return null; } };

async function start() {
  user = await backend.init();
  if (!user) { app.innerHTML = `<div class="card">Please <a href="${link('teacher.html')}">sign in</a> first.</div>`; return; }
  who.innerHTML = `<span class="badge">LEADING</span> <span>${esc(user.displayName || user.email)}</span>`;
  const access = await loadAccess(user);
  if (!access.isTeacher) { app.innerHTML = '<div class="card">Only teachers can lead lessons.</div>'; return; }
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  keys = (await backend.get('lessonKeys/' + lid).catch(() => null)) || {};
  document.title = `Leading ${lessonInfo(lid).n}. ${lesson.title}`;
  backend.on('classes/' + cid, c => { cls = c; watchAttendance(); draw(); });
  backend.on('members/' + cid, m => { members = m || {}; refresh(); });
  backend.on('presence/' + cid, p => { presence = p || {}; autoMark(); refresh(); });
  backend.on(`responses/${cid}/${lid}`, r => { responses = r || {}; refresh(); });
  backend.on(`progress/${cid}`, p => { progress = p || {}; if (tab === 'students') drawTab(); });
  setInterval(() => { refresh(); const t = document.getElementById('ltimer'); if (t && L()?.ends) t.textContent = mmss(L().ends - backend.now()); }, 5000);
  document.addEventListener('keydown', e => {
    if (!L() || e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(cur() + 1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(cur() - 1);
    if (e.key === 'Escape' && projector) toggleProjector();
  });
}

const refresh = () => { drawSide(); if (tab !== 'lead') drawTab(); };

function goTo(i) {
  if (i < 0 || i >= lesson.screens.length) return;
  setLive({ screen: i, open: null, ends: null });
}

/* ---------------- attendance ---------------- */
function watchAttendance() {
  const live = L();
  if (live && !live.session) { // a lesson started before attendance existed: give it a session now
    const session = 'pending';
    if (attSession !== session) { attSession = session; backend.push(`attendance/${cid}`, { lessonId: lid, startedAt: live.startedAt || backend.now(), by: user.uid }).then(id => setLive({ session: id })); }
    return;
  }
  const want = live ? live.session : null;
  if (want === attSession) return;
  attSession = want;
  if (attUnsub) attUnsub();
  attUnsub = want ? backend.on(`attendance/${cid}/${want}`, a => { attendance = a; autoMark(); refresh(); }) : null;
}
// Anyone connected to this lesson is marked present automatically (late after 10 minutes). The teacher can change any mark.
function autoMark() {
  const live = L();
  if (!live || !live.session || !attendance) return;
  const marks = attendance.marks || {};
  const upd = {};
  online().forEach(([u]) => {
    if (!marks[u]) upd[u] = { s: backend.now() - (attendance.startedAt || 0) > LATE_AFTER_MS ? 'late' : 'present', at: backend.now(), auto: true };
  });
  if (Object.keys(upd).length) backend.update(`attendance/${cid}/${live.session}/marks`, upd).catch(() => {});
}

/* ---------------- layout ---------------- */
function draw() {
  if (!cls) { app.innerHTML = '<div class="card">Class not found.</div>'; return; }
  sub.innerHTML = `<a href="${link('teacher.html', { c: cid })}" title="Back to the class page" style="color:inherit">${esc(cls.name)}</a> · Lesson ${lessonInfo(lid).n} · ${esc(lesson.title)}`;
  if (!L()) {
    app.innerHTML = `<div class="card" style="max-width:640px;margin:30px auto"><h2>${esc(lesson.title)}</h2>
      ${cls.live && cls.live.lessonId ? `<p>You're leading <b>${esc(lessonInfo(cls.live.lessonId).title)}</b> with this class at the moment. Starting this lesson will stop that one.</p>` : '<p>You are not leading this lesson.</p>'}
      <button id="go">Lead ${esc(lesson.title)}</button> <a class="btn" href="${link('teacher.html', { c: cid })}">Back to the class</a></div>`;
    app.querySelector('#go').onclick = async () => {
      if (cls.live && cls.live.lessonId) await stopLeading(cid, cls.live, members);
      await startLeading(cid, lid, user.uid);
    };
    shown = ''; return;
  }
  if (!app.querySelector('.lead-wrap')) {
    app.innerHTML = `<div class="lead-wrap"><div class="tabs lead-tabs" id="tabs"></div>
      <div class="lead" id="leadPane"><div class="lead-main"><div class="card lesson-card" id="screen"></div><div class="controls" id="controls"></div><div id="tnotes"></div></div>
      <aside class="lead-side" id="side"></aside></div><div id="tabPane" class="hidden"></div></div>`;
    shown = '';
  }
  drawTabs();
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
  if (tab !== 'lead') drawTab();
}

function drawTabs() {
  const n = Object.keys(members).length;
  const box = app.querySelector('#tabs');
  box.innerHTML = `<a class="btn back-btn" href="${link('teacher.html', { c: cid })}" title="The class page, with all its lessons">← Back to ${esc(cls.name)}</a>` + [['lead', 'Lead'], ['students', `Students (${online().length}/${n})`], ['screens', 'All screens']]
    .map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')
    + `<span class="gap"></span><button class="small ghost" id="presenter" title="Opens a window that follows your screen – drag it to the projector">🖥 Presenter window</button>
`;
  box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    tab = b.dataset.tab;
    app.querySelector('#leadPane').classList.toggle('hidden', tab !== 'lead');
    app.querySelector('#tabPane').classList.toggle('hidden', tab === 'lead');
    drawTabs(); if (tab !== 'lead') drawTab();
  });
  box.querySelector('#presenter').onclick = () => window.open(link('present.html', { c: cid, l: lid }), 'sdw-presenter', 'popup,width=1280,height=760');
}

function drawControls() {
  const i = cur(), s = lesson.screens[i], live = L();
  const open = live.open === i;
  const reveal = ((cls.reveals || {})[lid] || {})[s.id];
  const box = app.querySelector('#controls');
  box.innerHTML = `<button class="ghost" id="prev" ${i === 0 ? 'disabled' : ''}>◀ Previous</button>
    <select id="jump" title="Jump to any screen">${lesson.screens.map((x, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${k + 1}. ${esc(x.title)}${x.type !== 'slide' ? ' · ' + esc(TYPE_NAMES[x.type]) : ''}</option>`).join('')}</select>
    <button id="next" ${i === lesson.screens.length - 1 ? 'disabled' : ''}>Next ▶</button>
    <span class="gap"></span>
    ${takesResponse(s) ? (open ? `<button class="secondary" id="lockAct">Close activity${live.ends ? ` · <span id="ltimer">${mmss(live.ends - backend.now())}</span>` : ''}</button>` : `<button class="secondary" id="openAct">Your turn: unlock activity</button>`) : ''}
    ${hasKey(s) ? (reveal != null ? '<button class="ghost" id="hideAns" title="Hide the answer again from you and the students">🙈 Hide answer</button>' : `<button class="ghost" id="reveal" ${keys[s.id] == null ? 'disabled title="Answer key not loaded"' : ''}>Reveal answer</button>`) : ''}
    <button class="ghost" id="proj" title="Full screen on this computer">Full screen</button>
    <button class="warn" id="stop">Stop leading</button>`;
  box.querySelector('#prev').onclick = () => goTo(i - 1);
  box.querySelector('#next').onclick = () => goTo(i + 1);
  box.querySelector('#jump').onchange = e => goTo(+e.target.value);
  const oa = box.querySelector('#openAct'); if (oa) oa.onclick = () => setLive({ open: i, ends: s.minutes ? backend.now() + s.minutes * 60000 : null });
  const la = box.querySelector('#lockAct'); if (la) la.onclick = () => setLive({ open: null, ends: null });
  const rv = box.querySelector('#reveal'); if (rv) rv.onclick = () => backend.set(`classes/${cid}/reveals/${lid}/${s.id}`, keys[s.id]);
  const ha = box.querySelector('#hideAns'); if (ha) ha.onclick = () => backend.remove(`classes/${cid}/reveals/${lid}/${s.id}`);
  box.querySelector('#proj').onclick = toggleProjector;
  box.querySelector('#stop').onclick = async () => { await stopLeading(cid, L(), members); location.href = link('teacher.html', { c: cid }); };
  // Teacher notes: show/hide, remembered on this computer (hide them when this screen is on the projector).
  const showNotes = localStorage.getItem('sdw-teacher-notes') !== 'hidden';
  app.querySelector('#tnotes').innerHTML = `<div class="tnotes-bar"><button class="small ghost" id="tnToggle">${showNotes ? '🙈 Hide teacher notes' : '👁 Show teacher notes'}</button>
      ${!s.teacher ? '<span class="muted small">No teacher notes for this screen.</span>' : ''}</div>
    ${showNotes && s.teacher ? `<div class="teacher-note"><b>Teacher notes:</b> ${esc(s.teacher)}</div>` : ''}`;
  app.querySelector('#tnToggle').onclick = () => { localStorage.setItem('sdw-teacher-notes', showNotes ? 'hidden' : 'shown'); drawControls(); };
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

/* ---------------- side panel (Lead tab) ---------------- */
function drawSide() {
  const side = app.querySelector('#side'); if (!side || !lesson || !L()) return;
  const i = cur();
  const names = Object.fromEntries(Object.entries(members).map(([u, m]) => [u, m.alias]));
  const total = Object.keys(members).length;
  const here = online();
  const onScreen = here.filter(([, p]) => p.screen === i).length;
  const missing = Object.keys(members).filter(u => !here.some(([h]) => h === u)).map(u => members[u].alias).sort();
  let ri = -1; for (let k = i; k >= 0; k--) if (takesResponse(lesson.screens[k])) { ri = k; break; }
  const rs = ri >= 0 ? lesson.screens[ri] : null;
  const results = {};
  if (rs) Object.keys(responses).forEach(u => { const r = parsed(u, rs.id); if (r) results[u] = r; });
  const upcoming = lesson.screens.slice(i + 1, i + 4).map((s, k) => `<div>${i + k + 2} · ${esc(s.title)}${s.type !== 'slide' ? ` <span class="muted">(${esc(TYPE_NAMES[s.type])})</span>` : ''}</div>`).join('');
  const keep = [...side.querySelectorAll('details[open] summary')].map(s => s.textContent);
  side.innerHTML = `<div class="card"><h3>Class right now</h3>
      <div class="big-num">${here.length} / ${total}</div>
      <div class="muted">connected · ${onScreen} on this screen · ${here.length - onScreen} elsewhere</div>
      ${missing.length ? `<p class="muted small">Not here: ${missing.map(esc).join(', ')}</p>` : ''}
      <p class="small"><a href="#" id="toStudents">Attendance and who's where →</a></p></div>
    ${rs ? `<div class="card"><h3>${ri === i ? '' : 'Last '}${esc(TYPE_NAMES[rs.type])} · Screen ${ri + 1}</h3>${summarise(rs, results, keys[rs.id], names)}</div>` : ''}
    <div class="card"><h3>Coming up</h3><div class="small">${upcoming || '<span class="muted">End of the lesson.</span>'}</div>
      <p class="small" style="margin-top:10px">${Object.keys((cls.reveals || {})[lid] || {}).length
        ? `<span class="muted">${Object.keys((cls.reveals || {})[lid]).length} answer(s) shown or released.</span> <button class="small ghost" id="hideAll">🙈 Hide all answers</button>`
        : '<button class="small ghost" id="releaseAll">Release all answers for self-paced</button>'}</p></div>
    <div class="card"><h3>Start fresh</h3><p class="muted small">Clears every student's answers for this lesson and hides any revealed answers. Use it before re-running a lesson.</p>
      <button class="small warn" id="resetAll">${Date.now() - resetArmed < 4000 ? 'Click again to clear all answers' : 'Clear all answers'}</button></div>`;
  side.querySelectorAll('details').forEach(d => { if (keep.includes(d.querySelector('summary').textContent)) d.open = true; });
  side.querySelector('#toStudents').onclick = e => { e.preventDefault(); app.querySelector('[data-tab="students"]').click(); };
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
  const ra = side.querySelector('#releaseAll');
  if (ra) ra.onclick = async () => {
    const upd = {}; Object.entries(keys).forEach(([sid, k]) => { upd[sid] = k; });
    if (Object.keys(upd).length) await backend.update(`classes/${cid}/reveals/${lid}`, upd);
  };
  const hall = side.querySelector('#hideAll');
  if (hall) hall.onclick = () => backend.remove(`classes/${cid}/reveals/${lid}`);
  drawTabs();
}

/* ---------------- Students and All screens tabs ---------------- */
function drawTab() {
  const pane = app.querySelector('#tabPane'); if (!pane || !L()) return;
  if (pane.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return; // don't redraw under an open menu
  const i = cur(), s = lesson.screens[i];
  const here = Object.fromEntries(online());
  const rows = Object.entries(members).sort((a, b) => a[1].alias.localeCompare(b[1].alias));
  if (tab === 'students') {
    const marks = (attendance && attendance.marks) || {};
    const counts = { present: 0, late: 0, absent: 0 };
    Object.values(marks).forEach(m => { if (counts[m.s] != null) counts[m.s]++; });
    pane.innerHTML = `<div class="card"><div class="row" style="align-items:center"><h2 class="col" style="margin:0">Students · ${esc(lesson.title)}</h2>
        <span class="muted">Present ${counts.present} · Late ${counts.late} · Absent ${counts.absent} · Not marked ${rows.length - counts.present - counts.late - counts.absent}</span></div>
      <p class="muted small">Students are marked present automatically when they connect (late after 10 minutes). Anyone not seen is marked absent when you stop leading. Change any mark here – it saves straight away.</p>
      <table class="prog"><tr><th>Student</th><th>Attendance</th><th>Now</th><th>Screen</th><th>${esc(TYPE_NAMES[s.type])} (screen ${i + 1})</th><th>Answered</th></tr>
      ${rows.map(([u, m]) => {
        const p = here[u], mk = marks[u];
        const r = takesResponse(s) ? parsed(u, s.id) : null;
        const mm = r && r.locked ? mark(s, r.v, keys[s.id]) : null;
        const answered = lesson.screens.filter(x => takesResponse(x) && parsed(u, x.id)?.locked).length;
        return `<tr><td><b>${esc(m.alias)}</b></td>
          <td><select data-att="${u}" class="att ${mk ? mk.s : ''}"><option value="">Not marked</option>${Object.entries(ATT).map(([k, t]) => `<option value="${k}" ${mk && mk.s === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
          <td>${p ? `<span class="pill ${p.mode === 'live' ? 'go' : ''}">${p.mode === 'live' ? 'Following' : 'Self-paced'}</span>` : '<span class="muted">Not connected</span>'}</td>
          <td>${p ? `${p.screen + 1}${p.screen === i ? ' ✔' : p.screen < i ? ' (behind)' : ''}` : '–'}</td>
          <td>${!takesResponse(s) ? '<span class="muted">–</span>' : !r ? '<span class="muted">Not started</span>' : !r.locked ? 'Working…' : mm ? (mm.correct ? '<span class="t-green">✔ Correct</span>' : '<span class="t-red">✖ Not quite</span>') : 'Locked in'}</td>
          <td>${answered} of ${lesson.screens.filter(takesResponse).length}</td></tr>`;
      }).join('')}</table></div>`;
    pane.querySelectorAll('[data-att]').forEach(sel => sel.onchange = () => {
      const path = `attendance/${cid}/${L().session}/marks/${sel.dataset.att}`;
      if (!sel.value) backend.remove(path); else backend.set(path, { s: sel.value, at: backend.now(), auto: false });
    });
  } else {
    const pos = {}; Object.values(here).forEach(p => { pos[p.screen] = (pos[p.screen] || 0) + 1; });
    pane.innerHTML = `<div class="card"><h2>All screens</h2><p class="muted small">Click a screen to take the class there. The number shows how many students are on each screen right now.</p>
      <div class="screen-grid">${lesson.screens.map((x, k) => {
        const done = takesResponse(x) ? Object.keys(members).filter(u => parsed(u, x.id)?.locked).length : null;
        return `<button class="sg ${k === i ? 'here' : ''}" data-go="${k}"><span class="sg-n">${k + 1}</span><span class="sg-t">${esc(x.title)}</span>
          <span class="sg-m">${esc(x.type === 'slide' ? (x.note ? 'Notes ' + x.note : 'Slide') : TYPE_NAMES[x.type])}${done != null ? ` · ${done} answered` : ''}</span>
          ${pos[k] ? `<span class="sg-c">${pos[k]} 👤</span>` : ''}</button>`;
      }).join('')}</div></div>`;
    pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { goTo(+b.dataset.go); tab = 'lead'; app.querySelector('[data-tab="lead"]').click(); });
  }
}

// Starts a class game from a game screen. Each game keeps its own codes (ppGames/, polGames/ or raceGames/).
const RACES = ['xor-vault', 'code-breakers'];
async function startGame(kind = 'packet-puzzle') {
  const root = kind === 'phish-or-legit' ? 'polGames/' : RACES.includes(kind) ? 'raceGames/' : 'ppGames/';
  const L4 = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code, tries = 0;
  do { code = Array.from({ length: 4 }, () => L4[Math.floor(Math.random() * L4.length)]).join(''); tries++; }
  while ((await backend.get(root + code).catch(() => null)) && tries < 10);
  const game = RACES.includes(kind) ? { teacher: user.uid, kind, status: 'lobby', showBoard: true, createdAt: backend.now(), classId: cid }
    : kind === 'phish-or-legit'
    ? { teacher: user.uid, status: 'lobby', count: 20, showBoard: false, title: cls.name || 'Phish or Legit', createdAt: backend.now(), classId: cid }
    : { teacher: user.uid, status: 'lobby', createdAt: backend.now(), classId: cid };
  await backend.set(root + code, game);
  await setLive({ game: { kind, code } });
}

start();
