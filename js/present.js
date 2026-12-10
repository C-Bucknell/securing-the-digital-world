// Presenter window: shows the class's live screen, big, with no teacher controls or student data.
// present.html?c=<classId>&l=<lessonId> – opened from the lead view; drag it to the projector and press F for full screen.
// Arrow keys here also move the class (handy with a presentation clicker).
import { backend } from './backend.js';
import { link, loadAccess } from './ui.js';
import { loadLesson } from './lessons.js';
import { renderScreen } from './activities.js';

const q = new URLSearchParams(location.search);
const cid = q.get('c'), lid = q.get('l');
const app = document.getElementById('app');
let lesson, cls = null, shown = '', cleanup = () => {};

const live = () => (cls && cls.live && cls.live.lessonId === lid ? cls.live : null);

function draw() {
  const L = live();
  if (!L) { shown = ''; cleanup(); app.innerHTML = `<div class="present-wait">${cls ? `${cls.name} · waiting for the lesson to start` : 'Loading…'}</div>`; return; }
  const i = Math.min(L.screen || 0, lesson.screens.length - 1), s = lesson.screens[i];
  const reveal = ((cls.reveals || {})[lid] || {})[s.id];
  const sig = JSON.stringify([i, reveal != null, L.open === i, L.game?.code || '', L.spotlight?.text || '']);
  if (sig === shown) return;
  shown = sig; cleanup();
  app.innerHTML = `<div class="card lesson-card present-card" id="screen"></div>
    <div class="present-foot"><span>${cls.name} · Screen ${i + 1} of ${lesson.screens.length}</span>${L.open === i ? '<span class="pill go">Your turn – answer on your device</span>' : ''}<span class="muted">F full screen · ← →</span></div>`;
  cleanup = renderScreen(app.querySelector('#screen'), s, {
    role: 'projector', key: reveal ?? undefined, game: L.game || null, link,
    spotlight: L.spotlight && L.spotlight.screen === s.id ? L.spotlight.text : null,
  });
}

(async () => {
  const user = await backend.init();
  if (!user || !(await loadAccess(user)).isTeacher) { app.innerHTML = `<div class="card">Sign in as the class teacher first (<a href="${link('teacher.html')}">teacher page</a>).</div>`; return; }
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  backend.on('classes/' + cid, c => { cls = c; draw(); });
  document.addEventListener('keydown', e => {
    const L = live(); if (!L) return;
    const go = n => { if (n >= 0 && n < lesson.screens.length) backend.update(`classes/${cid}/live`, { screen: n, open: null, ends: null }); };
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go((L.screen || 0) + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) go((L.screen || 0) - 1);
    if (e.key.toLowerCase() === 'f') document.documentElement.requestFullscreen?.();
  });
})();
