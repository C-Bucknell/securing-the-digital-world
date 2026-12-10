// Student lesson player: follows the teacher live, or works through the lesson self-paced.
// lesson.html?c=<classId>&l=<lessonId>
import { backend, DEMO } from './backend.js';
import { esc, showDemoBanner, link } from './ui.js';
import { loadLesson, lessonInfo, lessonState } from './lessons.js';
import { renderScreen, takesResponse, TYPE_NAMES } from './activities.js';

const app = document.getElementById('app');
const who = document.getElementById('who');
const sub = document.getElementById('sub');
const q = new URLSearchParams(location.search);
const cid = q.get('c'), lid = q.get('l');
let user, lesson, cls = null, me = null, resp = {}, prog = {}, idx = 0, shown = '', cleanup = () => {}, beat = null, tick = null;

showDemoBanner();

const parseResp = r => {
  const out = {};
  Object.entries(r || {}).forEach(([sid, x]) => { try { out[sid] = { v: JSON.parse(x.v), locked: !!x.locked }; } catch { /* skip bad */ } });
  return out;
};
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

async function start() {
  user = await backend.init();
  if (!user) { app.innerHTML = `<div class="card">Please <a href="${link('index.html')}">sign in</a> first.</div>`; return; }
  who.innerHTML = `<span>${esc(user.displayName || user.email)}</span>`;
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  const info = lessonInfo(lid);
  document.title = `${info.n}. ${lesson.title} – Securing the Digital World`;
  backend.on('classes/' + cid, c => { cls = c; if (me !== null) draw(); });
  backend.on(`members/${cid}/${user.uid}`, m => { me = m || false; draw(); });
  backend.on(`responses/${cid}/${lid}/${user.uid}`, r => { resp = parseResp(r); if (shown) redrawScreen(true); });
  prog = (await backend.get(`progress/${cid}/${user.uid}/${lid}`)) || {};
  idx = Math.min(prog.screen || 0, lesson.screens.length - 1);
  backend.removeOnDisconnect(`presence/${cid}/${user.uid}`);
  beat = setInterval(heartbeat, 20000);
  tick = setInterval(() => { const t = document.getElementById('timer'); if (t && cls?.live?.ends) t.textContent = '⏱ ' + mmss(cls.live.ends - backend.now()) + ' left'; }, 1000);
}

const live = () => (cls && cls.live && cls.live.lessonId === lid ? cls.live : null);
const current = () => (live() ? Math.min(live().screen || 0, lesson.screens.length - 1) : idx);

function heartbeat() {
  if (!lesson || !me) return;
  backend.set(`presence/${cid}/${user.uid}`, { lessonId: lid, screen: current(), mode: live() ? 'live' : 'self', at: backend.now() }).catch(() => {});
}

async function markSeen(i) {
  const s = lesson.screens[i];
  const upd = { screen: i, mode: live() ? 'live' : 'self', at: backend.now(), ['seen/' + s.id]: true };
  const seen = { ...(prog.seen || {}), [s.id]: true };
  const exit = lesson.screens.find(x => x.type === 'exit');
  const finished = exit ? resp[exit.id]?.locked : Object.keys(seen).length >= lesson.screens.length;
  if (finished && !prog.done) upd.done = backend.now();
  prog = { ...prog, ...upd, seen };
  await backend.update(`progress/${cid}/${user.uid}/${lid}`, upd).catch(() => {});
}

function draw() {
  if (me === false) { app.innerHTML = `<div class="card">You're not in this class. <a href="${link('index.html')}">Back to my classes</a></div>`; return; }
  if (!cls || !me) return;
  if (lessonState((cls.lessons || {})[lid]) === 'locked') {
    app.innerHTML = `<div class="card">Your teacher hasn't opened this mission yet. <a href="${link('index.html')}">Back to the mission map</a></div>`; shown = ''; return;
  }
  const info = lessonInfo(lid);
  sub.textContent = `${cls.name} · Mission ${info.n} · ${lesson.title}`;
  const L = live();
  const i = current();
  const key = L ? `live:${i}` : `self:${i}`;
  const layout = L ? 'live' : 'self';
  if (app.dataset.layout !== layout) {
    app.dataset.layout = layout;
    app.innerHTML = L
      ? `<div class="player live"><div id="bar"></div><div class="card lesson-card" id="screen"></div><div id="foot"></div></div>`
      : `<div class="player self"><aside class="card screen-list" id="list"></aside><div class="self-main"><div id="bar"></div><div class="card lesson-card" id="screen"></div>
          <div class="navrow"><button class="ghost" id="prev">◀ Previous</button><span class="muted" id="pos"></span><button id="next">Next ▶</button></div></div></div>`;
    shown = '';
    if (!L) {
      app.querySelector('#prev').onclick = () => go(idx - 1);
      app.querySelector('#next').onclick = () => go(idx + 1);
    }
  }
  drawBar();
  if (!L) drawList();
  if (shown !== key) { shown = key; redrawScreen(); markSeen(i); heartbeat(); }
  else redrawScreen(true);
}

function go(i) {
  if (i < 0 || i >= lesson.screens.length) return;
  idx = i; draw(); window.scrollTo(0, 0);
}

function drawBar() {
  const L = live(), i = current(), s = lesson.screens[i];
  const bar = app.querySelector('#bar');
  const yourTurn = L && L.open === i && takesResponse(s);
  if (L) {
    bar.innerHTML = yourTurn
      ? `<div class="statusbar turn"><span>Your turn${s.group ? ' · ' + esc(s.group.toLowerCase()) : ''} · ${esc(TYPE_NAMES[s.type])}</span><span id="timer">${L.ends ? '⏱ ' + mmss(L.ends - backend.now()) + ' left' : ''}</span></div>`
      : `<div class="statusbar live"><span>🔴 Live – following ${esc(cls.teacherName || 'your teacher')}</span><span>Screen ${i + 1} of ${lesson.screens.length}</span></div>`;
    const foot = app.querySelector('#foot');
    foot.innerHTML = s.note ? `<div class="notes-reminder">📓 Copy the <span class="red">red words</span> into section ${esc(s.note)} of your OneNote notes. Your teacher moves to the next screen.</div>` : '';
  } else {
    bar.innerHTML = '';
    app.querySelector('#pos').textContent = `Screen ${i + 1} of ${lesson.screens.length}`;
    app.querySelector('#prev').disabled = i === 0;
    const nx = app.querySelector('#next');
    nx.disabled = i === lesson.screens.length - 1;
  }
}

function drawList() {
  const list = app.querySelector('#list');
  const seen = prog.seen || {};
  list.innerHTML = `<h3>Mission ${lessonInfo(lid).n} · self-paced</h3>
    <p class="muted small">Work through it at your own pace. If your teacher starts leading this lesson, your screen will follow them.</p>
    ${lesson.screens.map((s, i) => `<button class="sl ${i === idx ? 'here' : seen[s.id] ? 'seen' : ''}" data-i="${i}">${i === idx ? '▶' : seen[s.id] ? '✔' : ''} ${i + 1} ${esc(s.title)}${s.note ? ' · ' + esc(s.note) : ''}</button>`).join('')}
    ${prog.done ? '<div class="feedback ok">Mission complete ✔</div>' : ''}`;
  list.querySelectorAll('.sl').forEach(b => b.onclick = () => go(+b.dataset.i));
}

function redrawScreen(soft = false) {
  const el = app.querySelector('#screen'); if (!el) return;
  const L = live(), i = current(), s = lesson.screens[i];
  const r = resp[s.id] || {};
  const reveal = ((cls.reveals || {})[lid] || {})[s.id];
  // A soft redraw (class data changed) keeps what the student is typing unless something they see has changed.
  const sig = JSON.stringify([s.id, !!r.locked, reveal != null, L ? L.open === i : true, L?.game?.code || '', L?.spotlight || '']);
  if (soft && el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  cleanup();
  cleanup = renderScreen(el, s, {
    role: 'student', live: !!L,
    canAnswer: L ? L.open === i : true,
    value: r.v, locked: !!r.locked, key: reveal ?? undefined,
    game: L ? L.game : null, spotlight: L && L.spotlight && L.spotlight.screen === s.id ? L.spotlight.text : null,
    link,
    save: async (v, lock) => {
      try { await backend.set(`responses/${cid}/${lid}/${user.uid}/${s.id}`, { v: JSON.stringify(v), locked: !!lock, at: backend.now() }); }
      catch (e) {
        console.error('Saving the answer failed', e);
        if (!(resp[s.id] && resp[s.id].locked)) toast("Your answer couldn't be saved. Check your connection, or tell your teacher.");
        return;
      }
      if (lock && s.type === 'exit') markSeen(i);
    },
  });
}

function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('show'), 6000);
}

window.addEventListener('beforeunload', () => { clearInterval(beat); clearInterval(tick); });
start();
