// Data + sign-in layer. Firebase (Realtime Database + Auth) when live; a local demo
// backend (this browser only, synced between tabs) when the address has ?demo.
import { firebaseConfig, DEMO, CODE_LOGIN_DOMAIN, PRIMARY_OWNER } from './config.js';

const FB = '10.12.2';

/* ---------- shared helpers ---------- */
function getAt(tree, path) {
  return path.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), tree);
}
function setAt(tree, path, val) {
  const keys = path.split('/').filter(Boolean);
  let o = tree;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof o[keys[i]] !== 'object' || o[keys[i]] === null) o[keys[i]] = {};
    o = o[keys[i]];
  }
  if (val === null || val === undefined) delete o[keys[keys.length - 1]]; else o[keys[keys.length - 1]] = val;
}
const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

export function codeLoginEmail(username, classCode) {
  return `${username.toLowerCase()}@${classCode.toLowerCase()}.${CODE_LOGIN_DOMAIN}`;
}
// Plain-English messages for class-code login problems that aren't a wrong username or password.
function codeLoginError(e) {
  const msg = {
    'auth/operation-not-allowed': "Class-code logins aren't switched on yet. Ask your teacher.",
    'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
    'auth/network-request-failed': "Can't reach the server. Check your internet connection and try again.",
    'auth/user-disabled': 'This login has been switched off. Ask your teacher.',
  }[e && e.code];
  return msg ? new Error(msg) : null;
}
export function isCodeLogin(email) {
  return (email || '').endsWith('.' + CODE_LOGIN_DOMAIN);
}
export function friendlyLogin(email) {
  // "sam.p@abc123.students.sdw.invalid" -> "sam.p (ABC123)"
  if (!isCodeLogin(email)) return email || '';
  const [user, rest] = email.split('@');
  return `${user} (${rest.split('.')[0].toUpperCase()})`;
}

/* ---------- demo backend ---------- */
class LocalBackend {
  constructor() {
    this.key = 'sdw-demo-db';
    this.listeners = new Set();
    this.authListeners = new Set();
    this.chan = new BroadcastChannel('sdw-demo');
    this.chan.onmessage = () => this.fire();
    window.addEventListener('storage', e => { if (e.key === this.key) this.fire(); });
    this.user = null;
  }
  async init() {
    const saved = sessionStorage.getItem('sdw-demo-user');
    this.user = saved ? JSON.parse(saved) : null;
    // Demo answer keys come from the local keys/ folder (never published), when it is there.
    if (!this.read().lessonKeys) {
      try {
        const r = await fetch(new URL('../keys/lesson-keys.json', import.meta.url));
        if (r.ok) { const t = this.read(); t.lessonKeys = await r.json(); this.write(t); }
      } catch { /* no keys: teachers see "answer key not loaded" */ }
    }
    // Demo bootstrap: the first account called owner@demo is the primary owner.
    return this.user;
  }
  read() { try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch { return {}; } }
  write(tree) { localStorage.setItem(this.key, JSON.stringify(tree)); this.chan.postMessage('x'); this.fire(); }
  fire() { const t = this.read(); this.listeners.forEach(l => l.cb(clone(getAt(t, l.path)))); }
  async get(path) { return clone(getAt(this.read(), path)); }
  async set(path, val) { const t = this.read(); setAt(t, path, clone(val)); this.write(t); }
  async update(path, obj) { const t = this.read(); for (const [k, v] of Object.entries(obj)) setAt(t, (path ? path + '/' : '') + k, clone(v)); this.write(t); }
  async push(path, val) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await this.set(path + '/' + id, val); return id; }
  async remove(path) { await this.set(path, null); }
  on(path, cb) { const l = { path, cb }; this.listeners.add(l); cb(clone(getAt(this.read(), path))); return () => this.listeners.delete(l); }
  now() { return Date.now(); }
  removeOnDisconnect() { /* demo: presence ages out by its timestamp instead */ }

  uidFor(email) {
    let h = 0; for (const c of email) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return 'demo' + (h >>> 0).toString(36);
  }
  setUser(u) {
    this.user = u;
    if (u) sessionStorage.setItem('sdw-demo-user', JSON.stringify(u)); else sessionStorage.removeItem('sdw-demo-user');
    this.authListeners.forEach(cb => cb(u));
  }
  onAuth(cb) { this.authListeners.add(cb); cb(this.user); return () => this.authListeners.delete(cb); }
  async signInMicrosoft(demoEmail, demoName) {
    const email = (demoEmail || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new Error('Type an email address to sign in (demo mode).');
    const uid = email === 'owner@demo' ? PRIMARY_OWNER : this.uidFor(email);
    this.setUser({ uid, email, displayName: demoName || email.split('@')[0], provider: 'microsoft.com' });
    return this.user;
  }
  async createCodeLogin(username, classCode, password) {
    const email = codeLoginEmail(username, classCode);
    const pw = this.read().__demoPasswords || {};
    if (pw[email]) throw new Error('That username is already taken in this class. Log in instead, or choose another.');
    if ((password || '').length < 6) throw new Error('Passwords need at least 6 characters.');
    const t = this.read(); t.__demoPasswords = { ...pw, [email]: password }; this.write(t);
    this.setUser({ uid: this.uidFor(email), email, displayName: username, provider: 'password' });
    return this.user;
  }
  async signInCodeLogin(username, classCode, password) {
    const email = codeLoginEmail(username, classCode);
    const pw = (this.read().__demoPasswords || {})[email];
    if (!pw || pw !== password) throw new Error('Username, class code or password is not right.');
    this.setUser({ uid: this.uidFor(email), email, displayName: username, provider: 'password' });
    return this.user;
  }
  async signInRelief() {
    this.setUser({ uid: 'relief' + Math.random().toString(36).slice(2, 10), email: '', displayName: 'Relief teacher', provider: 'anonymous' });
    return this.user;
  }
  async signOut() { this.setUser(null); }
}

/* ---------- live backend ---------- */
class FirebaseBackend {
  async init() {
    const app = await import(`https://www.gstatic.com/firebasejs/${FB}/firebase-app.js`);
    this.d = await import(`https://www.gstatic.com/firebasejs/${FB}/firebase-database.js`);
    this.a = await import(`https://www.gstatic.com/firebasejs/${FB}/firebase-auth.js`);
    const fbApp = app.initializeApp(firebaseConfig);
    this.db = this.d.getDatabase(fbApp);
    this.auth = this.a.getAuth(fbApp);
    this.offset = 0;
    this.d.onValue(this.d.ref(this.db, '.info/serverTimeOffset'), s => { this.offset = s.val() || 0; });
    await this.auth.authStateReady();
    return this.wrap(this.auth.currentUser);
  }
  wrap(u) {
    if (!u) return null;
    const provider = (u.providerData[0] && u.providerData[0].providerId) || (u.isAnonymous ? 'anonymous' : 'password');
    return { uid: u.uid, email: (u.email || '').toLowerCase(), displayName: u.displayName || '', provider };
  }
  onAuth(cb) { return this.a.onAuthStateChanged(this.auth, u => cb(this.wrap(u))); }
  async signInMicrosoft() {
    const p = new this.a.OAuthProvider('microsoft.com');
    p.setCustomParameters({ prompt: 'select_account' });
    const r = await this.a.signInWithPopup(this.auth, p);
    return this.wrap(r.user);
  }
  async createCodeLogin(username, classCode, password) {
    try {
      const r = await this.a.createUserWithEmailAndPassword(this.auth, codeLoginEmail(username, classCode), password);
      await this.a.updateProfile(r.user, { displayName: username });
      return this.wrap(r.user);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') throw new Error('That username is already taken in this class. Log in instead, or choose another.');
      if (e.code === 'auth/weak-password') throw new Error('Passwords need at least 6 characters.');
      throw codeLoginError(e) || e;
    }
  }
  async signInCodeLogin(username, classCode, password) {
    try {
      const r = await this.a.signInWithEmailAndPassword(this.auth, codeLoginEmail(username, classCode), password);
      return this.wrap(r.user);
    } catch (e) {
      throw codeLoginError(e) || new Error('Username, class code or password is not right. New here? Use Create a login.');
    }
  }
  // Relief teachers sign in anonymously: they have no account, only a one-day relief code.
  async signInRelief() { const r = await this.a.signInAnonymously(this.auth); return this.wrap(r.user); }
  async signOut() { await this.a.signOut(this.auth); }
  r(path) { return this.d.ref(this.db, path); }
  async get(path) { const s = await this.d.get(this.r(path)); return s.exists() ? s.val() : null; }
  async set(path, val) { await this.d.set(this.r(path), val); }
  async update(path, obj) { await this.d.update(this.r(path || '/'), obj); }
  async push(path, val) { const p = this.d.push(this.r(path)); await this.d.set(p, val); return p.key; }
  async remove(path) { await this.d.remove(this.r(path)); }
  on(path, cb) { return this.d.onValue(this.r(path), s => cb(s.exists() ? s.val() : null), () => cb(null)); }
  now() { return Date.now() + (this.offset || 0); }
  removeOnDisconnect(path) { return this.d.onDisconnect(this.r(path)).remove(); }
}

export const backend = DEMO ? new LocalBackend() : new FirebaseBackend();
export { DEMO };
