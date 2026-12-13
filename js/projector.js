// Projector mode: shows a lesson's screens with no sign-in and no database.
// projector.html?l=<lessonId>  – arrow keys or the buttons move between screens; N shows teacher notes.
import { esc, link } from './ui.js';
import { loadLesson, lessonInfo } from './lessons.js';
import { renderScreen } from './activities.js';

const app = document.getElementById('app');
const lid = new URLSearchParams(location.search).get('l') || 'P05';
const back = new URLSearchParams(location.search).get('c');
const backBtn = `<a class="btn back-btn" href="${link('teacher.html', back ? { c: back } : {})}">← Back to ${back ? 'class' : 'My classes'}</a>`;
let lesson, i = 0, notes = false, cleanup = () => {};

function draw() {
  cleanup();
  const s = lesson.screens[i];
  app.innerHTML = `<div class="card lesson-card projector-page" id="screen"></div>
    <div class="controls">${backBtn}<button class="ghost" id="prev" ${i === 0 ? 'disabled' : ''}>◀ Previous</button>
    <span class="pos">Screen ${i + 1} of ${lesson.screens.length}</span>
    <button id="next" ${i === lesson.screens.length - 1 ? 'disabled' : ''}>Next ▶</button><span class="gap"></span>
    <button class="ghost" id="notes">${notes ? 'Hide' : 'Show'} teacher notes (N)</button><button class="ghost" id="full">Full screen (F)</button></div>
    ${notes && s.teacher ? `<div class="teacher-note"><b>Teacher notes:</b> ${esc(s.teacher)}</div>` : ''}`;
  cleanup = renderScreen(app.querySelector('#screen'), s, { role: 'projector', link: x => x });
  app.querySelector('#prev').onclick = () => move(-1);
  app.querySelector('#next').onclick = () => move(1);
  app.querySelector('#notes').onclick = () => { notes = !notes; draw(); };
  app.querySelector('#full').onclick = () => app.querySelector('#screen').requestFullscreen?.();
}
function move(d) { const n = i + d; if (n >= 0 && n < lesson.screens.length) { i = n; draw(); } }
document.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea')) return;
  if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); move(1); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) move(-1);
  if (e.key.toLowerCase() === 'n') { notes = !notes; draw(); }
  if (e.key.toLowerCase() === 'f') app.querySelector('#screen').requestFullscreen?.();
});

(async () => {
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  document.getElementById('sub').textContent = `Projector · Lesson ${lessonInfo(lid).n} · ${lesson.title}`;
  draw();
})();
