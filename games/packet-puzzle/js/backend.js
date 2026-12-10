// Packet Puzzle inside the platform: uses the platform's sign-in and database.
// The game's own paths (games/, groups/, traffic/) are stored under ppGames/, ppGroups/ and ppTraffic/,
// because Encrypt & Ambush already uses games/.
// ?solo runs a one-device version in memory (for self-paced catch-up): nothing is saved.
import { backend as platform, DEMO } from '../../../js/backend.js';

const SOLO = new URLSearchParams(location.search).has('solo');
const MAP = { games: 'ppGames', groups: 'ppGroups', traffic: 'ppTraffic' };
const map = path => path.replace(/^(games|groups|traffic)(\/|$)/, (_, a, b) => MAP[a] + b);
const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

class PlatformBackend {
  async init() {
    const user = await platform.init();
    if (!user) {
      const back = location.pathname.split('/').slice(0, -3).join('/') + '/index.html' + (DEMO ? '?demo' : '');
      document.getElementById('app').innerHTML = `<div class="card" style="max-width:520px;margin:30px auto">Please <a href="${back}">sign in to Securing the Digital World</a> first, then come back to this page.</div>`;
      return new Promise(() => {});
    }
    return user.uid;
  }
  get(p) { return platform.get(map(p)); }
  set(p, v) { return platform.set(map(p), v); }
  update(p, v) { return platform.update(map(p), v); }
  push(p, v) { return platform.push(map(p), v); }
  remove(p) { return platform.remove(map(p)); }
  on(p, cb) { return platform.on(map(p), cb); }
  now() { return platform.now(); }
}

class SoloBackend {
  constructor() { this.tree = {}; this.listeners = new Set(); }
  async init() { return 'solo'; }
  at(path) { return path.split('/').filter(Boolean); }
  getAt(path) { return this.at(path).reduce((n, k) => (n == null ? undefined : n[k]), this.tree); }
  setAt(path, v) {
    const ks = this.at(path); let n = this.tree;
    ks.slice(0, -1).forEach(k => { if (typeof n[k] !== 'object' || n[k] === null) n[k] = {}; n = n[k]; });
    if (v === null) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = clone(v);
  }
  fire() { setTimeout(() => this.listeners.forEach(l => l.cb(clone(this.getAt(l.path)))), 0); }
  async get(p) { return clone(this.getAt(p)); }
  async set(p, v) { this.setAt(p, v); this.fire(); }
  async update(p, v) { Object.entries(v).forEach(([k, x]) => this.setAt(p + '/' + k, x)); this.fire(); }
  async push(p, v) { const id = 'k' + Date.now() + Math.random().toString(36).slice(2, 6); this.setAt(p + '/' + id, v); this.fire(); return id; }
  async remove(p) { this.setAt(p, null); this.fire(); }
  on(p, cb) { const l = { path: p, cb }; this.listeners.add(l); cb(clone(this.getAt(p))); return () => this.listeners.delete(l); }
  now() { return Date.now(); }
}

export const backend = SOLO ? new SoloBackend() : new PlatformBackend();
export { DEMO, SOLO };
