import { backend, DEMO, friendlyLogin, isCodeLogin } from './backend.js';
import { esc, cleanAlias, cleanUsername, cleanCode, loadAccess, showDemoBanner, link } from './ui.js';
import { LESSONS, lessonState } from './lessons.js';
import { UNIT_NAME } from './config.js';

const app = document.getElementById('app');
const who = document.getElementById('who');
const $ = s => app.querySelector(s);
let user = null, unsub = [], screen = '';

showDemoBanner();

function clearSubs() { unsub.forEach(u => u()); unsub = []; }

// Browser Back / Forward between My classes and a mission map.
window.addEventListener('popstate', () => { if (screen !== 'classes' && screen !== 'class') return; route(); });

async function start() {
  user = await backend.init();
  backend.onAuth(u => {
    const changed = (u && u.uid) !== (user && user.uid);
    user = u;
    if (changed || !screen) route();
  });
  route();
}

function route() {
  clearSubs();
  if (!user) { who.innerHTML = ''; return showSignIn(); }
  who.innerHTML = `<span>${esc(friendlyLogin(user.email))}</span> <button class="small ghost light" id="signout">Sign out</button>`;
  document.getElementById('signout').onclick = () => backend.signOut();
  const pending = sessionStorage.getItem('sdw-pending-join');
  if (pending) { sessionStorage.removeItem('sdw-pending-join'); return showAlias(pending); }
  // index.html?c=<class> (the lesson page's "Mission map" links) opens that class's mission map.
  const want = new URLSearchParams(location.search).get('c');
  const notMine = () => { history.replaceState(history.state, '', link('index.html')); showMyClasses(); };
  if (want && /^[-\w]{1,40}$/.test(want)) {
    backend.get('studentClasses/' + user.uid + '/' + want).then(ok => ok ? openClass(want) : notMine()).catch(notMine);
    return;
  }
  showMyClasses();
}

/* ---------------- sign in ---------------- */
function showSignIn(msg = '', tab = 'login') {
  screen = 'signin';
  const pre = cleanCode(new URLSearchParams(location.search).get('code') || '');
  app.innerHTML = `
  <div class="hero"><h2>${esc(UNIT_NAME)}</h2><p>Year 8 Digital Technologies · Cyber security</p></div>
  <div class="row" style="max-width:960px;margin:0 auto">
    <div class="col card">
      <h2>Sign in with your school account</h2>
      <p class="muted">Use your school Microsoft account. Your teacher will give you a joining code for your class.</p>
      ${DEMO ? `<label>Demo email</label><input id="demoEmail" type="text" placeholder="e.g. sam.p@school.demo">` : ''}
      <button id="ms" class="ms-btn" style="width:100%;margin-top:10px"><span class="ms-logo"></span> Sign in with Microsoft</button>
    </div>
    <div class="col card">
      <h2>No school account? Use a class-code login</h2>
      <div class="tabs small-tabs">
        <button class="tab ${tab === 'login' ? 'on' : ''}" data-t="login">Log in</button>
        <button class="tab ${tab === 'create' ? 'on' : ''}" data-t="create">Create a login</button>
      </div>
      <label>Class code</label><input id="cc" class="code" type="text" maxlength="6" value="${esc(pre)}" autocomplete="off">
      <label>Username</label><input id="un" type="text" maxlength="20" autocomplete="username" placeholder="letters, numbers, dots">
      <label>Password</label><input id="pw" type="password" autocomplete="${tab === 'create' ? 'new-password' : 'current-password'}">
      ${tab === 'create' ? `<label>Password again</label><input id="pw2" type="password" autocomplete="new-password">
        <p class="muted small">Make up a password for this site only – never use a password you use anywhere else.</p>` : ''}
      <button id="codeGo" style="width:100%;margin-top:12px">${tab === 'create' ? 'Create login and join' : 'Log in'}</button>
    </div>
  </div>
  ${msg ? `<div class="feedback bad" style="max-width:960px;margin:12px auto">${esc(msg)}</div>` : ''}`;
  app.querySelectorAll('.small-tabs .tab').forEach(b => b.onclick = () => showSignIn('', b.dataset.t));
  $('#cc').oninput = e => { e.target.value = cleanCode(e.target.value); };
  $('#un').oninput = e => { e.target.value = cleanUsername(e.target.value); };
  $('#ms').onclick = async () => {
    try { await backend.signInMicrosoft(DEMO ? $('#demoEmail').value : undefined); }
    catch (e) { showSignIn(e.message || 'Sign-in was cancelled.', tab); }
  };
  $('#codeGo').onclick = async () => {
    const cc = cleanCode($('#cc').value), un = cleanUsername($('#un').value), pw = $('#pw').value;
    if (cc.length !== 6) return showSignIn('Type the 6-character class code.', tab);
    if (un.length < 3) return showSignIn('Usernames need at least 3 characters.', tab);
    if (tab === 'create') {
      if (pw !== $('#pw2').value) return showSignIn('The two passwords are different.', tab);
      const jc = await backend.get('joinCodes/' + cc);
      if (!jc) return showSignIn('No class has that code. Check with your teacher.', tab);
      sessionStorage.setItem('sdw-pending-join', cc);
      try { await backend.createCodeLogin(un, cc, pw); }
      catch (e) { sessionStorage.removeItem('sdw-pending-join'); showSignIn(e.message, tab); }
    } else {
      try { await backend.signInCodeLogin(un, cc, pw); }
      catch (e) { showSignIn(e.message, tab); }
    }
  };
}

/* ---------------- classes ---------------- */
async function showMyClasses(msg = '') {
  screen = 'classes';
  const access = await loadAccess(user);
  const ids = Object.keys((await backend.get('studentClasses/' + user.uid)) || {});
  const classes = (await Promise.all(ids.map(async id => ({ id, c: await backend.get('classes/' + id) })))).filter(x => x.c);
  app.innerHTML = `
  ${access.isTeacher ? `<div class="feedback info">You're a teacher. <a href="${link('teacher.html')}">Open the teacher dashboard</a>.</div>` : ''}
  <div class="row">
    <div class="col card" style="flex:2 1 420px"><h2>My classes</h2>
      ${classes.length ? classes.map(({ id, c }) => `<button class="class-tile" data-id="${id}"><b>${esc(c.name)}</b><span>${esc(c.unitName || UNIT_NAME)} · ${esc(c.year || '')} Semester ${esc(c.semester || '')}</span></button>`).join('')
        : '<p class="muted">You haven\'t joined a class yet.</p>'}
    </div>
    <div class="col card"><h2>Join a class</h2>
      <p class="muted">Type the joining code your teacher gave you.</p>
      <input id="code" class="code" type="text" maxlength="6" autocomplete="off">
      <button id="join" style="width:100%;margin-top:12px">Join</button>
      ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}
    </div>
  </div>`;
  $('#code').oninput = e => { e.target.value = cleanCode(e.target.value); };
  $('#join').onclick = async () => {
    const code = cleanCode($('#code').value);
    if (code.length !== 6) return showMyClasses('Type the 6-character code.');
    if (isCodeLogin(user.email) && !user.email.includes('@' + code.toLowerCase() + '.')) {
      return showMyClasses('Class-code logins belong to one class. Ask your teacher if you need to change class.');
    }
    const jc = await backend.get('joinCodes/' + code);
    if (!jc) return showMyClasses('No class has that code. Check with your teacher.');
    if ((await backend.get('studentClasses/' + user.uid + '/' + jc.classId))) return openClass(jc.classId);
    showAlias(code);
  };
  app.querySelectorAll('.class-tile').forEach(b => b.onclick = () => openClass(b.dataset.id, true));
}

async function showAlias(code, msg = '') {
  screen = 'alias';
  const jc = await backend.get('joinCodes/' + code);
  if (!jc) return showMyClasses('No class has that code. Check with your teacher.');
  if (await backend.get('studentClasses/' + user.uid + '/' + jc.classId)) return openClass(jc.classId);
  app.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto">
    <h2>Choose your alias</h2>
    <p>Your alias is the name other students see on leaderboards and in games. Your teacher sees your alias and your login.</p>
    <p class="muted small">Don't use your full name. Keep it school-friendly.</p>
    <input id="alias" type="text" maxlength="24" placeholder="e.g. CipherFox">
    <button id="go" style="width:100%;margin-top:12px">Join class</button>
    ${msg ? `<div class="feedback bad">${esc(msg)}</div>` : ''}</div>`;
  $('#go').onclick = async () => {
    const alias = cleanAlias($('#alias').value);
    if (alias.length < 2) return showAlias(code, 'Choose an alias of at least 2 characters.');
    try {
      await backend.set(`members/${jc.classId}/${user.uid}`, {
        email: user.email, alias, joinCode: code, method: isCodeLogin(user.email) ? 'code' : 'microsoft', joinedAt: backend.now(),
      });
      await backend.set(`studentClasses/${user.uid}/${jc.classId}`, true);
      openClass(jc.classId);
    } catch (e) {
      showAlias(code, 'Could not join – the class may be closed to new students. Check with your teacher.');
    }
  };
}

// push: opened from My classes, so it gets its own history entry and the browser's Back button returns to My classes.
function openClass(cid, push = false) {
  const url = link('index.html', { c: cid });
  if (push) history.pushState({ home: true }, '', url); else history.replaceState(history.state, '', url);
  clearSubs();
  screen = 'class';
  let cls = null, me = null, progress = {};
  const render = () => {
    if (!cls || !me) {
      if (cls === undefined || me === undefined) { app.innerHTML = '<div class="card">This class is no longer available.</div>'; }
      return;
    }
    const states = cls.lessons || {};
    const live = cls.live && cls.live.lessonId ? cls.live : null;
    app.innerHTML = `
    <button class="small back-btn" id="back">← My classes</button>
    <div class="card" style="margin-top:12px">
      <div class="row" style="align-items:center">
        <div class="col"><h2 style="margin:0">${esc(cls.name)} · ${esc(cls.unitName || UNIT_NAME)}</h2>
          <div class="muted">Your alias: <b>${esc(me.alias)}</b> <button class="small ghost" id="editAlias">Change</button></div></div>
      </div>
    </div>
    <div class="card"><h2>Mission map</h2>
      <div class="mission-map">
        ${LESSONS.map(l => {
          const st = lessonState(states[l.id]);
          const isLive = live && live.lessonId === l.id;
          const done = progress[l.id] && progress[l.id].done;
          const shut = st === 'locked' || (st === 'led' && !isLive);
          const label = st === 'locked' ? 'Locked' : isLive ? 'Live now – join your teacher' : st === 'led' ? 'Opens when your teacher leads it'
            : done ? 'Completed ✔' : l.ready ? 'Open – self-paced' : 'Open – coming soon';
          return `<button class="mission ${isLive ? 'live' : shut ? 'locked' : done ? 'done' : st}" data-id="${l.id}" ${shut ? 'disabled' : ''}>
            <span class="m-num">${l.n}</span><span class="m-icon">${l.icon}</span>
            <span class="m-title">${esc(l.title)}</span><span class="m-state">${esc(label)}</span></button>`;
        }).join('')}
      </div>
      <p class="muted small">Your teacher opens each mission. When your teacher is leading a mission, it shows <b>Live now</b> – join in and your screen follows theirs. Missions marked <b>Open – self-paced</b> can be done at your own pace, for example to catch up on a lesson you missed.</p>
    </div>`;
    $('#back').onclick = () => { if (history.state && history.state.home) return history.back(); clearSubs(); history.replaceState(null, '', link('index.html')); showMyClasses(); };
    $('#editAlias').onclick = () => {
      const box = $('#editAlias').parentElement;
      box.innerHTML = `Your alias: <input id="newAlias" type="text" maxlength="24" value="${esc(me.alias)}" style="width:200px">
        <button class="small" id="saveAlias">Save</button>`;
      $('#saveAlias').onclick = async () => {
        const a = cleanAlias($('#newAlias').value);
        if (a.length >= 2) await backend.update(`members/${cid}/${user.uid}`, { alias: a }); else render();
      };
    };
    app.querySelectorAll('.mission:not([disabled])').forEach(b => b.onclick = () => {
      const l = LESSONS.find(x => x.id === b.dataset.id);
      if (l.ready) { location.href = link('lesson.html', { c: cid, l: l.id }); return; }
      app.querySelector('#soon')?.remove();
      app.querySelector('.mission-map').insertAdjacentHTML('afterend',
        `<div class="feedback info" id="soon">Mission ${l.n} – ${esc(l.title)} isn't on the platform yet. Your teacher will run it in class.</div>`);
    });
  };
  unsub.push(backend.on('classes/' + cid, c => { cls = c || undefined; render(); }));
  unsub.push(backend.on(`members/${cid}/${user.uid}`, m => { me = m || undefined; render(); }));
  unsub.push(backend.on(`progress/${cid}/${user.uid}`, p => { progress = p || {}; render(); }));
}

start();
