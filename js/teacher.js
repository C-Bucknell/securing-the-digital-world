import { backend, DEMO, friendlyLogin } from './backend.js';
import { esc, makeJoinCode, fmtDate, toCSV, download, loadAccess, showDemoBanner, link } from './ui.js';
import { LESSONS, LESSON_STATES, lessonState } from './lessons.js';
import { UNIT_NAME, REQUEST_EMAIL_TO, PRIMARY_OWNER } from './config.js';
import { startLeading, stopLeading } from './live.js';
import { renderProgress, renderAttendance } from './classdata.js';

const app = document.getElementById('app');
const who = document.getElementById('who');
const $ = s => app.querySelector(s);
let user = null, access = null, unsub = [], tab = 'classes', screen = '';

showDemoBanner();
const clearSubs = () => { unsub.forEach(u => u()); unsub = []; };

const RELIEF_PAD = 10 * 60000;             // relief links work 10 minutes either side of the lesson
const RELIEF_KEEP = 7 * 24 * 3600000;      // ended relief codes are kept (with their usage) for a week
const reliefCleaning = new Set();
const tm = t => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
// Relief link with the code built in: the relief page starts straight away.
const reliefUrl = code => new URL(link('relief.html', { code }), location.href).href;

function alertBox(msg) {
  const d = document.createElement('div'); d.className = 'feedback bad'; d.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:50';
  d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
}

// Two-click confirm without browser dialogs.
function confirmButton(btn, label, action) {
  btn.onclick = () => {
    if (btn.dataset.armed) return action();
    btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label; btn.classList.add('warn');
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove('warn'); } }, 4000);
  };
}

// Browser Back / Forward between My classes and a class page.
window.addEventListener('popstate', () => { if (screen !== 'home' && screen !== 'class') return; clearSubs(); screen = ''; showHome(); });

async function start() {
  user = await backend.init();
  backend.onAuth(u => { const changed = (u && u.uid) !== (user && user.uid); user = u; if (changed || !screen) route(); });
  route();
}

async function route() {
  clearSubs();
  if (!user) { who.innerHTML = ''; return showSignIn(); }
  who.innerHTML = `<span>${esc(user.email)}</span> <button class="small ghost light" id="signout">Sign out</button>`;
  document.getElementById('signout').onclick = () => backend.signOut();
  access = await loadAccess(user);
  if (access.isTeacher) return showHome();
  if (!access.teacher) return showRequest();
  showPending();
}

function showSignIn(msg = '') {
  screen = 'signin';
  app.innerHTML = `<div class="card" style="max-width:520px;margin:30px auto">
    <h2>Teacher sign-in</h2>
    <p class="muted">Sign in with your school Microsoft account. New teachers request access, and an administrator approves it.</p>
    ${DEMO ? `<label>Demo email</label><input id="demoEmail" type="text" placeholder="owner@demo is the platform owner">
      <label>Demo name</label><input id="demoName" type="text" placeholder="e.g. Ms Smith">` : ''}
    <button id="ms" class="ms-btn" style="width:100%;margin-top:12px"><span class="ms-logo"></span> Sign in with Microsoft</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
    <p class="muted small" style="margin-top:14px">Students sign in on the <a href="${link('index.html')}">student page</a>.</p></div>`;
  $('#ms').onclick = async () => {
    try { await backend.signInMicrosoft(DEMO ? $('#demoEmail').value : undefined, DEMO ? $('#demoName').value : undefined); }
    catch (e) { showSignIn(e.message || 'Sign-in was cancelled.'); }
  };
}

/* ---------------- access requests ---------------- */
async function showRequest(msg = '') {
  screen = 'request';
  const schools = (await backend.get('schools')) || {};
  app.innerHTML = `<div class="card" style="max-width:640px;margin:20px auto">
    <h2>Request teacher access</h2>
    <p class="muted">Signed in as <b>${esc(user.email)}</b>. An administrator checks every request.</p>
    <label>Your name</label><input id="name" type="text" maxlength="80" value="${esc(user.displayName || '')}">
    <label>School</label><select id="school"><option value="">Choose your school…</option>
      ${Object.entries(schools).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, s]) => `<option value="${id}">${esc(s.name)}</option>`).join('')}
      <option value="__other">My school isn't listed</option></select>
    <div id="otherBox" class="hidden"><label>School name and suburb</label><input id="schoolText" type="text" maxlength="100"></div>
    <label>Role / subjects</label><input id="role" type="text" maxlength="100" placeholder="e.g. Digital Technologies teacher">
    <label>Year levels</label><input id="years" type="text" maxlength="40" placeholder="e.g. Year 8">
    <label>How you plan to use it</label><textarea id="use" rows="2" maxlength="300"></textarea>
    <button id="send" style="width:100%;margin-top:12px">Send request</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}</div>`;
  $('#school').onchange = e => $('#otherBox').classList.toggle('hidden', e.target.value !== '__other');
  $('#send').onclick = async () => {
    const v = id => ($('#' + id).value || '').trim();
    const sid = v('school');
    const schoolName = sid === '__other' ? v('schoolText') : (schools[sid] && schools[sid].name) || '';
    const req = { status: 'pending', name: v('name'), email: user.email, school: schoolName, role: v('role'), years: v('years'), use: v('use'), requestedAt: backend.now() };
    if (sid && sid !== '__other') req.schoolId = sid;
    if (!req.name || !schoolName || !req.role || !req.use) return showRequest('Fill in your name, school, role and how you plan to use it.');
    try { await backend.set('teachers/' + user.uid, req); }
    catch (e) { return showRequest('Could not send the request: ' + e.message); }
    access.teacher = req; showPending(true);
  };
}

function requestEmail(t) {
  const body = ['Hi Chris,', '', `I would like teacher access to ${UNIT_NAME}.`, '',
    'Name: ' + t.name, 'Email: ' + t.email, 'School: ' + t.school, 'Role: ' + t.role, 'Year levels: ' + (t.years || '-'),
    'Planned use: ' + t.use, 'Account ID: ' + user.uid, '', 'Thanks'].join('\n');
  return 'mailto:' + REQUEST_EMAIL_TO + '?subject=' + encodeURIComponent(`${UNIT_NAME} teacher access – ${t.name} (${t.school})`) + '&body=' + encodeURIComponent(body);
}

function showPending(justSent = false) {
  screen = 'pending';
  const t = access.teacher;
  const msgs = { pending: 'Your request is waiting for approval.', rejected: 'Your request was not approved. Contact the platform owner if you think this is a mistake.', deactivated: 'Your teacher access has been switched off. Contact the platform owner.' };
  app.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto"><h2>${t.status === 'pending' ? 'Request sent' : 'No teacher access'}</h2>
    <p>${esc(msgs[t.status] || msgs.pending)}</p>
    ${t.status === 'pending' ? `<p class="muted">To speed it up, email the platform owner your request.</p><a class="btn" href="${requestEmail(t)}">Email my request</a>` : ''}
    ${justSent ? '<div class="feedback ok">Saved.</div>' : ''}</div>`;
  unsub.push(backend.on('teachers/' + user.uid, v => { if (v && v.status === 'active') route(); }));
}

/* ---------------- home ---------------- */
function showHome() {
  // teacher.html?c=<class> opens that class (the lead view links back here).
  const want = new URLSearchParams(location.search).get('c');
  if (want) { if (screen !== 'class') openClass(want); return; }
  // teacher.html?tab=admin is the Administration tab, so Back, Forward and refresh keep the tab you were on.
  tab = new URLSearchParams(location.search).get('tab') === 'admin' && access.isAdmin ? 'admin' : 'classes';
  screen = 'home';
  clearSubs();
  app.innerHTML = `<div class="tabs">
      <button class="tab ${tab === 'classes' ? 'on' : ''}" data-t="classes">My classes</button>
      ${access.isAdmin ? `<button class="tab ${tab === 'admin' ? 'on' : ''}" data-t="admin">Administration</button>` : ''}
      <a class="btn ghost small" href="${link('assessments.html')}" target="_blank" style="margin-left:auto;align-self:center">📝 Tests and marking guides</a>
      <a class="btn ghost small" href="${link('unit-plan.html')}" target="_blank" style="align-self:center">📘 Unit plan</a>
    </div><div id="body" class="card"></div>`;
  app.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    if (b.dataset.t === tab) return;
    history.pushState({ home: true }, '', link('teacher.html', b.dataset.t === 'admin' ? { tab: 'admin' } : {}));
    showHome();
  });
  if (tab === 'admin' && access.isAdmin) renderAdmin(); else renderClasses();
}

async function renderClasses(msg = '') {
  const body = $('#body');
  const ids = Object.keys((await backend.get('teacherClasses/' + user.uid)) || {});
  const allClasses = (await Promise.all(ids.map(async id => ({ id, c: await backend.get('classes/' + id) })))).filter(x => x.c);
  const classes = allClasses.filter(x => !x.c.archived), archived = allClasses.filter(x => x.c.archived);
  const schools = access.isAdmin ? ((await backend.get('schools')) || {}) : null;
  if (!body.isConnected) return; // the teacher opened a class while this list was loading
  const mySchool = access.teacher && access.teacher.schoolId;
  const yr = new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0);
  body.innerHTML = `
    <div class="row">
      <div class="col" style="flex:2 1 420px"><h2>My classes</h2>
        ${classes.length ? `<table class="prog"><tr><th>Class</th><th>Year / semester</th><th>Joining code</th><th></th></tr>
          ${classes.map(({ id, c }) => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.year)} · Sem ${esc(c.semester)}</td>
            <td class="mono">${esc(c.joinCode)}</td><td><button class="small" data-open="${id}">Open</button></td></tr>`).join('')}</table>`
          : '<p class="muted">No classes yet. Create one to get a joining code.</p>'}
        ${archived.length ? `<details style="margin-top:14px"><summary><b>Archived classes (${archived.length})</b></summary>
          <table class="prog"><tr><th>Class</th><th>Year / semester</th><th></th></tr>${archived.map(({ id, c }) => `<tr><td>${esc(c.name)}</td>
            <td>${esc(c.year)} · Sem ${esc(c.semester)}</td><td><button class="small ghost" data-open="${id}">Open</button> <button class="small" data-restore="${id}">Restore</button></td></tr>`).join('')}</table></details>` : ''}
      </div>
      <div class="col"><h2>Create a class</h2>
        <label>Class name</label><input id="cname" type="text" maxlength="40" placeholder="e.g. 8DTEA">
        <div class="row" style="gap:10px"><div class="col" style="flex:1 1 100px"><label>Year</label><input id="cyear" type="number" value="${yr}"></div>
          <div class="col" style="flex:1 1 100px"><label>Semester</label><select id="csem"><option>1</option><option>2</option></select></div></div>
        ${access.isAdmin ? `<label>School</label><select id="cschool">${Object.entries(schools).map(([id, s]) => `<option value="${id}" ${id === mySchool ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
          ${Object.keys(schools).length ? '' : '<p class="muted small">Add a school on the Administration tab first.</p>'}` : ''}
        <button id="create" style="width:100%;margin-top:12px">Create class</button>
        ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
      </div>
    </div>`;
  body.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openClass(b.dataset.open, 'overview', true));
  body.querySelectorAll('[data-restore]').forEach(b => b.onclick = async () => { await backend.update('classes/' + b.dataset.restore, { archived: null }); renderClasses(); });
  $('#create').onclick = async () => {
    const name = $('#cname').value.trim();
    const schoolId = access.isAdmin ? ($('#cschool') && $('#cschool').value) : mySchool;
    if (!name) return renderClasses('Type a class name.');
    if (!schoolId) return renderClasses('Your account has no school yet. Ask the platform owner to set it.');
    let code, tries = 0;
    do { code = makeJoinCode(); tries++; } while ((await backend.get('joinCodes/' + code)) && tries < 20);
    const cid = await backend.push('classes', {
      name, year: Number($('#cyear').value) || yr, semester: Number($('#csem').value) || 1, unit: 'sdw', unitName: UNIT_NAME,
      schoolId, teacherUid: user.uid, teacherName: (access.teacher && access.teacher.name) || user.displayName || user.email,
      joinCode: code, open: true, createdAt: backend.now(), lessons: { P01: 'locked' },
    }).catch(e => { renderClasses('Could not create the class: ' + e.message); return null; });
    if (!cid) return;
    await backend.set('joinCodes/' + code, { classId: cid, schoolId });
    await backend.set(`teacherClasses/${user.uid}/${cid}`, true);
    openClass(cid, 'overview', true);
  };
}

/* ---------------- one class ---------------- */
// push: opened from My classes, so it gets its own history entry and the browser's Back button returns to My classes.
function openClass(cid, classTab = 'overview', push = false) {
  clearSubs();
  screen = 'class';
  const url = link('teacher.html', { c: cid });
  if (push) history.pushState({ home: true }, '', url); else history.replaceState(history.state, '', url);
  let cls = null, members = {}, drawnTab = '';
  const keyCounts = {};
  LESSONS.filter(l => l.ready).forEach(l => backend.get('lessonKeys/' + l.id)
    .then(k => { keyCounts[l.id] = Object.keys(k || {}).length; if (classTab === 'overview') render(); }).catch(() => {}));
  const render = () => {
    if (!cls) return;
    if (classTab !== 'overview') {
      // Progress and Attendance load their data once when opened (Refresh reloads), so they don't jump while you read.
      if (drawnTab === classTab) return;
      drawnTab = classTab;
      app.innerHTML = classHead() + '<div class="card" id="cdata"></div>';
      wireHead();
      const ctx = { cid, cls, members };
      (classTab === 'progress' ? renderProgress : renderAttendance)(app.querySelector('#cdata'), ctx);
      return;
    }
    drawnTab = '';
    const states = cls.lessons || {};
    const live = cls.live && cls.live.lessonId ? cls.live : null;
    const rows = Object.entries(members).sort((a, b) => a[1].alias.localeCompare(b[1].alias));
    const origin = location.href.replace(/teacher\.html.*$/, '');
    // Relief codes: a one-day code that lets a relief teacher lead one lesson, without seeing any student data.
    const reliefCard = () => {
      const now = backend.now();
      // Ended codes stay listed for a week (so you can check when they were used), then are deleted when you open the class.
      const codes = Object.entries(cls.relief || {}).filter(([, r]) => r.expires > now - RELIEF_KEEP).sort((a, b) => a[1].from - b[1].from);
      const ready = LESSONS.filter(l => l.ready);
      const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const today = new Date(now), last = new Date(now); last.setDate(last.getDate() + 14); // two school weeks ahead (the rules allow up to 15 days)
      const times = []; for (let m = 7 * 60; m <= 18 * 60; m += 5) times.push(m);
      const timeOpts = sel => times.map(m => `<option value="${m}" ${m === sel ? 'selected' : ''}>${esc(tm(new Date(2000, 0, 1, Math.floor(m / 60), m % 60)))}</option>`).join('');
      const dayName = d => d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' });
      const when = r => `${dayName(new Date(r.start || r.from))}, ${tm(r.start || r.from)}–${tm(r.end || r.expires + 1000)}`;
      return `<div class="card"><h2>Relief codes</h2>
        <p class="muted small">Away? Make a code for the relief teacher. Students do the lesson <b>self-paced</b>, so the relief teacher doesn't teach or project anything. It works only on the day and between the times you set. They click the link in the instructions (it has the code built in), or go to <b>${esc(origin)}relief.html</b> and type the code.
          They see what to tell the class and a grid of each student (alias and school login, to check against the roll) against each screen of the lesson: done, working on now, or not yet. They can switch to another self-paced lesson if needed.
          They never see answers, notes, attendance or answer keys. Tip: set <b>Answers</b> to Released if students should see right or wrong.</p>
        ${codes.length ? `<table class="prog"><tr><th>Code</th><th>Lesson</th><th>When</th><th>Used</th><th></th></tr>${codes.map(([code, r]) => {
          const l = LESSONS.find(x => x.id === r.lid) || {};
          return `<tr><td class="mono"><b>${esc(code)}</b></td><td>${l.n}. ${esc(l.title || r.lid)}</td><td>${esc(when(r))}${r.expires <= now ? ' <b class="muted">· Ended</b>' : ''}</td><td class="small" data-relief-uses="${esc(code)}"><span class="muted">…</span></td>
            <td>${r.expires > now ? `<a class="small" href="${esc(reliefUrl(code))}" target="_blank" rel="noopener">Open link</a> <button class="small ghost" data-relief-copy="${esc(code)}">Copy instructions</button> <button class="small ghost" data-relief-cancel="${esc(code)}">Cancel code</button>`
              : `<button class="small ghost" data-relief-cancel="${esc(code)}">Remove</button>`}</td></tr>`; }).join('')}</table>` : ''}
        <div class="row" style="gap:10px;align-items:flex-end;margin-top:8px">
          <div><label>Lesson</label><select id="rlLesson">${ready.map(l => `<option value="${l.id}">${l.n}. ${esc(l.title)}</option>`).join('')}</select></div>
          <div><label>Date</label><input type="date" id="rlDay" value="${ymd(today)}" min="${ymd(today)}" max="${ymd(last)}"></div>
          <div><label>Lesson starts</label><select id="rlFrom">${timeOpts(8 * 60 + 30)}</select></div>
          <div><label>Lesson ends</label><select id="rlTo">${timeOpts(8 * 60 + 35)}</select></div>
          <div><button id="rlMake">Make relief code</button></div></div>
        <p class="muted small" style="margin:4px 0 0">Set the lesson's start and end times. The link works from ${RELIEF_PAD / 60000} minutes before the start until ${RELIEF_PAD / 60000} minutes after the end, and not at any other time.</p>
        <label>Note for the relief teacher <span class="muted">(optional – e.g. seating, who to watch, early finishers)</span></label>
        <textarea id="rlNote" rows="2" maxlength="600" placeholder="Don't include student names or personal details."></textarea>
        <div id="rlMsg"></div></div>`;
    };
    const reliefText = code => {
      const url = reliefUrl(code);
      const r = (cls.relief || {})[code]; const l = LESSONS.find(x => x.id === r.lid) || {};
      return `Relief lesson for ${cls.name}: ${l.n}. ${l.title}\n\nStudents work through this lesson on their own devices, at their own pace. You don't need to teach it or project anything.\n\n1. On any computer, open this link: ${url}\n2. Read out "What to tell the class".\n3. Keep an eye on the grid: it shows how far each student has got and who hasn't started.\n\nIf the link doesn't open, go to ${origin}relief.html and type the relief code: ${code}\n\nPlease don't forward the link: it shows student logins. It works on ${new Date(r.from).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}, ${tm(r.from)} to ${tm(r.expires + 1000)} only${r.start ? ` (the lesson is ${tm(r.start)} to ${tm(r.end)})` : ''}.`;
    };
    // Answers menu: Hidden (none shown), Released (all shown) or "Some shown" (revealed one by one while leading).
    const answersMenu = lid => {
      const n = Object.keys((cls.reveals || {})[lid] || {}).length;
      const total = (keyCounts[lid] ?? null);
      if (total === 0) return '<span class="muted small">Nothing to mark</span>';
      const state = !n ? 'hidden' : total != null && n >= total ? 'released' : 'some';
      return `<select data-answers="${lid}" title="Whether students see right/wrong after locking in">
        <option value="hidden" ${state === 'hidden' ? 'selected' : ''}>Hidden</option>
        ${state === 'some' ? `<option value="some" selected disabled>${n} shown</option>` : ''}
        <option value="released" ${state === 'released' ? 'selected' : ''}>Released</option></select>`;
    };
    app.innerHTML = classHead() + `
    <div class="row" style="margin-top:12px">
      <div class="col card center" style="flex:0 0 320px"><div class="muted">${esc(cls.name)} · joining code</div>
        <div class="big-code">${esc(cls.joinCode)}</div>
        <div class="muted small" style="word-break:break-all">Students go to<br><b>${esc(origin)}</b></div>
        <label class="check" style="justify-content:center"><input type="checkbox" id="open" ${cls.open ? 'checked' : ''}> Open for new students</label>
        <label style="margin-top:12px">Where students write their notes</label>
        <select id="notesApp"><option value="platform" ${cls.notesApp !== 'onenote' ? 'selected' : ''}>On this platform (My notes)</option>
          <option value="onenote" ${cls.notesApp === 'onenote' ? 'selected' : ''}>In OneNote</option></select>
        <p class="muted small" style="text-align:left">${cls.notesApp === 'onenote'
          ? '<b>In OneNote:</b> My notes gives students the blank notes pages to paste into OneNote, and slides tell them to write the red words in OneNote. Nothing is saved here, so the Notes column in Progress stays empty.'
          : '<b>On this platform:</b> students fill the blanks and their own notes in My notes. It saves as they type, you can see how many blanks they\'ve filled in Progress, and they can still copy or download it to OneNote, Word or PDF.'}</p>
      </div>
      <div class="col card"><h2>Lessons</h2>
        <p class="muted small"><b>Locked:</b> students can't see it. <b>Teacher-led only:</b> students can join only while you lead it. <b>Self-paced:</b> students can work through it any time (to catch up, or when you're away), and you can still lead it.
          <b>Answers</b> controls whether students see right/wrong after locking in: <b>Hidden</b> until you reveal each one while leading, or <b>Released</b> for every activity at once.</p>
        ${live ? `<div class="feedback info">Leading now: <b>${esc((LESSONS.find(l => l.id === live.lessonId) || {}).title || '')}</b>
          <a class="btn small-btn" href="${link('lead.html', { c: cid, l: live.lessonId })}">Open lead view</a> <button class="small warn" id="stopLead">Stop leading</button></div>` : ''}
        <table class="prog"><tr><th>#</th><th>Mission</th><th>Availability</th><th>Answers</th><th></th></tr>
        ${LESSONS.map(l => { const st = lessonState(states[l.id]); return `<tr><td>${l.n}</td><td>${l.icon} ${esc(l.title)}</td><td><select data-lesson="${l.id}">
          ${Object.entries(LESSON_STATES).map(([k, v]) => `<option value="${k}" ${st === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
          <td>${l.ready && st !== 'locked' ? answersMenu(l.id) : ''}</td>
          <td>${!l.ready ? '<span class="muted small">Content coming</span>' : st !== 'locked' ? (live && live.lessonId === l.id ? '<span class="pill go">Leading</span>' : `<button class="small" data-lead="${l.id}">Lead</button>`) : ''}
            ${l.ready ? ` <a class="small" href="${link('projector.html', { l: l.id, c: cid })}" target="_blank" title="Works with no database">Projector</a>
              ${l.noNotes ? '' : `· <a class="small" href="${link('notes.html', { l: l.id, c: cid })}" title="Blank notes framework to copy into OneNote or download">Notes</a>`}` : ''}</td></tr>`; }).join('')}</table>
      </div>
    </div>
    ${reliefCard()}
    <div class="card"><div class="row" style="align-items:center"><h2 class="col" style="margin:0">Students (${rows.length})</h2>
      <button class="small ghost" id="csv">⬇ Class list CSV</button></div>
      ${rows.length ? `<table class="prog"><tr><th>Alias</th><th>Login</th><th>Sign-in</th><th>Joined</th><th></th></tr>
        ${rows.map(([uid, m]) => `<tr><td><b>${esc(m.alias)}</b></td><td>${esc(friendlyLogin(m.email))}</td><td>${m.method === 'code' ? 'Class code' : 'Microsoft'}</td>
          <td>${fmtDate(m.joinedAt)}</td><td><button class="small ghost" data-remove="${uid}">Remove</button></td></tr>`).join('')}</table>`
        : `<p class="muted">No students yet. They join with code <b>${esc(cls.joinCode)}</b>.</p>`}
    </div>
    <div class="card danger-zone"><h2>Archive or delete this class</h2>
      ${cls.archived ? `<p>This class is <b>archived</b>: it's hidden from your class list and students can't join. Its data is kept.</p>
        <button id="restore">Restore class</button>`
        : `<p><b>Archive</b> hides the class at the end of the semester and closes it to new students. All its data (progress, attendance, notes) is kept and you can restore it any time.</p>
        <button class="secondary" id="archive">Archive class</button>`}
      <p style="margin-top:16px"><b>Delete permanently</b> removes the class, its joining code, its student list and every answer, note, progress and attendance record. Students' logins stay, but they leave the class. <b>This can't be undone</b> – download any CSVs you need first.</p>
      <label>Type the class name (<b>${esc(cls.name)}</b>) to confirm</label>
      <div class="row" style="gap:10px;max-width:560px"><input id="delName" type="text" class="col" autocomplete="off"><button class="warn" id="delClass" disabled>Delete class permanently</button></div>
      <div id="delMsg"></div></div>`;
    wireHead();
    $('#open').onchange = e => backend.update('classes/' + cid, { open: e.target.checked });
    $('#notesApp').onchange = e => backend.update('classes/' + cid, { notesApp: e.target.value });
    app.querySelectorAll('[data-lesson]').forEach(s => s.onchange = () => {
      const upd = { ['lessons/' + s.dataset.lesson]: s.value };
      if (s.value === 'locked' && live && live.lessonId === s.dataset.lesson) upd.live = null;
      backend.update('classes/' + cid, upd);
    });
    // Picking the start time moves the end time to 5 minutes later, so it's quick to find the right end time.
    $('#rlFrom').onchange = () => { const to = $('#rlTo'), v = Math.min(+$('#rlFrom').value + 5, 18 * 60); to.value = String(v); };
    $('#rlMake').onclick = async () => {
      const [y, mo, dd] = ($('#rlDay').value || '').split('-').map(Number), f = +$('#rlFrom').value, t = +$('#rlTo').value;
      const bad = m => { $('#rlMsg').innerHTML = `<div class="feedback bad">${m}</div>`; };
      if (!y || !mo || !dd) return bad('Choose a date.');
      if (!(t > f)) return bad('The lesson must end after it starts.');
      const at = m => new Date(y, mo - 1, dd, Math.floor(m / 60), m % 60).getTime();
      const lid = $('#rlLesson').value, start = at(f), end = at(t), from = start - RELIEF_PAD, expires = end + RELIEF_PAD - 1000;
      if (expires <= backend.now()) return bad('That lesson has already finished.');
      if (expires > backend.now() + 1296000000) return bad('Relief codes can be made up to two weeks ahead.');
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code, tries = 0;
      do { code = Array.from(crypto.getRandomValues(new Uint32Array(8)), n => A[n % A.length]).join(''); tries++; }
      while ((await backend.get('reliefCodes/' + code).catch(() => null)) && tries < 5);
      try {
        const note = $('#rlNote').value.trim().slice(0, 600);
        // The code itself (readable by anyone who has it: when it works, which lesson).
        await backend.set('reliefCodes/' + code, { cid, lid, from, expires, by: user.uid, className: cls.name, students: Object.keys(members).length,
          lessons: Object.fromEntries(LESSONS.filter(l => l.ready).map(l => [l.id, l.id === lid ? 'open' : lessonState((cls.lessons || {})[l.id])])) });
        // The roster (alias and school login, to check against the roll) and note: readable only during the code's time window.
        const roster = Object.fromEntries(Object.entries(members).map(([u, m]) => [u, { a: String(m.alias || 'Student').slice(0, 30), e: String(friendlyLogin(m.email || '') || '').slice(0, 120) }]));
        try { await backend.set('reliefData/' + code, { ...(note ? { note } : {}), roster }); }
        catch (e) { await backend.remove('reliefCodes/' + code).catch(() => {}); throw e; } // don't leave a half-made code
        const upd = { [`relief/${code}`]: { lid, from, expires, start, end } };
        // Relief lessons are self-paced, so students must be able to open the lesson without a teacher leading it.
        if (lessonState((cls.lessons || {})[lid]) !== 'open') upd['lessons/' + lid] = 'open';
        await backend.update('classes/' + cid, upd);
      } catch (e) { console.error(e); $('#rlMsg').innerHTML = '<div class="feedback bad">The code couldn\'t be made. Check your connection and try again.</div>'; }
    };
    Object.entries(cls.relief || {}).filter(([code, r]) => r.expires <= backend.now() - RELIEF_KEEP && !reliefCleaning.has(code)).forEach(async ([code]) => {
      reliefCleaning.add(code); // the page redraws on every change, so don't start the same clean-up twice
      await backend.remove(`classes/${cid}/relief/${code}`).catch(() => {});
      for (const p of ['reliefUses/', 'reliefData/', 'reliefCodes/']) await backend.remove(p + code).catch(() => {});
    });
    app.querySelectorAll('[data-relief-cancel]').forEach(b => b.onclick = async () => {
      const code = b.dataset.reliefCancel;
      for (const p of ['reliefUses/', 'reliefData/', 'reliefCodes/']) await backend.remove(p + code).catch(() => {});
      await backend.remove(`classes/${cid}/relief/${code}`);
    });
    // When each relief code was used: the device type comes from the browser (e.g. "Chrome on Windows"). No IP address or location.
    app.querySelectorAll('[data-relief-uses]').forEach(async td => {
      const uses = Object.values((await backend.get('reliefUses/' + td.dataset.reliefUses).catch(() => null)) || {}).sort((a, b) => a.first - b.first);
      td.innerHTML = !uses.length ? '<span class="muted">Not used yet</span>'
        : (uses.length > 1 ? `<b class="t-red">⚠ ${uses.length} devices</b><br>` : '') + uses.map(u => `Opened ${esc(tm(u.first))} · ${esc(u.dev)}${u.last - u.first > 60000 ? ` · last seen ${esc(tm(u.last))}` : ''}`).join('<br>');
    });
    app.querySelectorAll('[data-relief-copy]').forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(reliefText(b.dataset.reliefCopy)); b.textContent = 'Copied ✔'; }
      catch { $('#rlMsg').innerHTML = `<pre class="small" style="white-space:pre-wrap">${esc(reliefText(b.dataset.reliefCopy))}</pre>`; }
    });
    app.querySelectorAll('[data-answers]').forEach(s => s.onchange = async () => {
      const lid = s.dataset.answers;
      s.disabled = true;
      try {
        if (s.value === 'hidden') await backend.remove(`classes/${cid}/reveals/${lid}`);
        else {
          const keys = (await backend.get('lessonKeys/' + lid)) || {};
          if (!Object.keys(keys).length) throw new Error('no keys');
          await backend.update(`classes/${cid}/reveals/${lid}`, keys);
        }
      } catch (e) { console.error(e); alertBox("The answers couldn't be changed. Check your connection and try again."); render(); }
    });
    app.querySelectorAll('[data-lead]').forEach(b => b.onclick = async () => {
      if (live) await stopLeading(cid, live, members);
      await startLeading(cid, b.dataset.lead, user.uid);
      location.href = link('lead.html', { c: cid, l: b.dataset.lead });
    });
    if ($('#stopLead')) $('#stopLead').onclick = () => stopLeading(cid, live, members);
    app.querySelectorAll('[data-remove]').forEach(b => confirmButton(b, 'Confirm remove', async () => {
      await backend.remove(`studentClasses/${b.dataset.remove}/${cid}`);
      await backend.remove(`members/${cid}/${b.dataset.remove}`);
    }));
    if ($('#archive')) $('#archive').onclick = async () => {
      if (live) await stopLeading(cid, live, members);
      await backend.update('classes/' + cid, { archived: true, open: false });
    };
    if ($('#restore')) $('#restore').onclick = () => backend.update('classes/' + cid, { archived: null });
    $('#delName').oninput = e => { $('#delClass').disabled = e.target.value.trim() !== cls.name; };
    $('#delClass').onclick = async () => {
      const btn = $('#delClass'); btn.disabled = true; btn.textContent = 'Deleting…';
      try {
        await deleteClass(cid, cls, members);
        clearSubs(); history.replaceState(null, '', link('teacher.html')); showHome();
      } catch (e) {
        console.error(e);
        $('#delMsg').innerHTML = '<div class="feedback bad">The class couldn\'t be fully deleted. Try again, or ask the platform owner.</div>';
        btn.textContent = 'Delete class permanently'; btn.disabled = false;
      }
    };
    $('#csv').onclick = () => download(`${cls.name} - ${cls.year} S${cls.semester} - class list.csv`, toCSV([
      ['Alias', 'Email / login', 'Sign-in', 'Class', 'Class code', 'Year', 'Semester', 'Joined'],
      ...rows.map(([, m]) => [m.alias, m.email, m.method, cls.name, cls.joinCode, cls.year, cls.semester, new Date(m.joinedAt).toISOString().slice(0, 10)]),
    ]));
  };
  const classHead = () => `<div class="row" style="align-items:center;gap:10px"><button class="small back-btn" id="back" style="flex:0 0 auto">← My classes</button>
      <h2 style="margin:0;flex:0 0 auto">${esc(cls.name)}</h2>
      <div class="tabs" style="margin:0;flex:1 1 auto">${[['overview', 'Overview'], ['progress', 'Progress'], ['attendance', 'Attendance']]
        .map(([k, t]) => `<button class="tab ${classTab === k ? 'on' : ''}" data-ct="${k}">${t}</button>`).join('')}
        ${classTab !== 'overview' ? '<button class="small ghost" id="reload" style="margin-left:auto">↻ Refresh</button>' : ''}</div></div>`;
  const wireHead = () => {
    $('#back').onclick = () => { if (history.state && history.state.home) return history.back(); clearSubs(); history.replaceState(null, '', link('teacher.html')); showHome(); };
    app.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { classTab = b.dataset.ct; drawnTab = ''; render(); });
    if ($('#reload')) $('#reload').onclick = () => { drawnTab = ''; render(); };
  };
  unsub.push(backend.on('classes/' + cid, c => { cls = c; render(); }));
  unsub.push(backend.on('members/' + cid, m => { members = m || {}; if (classTab === 'overview') render(); }));
}

/* ---------------- administration ---------------- */
// Deletes a class and everything stored for it. The class record goes last, because the rules check its teacher.
async function deleteClass(cid, cls, members) {
  await backend.update('classes/' + cid, { live: null, open: false });
  for (const p of ['responses', 'progress', 'presence', 'notes', 'attendance']) await backend.remove(`${p}/${cid}`);
  for (const uid of Object.keys(members || {})) {
    await backend.remove(`studentClasses/${uid}/${cid}`);
    await backend.remove(`members/${cid}/${uid}`);
  }
  if (cls.joinCode) await backend.remove('joinCodes/' + cls.joinCode);
  await backend.remove(`teacherClasses/${cls.teacherUid}/${cid}`).catch(() => {});
  await backend.remove('classes/' + cid);
}

function renderAdmin() {
  const body = $('#body');
  let schools = {}, teachers = {}, owners = {}, admins = {};
  const render = () => {
    const pending = Object.entries(teachers).filter(([, t]) => t.status === 'pending');
    const active = Object.entries(teachers).filter(([, t]) => t.status === 'active');
    const schoolOpts = sel => `<option value="">No school</option>` + Object.entries(schools).map(([id, s]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    body.innerHTML = `
      <h2>Schools</h2>
      <p class="muted">Each school's classes and student data are kept separate.</p>
      <ul>${Object.values(schools).map(s => `<li>${esc(s.name)}</li>`).join('') || '<li class="muted">No schools yet.</li>'}</ul>
      <div class="row" style="gap:10px;max-width:560px"><input id="sname" type="text" maxlength="100" placeholder="School name and suburb" class="col"><button id="addSchool">Add school</button></div>
      <h2 style="margin-top:22px">Teacher requests (${pending.length})</h2>
      ${pending.length ? `<table class="prog"><tr><th>Name</th><th>Email</th><th>School (as typed)</th><th>Use</th><th>Assign school</th><th></th></tr>
        ${pending.map(([uid, t]) => `<tr><td>${esc(t.name)}</td><td>${esc(t.email)}</td><td>${esc(t.school)}</td><td class="small">${esc(t.use)}</td>
          <td><select data-school="${uid}">${schoolOpts(t.schoolId)}</select></td>
          <td><button class="small" data-approve="${uid}">Approve</button> <button class="small ghost" data-reject="${uid}">Reject</button></td></tr>`).join('')}</table>`
        : '<p class="muted">No requests waiting.</p>'}
      <h2 style="margin-top:22px">Active teachers (${active.length})</h2>
      ${active.length ? `<table class="prog"><tr><th>Name</th><th>Email</th><th>School</th><th></th></tr>
        ${active.map(([uid, t]) => `<tr><td>${esc(t.name)}</td><td>${esc(t.email)}</td><td><select data-school="${uid}" data-active="1">${schoolOpts(t.schoolId)}</select></td>
          <td><button class="small ghost" data-deactivate="${uid}">Switch off</button></td></tr>`).join('')}</table>` : '<p class="muted">None yet.</p>'}
      <h2 style="margin-top:22px">Owners and admins</h2>
      <p class="muted">Admins approve teachers and see every class. Owners can also add and remove admins and owners.
        These are the same accounts as Encrypt &amp; Ambush, so changes here apply to both.</p>
      ${roleTable()}
      ${access.isAdmin ? `<div class="row" style="gap:10px;max-width:640px;margin-top:8px">
        <select id="roleWho" class="col"><option value="">Choose an active teacher…</option>${active.filter(([uid]) => !owners[uid] && !admins[uid] && uid !== PRIMARY_OWNER)
          .map(([uid, t]) => `<option value="${uid}">${esc(t.name)} (${esc(t.email || '')})</option>`).join('')}</select>
        <button class="small" id="addAdmin">Make admin</button>${access.isOwner ? '<button class="small secondary" id="addOwner">Make owner</button>' : ''}</div>
        <p class="muted small">Only active teachers can be added. Approve their teacher request first.</p>` : ''}`;
    const addRole = kind => async () => {
      const uid = $('#roleWho').value; if (!uid) return;
      const t = teachers[uid] || {};
      await backend.set(`roles/${kind}/${uid}`, { name: t.name || '', email: t.email || '', addedBy: user.uid, addedAt: backend.now() });
    };
    if ($('#addAdmin')) $('#addAdmin').onclick = addRole('admins');
    if ($('#addOwner')) $('#addOwner').onclick = addRole('owners');
    body.querySelectorAll('[data-unrole]').forEach(b => confirmButton(b, 'Confirm remove', () => backend.remove(`roles/${b.dataset.unrole}`)));
    $('#addSchool').onclick = async () => {
      const name = $('#sname').value.trim();
      if (name.length >= 2) await backend.push('schools', { name, createdAt: backend.now(), createdBy: user.uid });
    };
    body.querySelectorAll('select[data-active]').forEach(s => s.onchange = () => backend.update('teachers/' + s.dataset.school, { schoolId: s.value || null }));
    body.querySelectorAll('[data-approve]').forEach(b => b.onclick = () => {
      const sid = body.querySelector(`select[data-school="${b.dataset.approve}"]`).value;
      if (!sid) { b.textContent = 'Choose a school first'; return; }
      backend.update('teachers/' + b.dataset.approve, { status: 'active', schoolId: sid, decidedBy: user.uid, decidedAt: backend.now() });
    });
    body.querySelectorAll('[data-reject]').forEach(b => confirmButton(b, 'Confirm reject', () =>
      backend.update('teachers/' + b.dataset.reject, { status: 'rejected', decidedBy: user.uid, decidedAt: backend.now() })));
    body.querySelectorAll('[data-deactivate]').forEach(b => confirmButton(b, 'Confirm', () =>
      backend.update('teachers/' + b.dataset.deactivate, { status: 'deactivated', decidedBy: user.uid, decidedAt: backend.now() })));
  };
  const roleTable = () => {
    const nameOf = (uid, r) => esc((teachers[uid] && teachers[uid].name) || (r && r.name) || uid);
    const rows = [[PRIMARY_OWNER, 'Primary owner', null]]
      .concat(Object.entries(owners).filter(([uid]) => uid !== PRIMARY_OWNER).map(([uid, r]) => [uid, 'Owner', 'owners/' + uid, r]))
      .concat(Object.entries(admins).map(([uid, r]) => [uid, 'Admin', 'admins/' + uid, r]));
    return `<table class="prog"><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr>${rows.map(([uid, role, path, r]) => `<tr>
      <td>${uid === PRIMARY_OWNER && !teachers[uid] ? 'Platform owner' : nameOf(uid, r)}</td><td>${esc((teachers[uid] && teachers[uid].email) || (r && r.email) || '')}</td><td>${role}</td>
      <td>${path && access.isOwner && uid !== user.uid ? `<button class="small ghost" data-unrole="${path}">Remove</button>` : ''}</td></tr>`).join('')}</table>
      ${access.isOwner ? '' : '<p class="muted small">Only owners can remove an admin or owner.</p>'}`;
  };
  unsub.push(backend.on('schools', s => { schools = s || {}; render(); }));
  unsub.push(backend.on('teachers', t => { teachers = t || {}; render(); }));
  unsub.push(backend.on('roles/owners', o => { owners = o || {}; render(); }));
  unsub.push(backend.on('roles/admins', a => { admins = a || {}; render(); }));
}

start();
