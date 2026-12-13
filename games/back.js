// Shared by every game page (games/<game>/index.html and teacher.html): a "Back to the lesson" button in the header.
// Games open in a new tab from the lesson screen, so the button closes this tab and the lesson tab is still there.
// If the browser won't close it (e.g. the page was opened directly), it goes to ?back=<lesson page> instead,
// or to the platform's home page. ?back is only ever a platform page in the same folder, never another site.
const q = new URLSearchParams(location.search);
const raw = q.get('back') || '';
const safe = /^(lesson|lead|teacher|index)\.html(\?[\w=&%.-]*)?$/.test(raw) ? raw : '';
const isTeacherPage = /teacher\.html$/.test(location.pathname);
const home = (isTeacherPage ? 'teacher.html' : 'index.html') + (q.has('demo') ? '?demo' : '');
const target = '../../' + (safe || home);

const bar = document.querySelector('header.bar');
if (bar) {
  const a = document.createElement('a');
  a.href = target;
  a.textContent = safe ? '← Back to the lesson' : '← Securing the Digital World';
  a.title = safe ? 'Close this game tab and go back to the lesson' : 'Go to the platform';
  a.style.cssText = 'color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:6px 12px;border:2px solid rgba(255,255,255,.55);border-radius:8px;white-space:nowrap';
  a.onclick = e => {
    if (!safe) return;            // no lesson to return to: just follow the link
    e.preventDefault();
    window.close();               // works for a tab the lesson opened
    setTimeout(() => { location.href = target; }, 300);  // still here? open the lesson in this tab
  };
  bar.prepend(a);
}
