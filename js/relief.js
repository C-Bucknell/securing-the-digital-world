// relief.html – relief lessons. The relief teacher types the one-day code the class teacher made.
// Students do the lesson self-paced on their own devices; the relief teacher doesn't teach or project anything.
// This page is a monitor for the relief teacher's own screen:
//   • pick the lesson the class is doing (the class teacher's choice is selected; only self-paced lessons are listed)
//   • a grid: one row per student (alias), one column per screen – seen / working on now / not yet
//   • a short "what to tell the class", the class teacher's note, and a screen-by-screen outline
// The relief teacher signs in anonymously. The relief code carries each student's alias and school login (to check against the roll), and the
// database rules let them read only that class's progress and presence, on that day. No answers, notes or keys.
import { backend } from './backend.js';
import { esc } from './ui.js';
import { LESSONS, loadLesson, lessonInfo } from './lessons.js';
import { TYPE_NAMES, takesResponse } from './activities.js';

const app = document.getElementById('app');
const $ = s => app.querySelector(s);
const ONLINE_MS = 60000;
let user, rc, code, lid, lesson, progress = {}, presence = {}, tick = null, beat = null, offs = [];
const dayName = t => new Date(t).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const site = () => location.href.replace(/relief\.html.*$/, '');
const when = t => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });

function showCode(msg = '') {
  const pre = '';
  app.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto">
    <h2>Relief lesson</h2>
    <p>Type the relief code from the class teacher. It works only on the day and at the times they set.</p>
    <label>Relief code</label><input id="code" class="code" type="text" maxlength="8" autocomplete="off" value="${esc(pre)}" style="text-transform:uppercase;letter-spacing:4px">
    <button id="go" style="width:100%;margin-top:14px">Start</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
    <p class="muted small" style="margin-top:14px">Students work through the lesson on their own devices, at their own pace. You don't need to teach it: this page shows you how far each student has got.</p></div>`;
  $('#code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  const go = () => start($('#code').value.trim());
  $('#go').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); };
}

async function start(c) {
  if (c.length !== 8) return showCode('The relief code has 8 letters and numbers.');
  if ($('#go')) $('#go').disabled = true;
  try {
    user = await backend.init();
    if (user && user.provider !== 'anonymous') {
      return showCode(`This browser is signed in as ${user.email || 'a platform user'}. Sign out of the platform first (or use a private window), then try again.`);
    }
    if (!user) user = await backend.signInRelief();
    rc = await backend.get('reliefCodes/' + c);
    const now = backend.now();
    if (!rc) return showCode("That code isn't right, or the class teacher has cancelled it.");
    if (now < rc.from) return showCode(`That code starts at ${when(rc.from)} on ${dayName(rc.from)}.`);
    if (now >= rc.expires) return showCode(`That code has ended. It worked until ${when(rc.expires + 1000)} on ${dayName(rc.expires)}.`);
    await backend.set('reliefSessions/' + user.uid, { code: c, cid: rc.cid, at: now });
    // Roster and note are only readable during the code's time window (codes made before Dec 2026 kept them in the code).
    const data = (await backend.get('reliefData/' + c).catch(() => null)) || {};
    rc.roster = data.roster || rc.roster || {}; rc.note = data.note || rc.note || '';
    code = c; await logUse();
  } catch (e) { console.error(e); return showCode("Couldn't start the relief lesson. Check the code and the internet connection."); }
  sessionStorage.setItem('sdw-relief-code', c);
  await pickLesson(sessionStorage.getItem('sdw-relief-lesson') || rc.lid);
  offs = [backend.on(`progress/${rc.cid}`, p => { progress = p || {}; grid(); }),
    backend.on(`presence/${rc.cid}`, p => { presence = p || {}; grid(); })];
  tick = setInterval(() => { if (backend.now() >= rc.expires) return ended(); grid(); }, 20000);
  beat = setInterval(() => backend.update(`reliefUses/${code}/${user.uid}`, { last: backend.now() }).catch(() => {}), 60000);
}

// Lessons the class can do on its own today: the one the class teacher chose, plus any other self-paced lesson.
const choices = () => LESSONS.filter(l => l.ready && (l.id === rc.lid || (rc.lessons || {})[l.id] === 'open'));

async function pickLesson(id) {
  if (!choices().some(l => l.id === id)) id = rc.lid;
  lid = id; sessionStorage.setItem('sdw-relief-lesson', lid);
  lesson = await loadLesson(lid);
  document.getElementById('sub').textContent = `Relief lesson · ${rc.className} · ${lessonInfo(lid).n}. ${lesson.title}`;
  layout(); grid();
}

function layout() {
  const info = lessonInfo(lid);
  const hasNotes = Object.keys(lesson.notes || {}).length, hasGame = lesson.screens.some(s => s.type === 'game');
  app.innerHTML = `<div class="relief">
    <div class="card"><div class="row" style="align-items:center;gap:12px">
      <h2 class="col" style="margin:0">${esc(rc.className)} · relief lesson</h2>
      <label style="margin:0">Lesson</label>
      <select id="lesson">${choices().map(l => `<option value="${l.id}" ${l.id === lid ? 'selected' : ''}>${l.n}. ${esc(l.title)}${l.id === rc.lid ? ' (set by the class teacher)' : ''}</option>`).join('')}</select>
      <button class="small ghost" id="finish">Finish – sign out</button></div>
      ${rc.note ? `<div class="relief-note"><b>Note from the class teacher:</b><br>${esc(rc.note).replace(/\n/g, '<br>')}</div>` : ''}
      <details class="relief-tell" ${sessionStorage.getItem('sdw-relief-told') ? '' : 'open'}><summary><b>What to tell the class</b></summary>
        <ol>
          <li>Sign in at <b>${esc(site())}</b> and open <b>Mission ${info.n}: ${esc(lesson.title)}</b>.</li>
          <li>Work through every screen with <b>Next ▶</b>, at your own pace. Answer each activity and click <b>Lock in</b>.</li>
          ${hasNotes ? '<li>Fill in the red words in <b>📓 My notes</b> as you go.</li>' : ''}
          ${hasGame ? '<li>For the game, click <b>Play the solo version</b>.</li>' : ''}
          <li>Finish with the <b>exit ticket</b>. Finished early? Go back over anything you found hard.</li>
        </ol></details>
    </div>
    <div class="card">
      <div id="stats"></div>
      <div class="legend"><span><i class="c seen"></i> Done</span><span><i class="c here"></i> Working on now</span><span><i class="c away"></i> Was here (not connected)</span><span><i class="c none"></i> Not yet</span></div>
      <div class="table-wrap" id="grid"></div>
      <p class="muted small">Updates by itself. Each student's school login is shown so you can check against the roll. You see which screens each student has reached, never their answers. Hover over a column number for the screen's name.</p>
    </div>
    <div class="card"><details><summary><b>What's on each screen</b> <span class="muted small">(if a student asks what to do)</span></summary>
      <table class="prog small-table" style="margin-top:8px"><tr><th>#</th><th>Screen</th><th>What students do</th></tr>
      ${lesson.screens.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.title)}</td><td>${s.type === 'slide' ? 'Read' : esc(TYPE_NAMES[s.type])}${takesResponse(s) ? ' – answer and lock in' : ''}${s.type === 'game' ? ' – solo version' : ''}</td></tr>`).join('')}
      </table></details></div></div>`;
  $('#lesson').onchange = e => pickLesson(e.target.value);
  $('.relief-tell').ontoggle = () => sessionStorage.setItem('sdw-relief-told', '1');
  $('#finish').onclick = async () => {
    clearInterval(tick); clearInterval(beat);
    await backend.remove('reliefSessions/' + user.uid).catch(() => {});
    ['sdw-relief-code', 'sdw-relief-lesson', 'sdw-relief-told'].forEach(k => sessionStorage.removeItem(k));
    await backend.signOut().catch(() => {});
    app.innerHTML = '<div class="card center" style="max-width:560px;margin:30px auto"><h2>All done</h2><p>Thanks for looking after the class! You can close this page.</p></div>';
  };
}

// The class teacher sees when the code was used and on what kind of device (from the browser: no IP address or location).
function device() {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'a browser';
  const os = /iPad|iPhone/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : 'unknown';
  return `${b} on ${os}`;
}
async function logUse() {
  const p = `reliefUses/${code}/${user.uid}`, now = backend.now();
  try { await backend.update(p, { last: now }); } catch { /* first time on this device */ }
  await backend.set(p, { first: now, last: now, dev: device() }).catch(() => {}); // refused (keeps the first time) if this device has used it before
}
function ended() {
  clearInterval(tick); clearInterval(beat); offs.forEach(f => typeof f === 'function' && f());
  backend.remove('reliefSessions/' + user.uid).catch(() => {});
  ['sdw-relief-code', 'sdw-relief-lesson', 'sdw-relief-told'].forEach(k => sessionStorage.removeItem(k));
  app.innerHTML = `<div class="card center" style="max-width:560px;margin:30px auto"><h2>The relief lesson has finished</h2><p>This relief code stopped working at ${when(rc.expires + 1000)}. Thanks for looking after the class! You can close this page.</p></div>`;
}

function grid() {
  const el = document.getElementById('grid'); if (!el || !lesson) return;
  const now = backend.now(), n = lesson.screens.length;
  // roster entries are { a: alias, e: school login }
  const roster = Object.entries(rc.roster || {}).map(([u, r]) => [u, typeof r === 'string' ? { a: r, e: '' } : r]).sort((x, y) => (x[1].e || x[1].a).localeCompare(y[1].e || y[1].a));
  const rows = roster.map(([uid, { a: alias, e: login }]) => {
    const p = ((progress[uid] || {})[lid]) || {};
    const pr = presence[uid];
    const online = pr && pr.lessonId === lid && now - (pr.at || 0) < ONLINE_MS;
    const seen = p.seen || {};
    const cur = online ? pr.screen : null;
    const done = !!p.done;
    const count = lesson.screens.filter(s => seen[s.id]).length;
    const status = done ? '<span class="t-green">✔ Finished</span>' : online ? 'Working' : count ? `<span class="muted">Not connected${p.at ? ' · last ' + when(p.at) : ''}</span>` : '<span class="t-red">Not started</span>';
    const cells = lesson.screens.map((s, i) => {
      const c = i === cur ? 'here' : seen[s.id] ? 'seen' : (!online && i === p.screen && count) ? 'away' : 'none';
      return `<td class="rc"><i class="c ${c}" title="${i + 1}. ${esc(s.title)}"></i></td>`;
    }).join('');
    return { alias, online, done, count, started: count > 0, html: `<tr><td>${esc(login)}</td><td><b>${esc(alias)}</b></td>${cells}<td class="center">${count}/${n}</td><td>${status}</td></tr>` };
  });
  el.innerHTML = roster.length ? `<table class="prog relief-grid"><tr><th>School login</th><th>Alias</th>${lesson.screens.map((s, i) => `<th title="${esc(s.title)}">${i + 1}</th>`).join('')}<th>Seen</th><th>Now</th></tr>
    ${rows.map(r => r.html).join('')}</table>` : '<p class="muted">This class has no students yet.</p>';
  const working = rows.filter(r => r.online).length, done = rows.filter(r => r.done).length, notStarted = rows.filter(r => !r.started && !r.online).length;
  const stats = document.getElementById('stats');
  if (stats) stats.innerHTML = `<div class="relief-stats">
      <div><b>${working}</b> / ${roster.length}<br><span class="muted small">working now</span></div>
      <div><b>${done}</b><br><span class="muted small">finished</span></div>
      <div><b>${notStarted}</b><br><span class="muted small">not started</span></div></div>
    ${notStarted ? `<div class="feedback info" style="margin:8px 0">${notStarted} student${notStarted > 1 ? 's haven\'t' : ' hasn\'t'} opened the lesson yet. Check they've signed in and opened Mission ${lessonInfo(lid).n}.</div>` : ''}`;
}

(async () => {
  // A link with ?code= starts straight away. The code is then taken out of the address bar.
  const fromLink = (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (fromLink) { const u = new URL(location.href); u.searchParams.delete('code'); history.replaceState(null, '', u.pathname + u.search.replace(/demo=(&|$)/, 'demo$1')); }
  const saved = fromLink || sessionStorage.getItem('sdw-relief-code');
  showCode();
  if (saved) { app.querySelector('#code').value = saved; start(saved); }
})();
