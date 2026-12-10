// notes.html?l=P05 – the blank notes framework for a lesson, with no sign-in or database.
// Teachers copy it into a OneNote class notebook page, or download it for Word / Google Docs / PDF.
import { loadLesson, lessonInfo } from './lessons.js';
import { renderNotebook } from './notes.js';

const lid = new URLSearchParams(location.search).get('l') || 'P05';
const app = document.getElementById('app');
(async () => {
  let lesson;
  try { lesson = await loadLesson(lid); } catch { app.innerHTML = '<div class="card">This lesson isn\'t available yet.</div>'; return; }
  document.getElementById('sub').textContent = `Notes framework · Lesson ${lessonInfo(lid).n} · ${lesson.title}`;
  app.innerHTML = '<div class="card" id="nb"></div>';
  renderNotebook(app.querySelector('#nb'), lesson, { blank: true, title: `${lessonInfo(lid).n}. ${lesson.title}` });
})();
