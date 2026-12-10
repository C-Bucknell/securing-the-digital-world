// Packet Puzzle Live – game content and helpers

export const ROUND1_MESSAGES = [
  'MEET AT THE OLD BRIDGE AT NOON BRING THE BLUE FOLDER AND DO NOT TELL ANYONE',
  'THE PASSWORD FOR THE VAULT HAS CHANGED USE THE NEW CODE FROM THE GREEN ENVELOPE',
  'AGENT SEVEN IS SAFE THE PACKAGE ARRIVES ON TUESDAY AT THE NORTH GATE AFTER LUNCH',
  'SWITCH ON MULTI FACTOR AUTHENTICATION BEFORE THE ENEMY AGENCY GUESSES YOUR PASSWORD TONIGHT',
  'THE SERVER ROOM KEY IS TAPED UNDER THE SECOND DRAWER OF THE FRONT DESK',
  'OUR SPY WILL WEAR A RED CAP AND WAIT BESIDE THE LIBRARY DOOR AT RECESS',
  'NEVER CLICK A LINK IN A MESSAGE THAT SAYS YOU HAVE WON A FREE PHONE',
  'THE ENEMY ROUTER DROPS EVERY THIRD PACKET SO ALWAYS CHECK YOUR ACKNOWLEDGEMENTS CAREFULLY',
];

export const ROUND2_MESSAGES = [
  'THE TREASURE IS HIDDEN UNDER THE THIRD DESK IN THE BACK ROW OF ROOM TWELVE',
  'OUR AGENCY WILL MOVE TO SQUARE C FOUR AT THE START OF THE NEXT ROUND',
  'CREDIT CARD DETAILS MUST ALWAYS TRAVEL OVER HTTPS AND NEVER OVER PLAIN HTTP',
  'IF YOU CAN READ THIS PACKET THEN SO CAN EVERY ROUTER ALONG THE PATH',
  'THE BACKUP CODES ARE STORED IN THE SILVER BOX ON THE TOP SHELF',
  'TELL HEADQUARTERS THE ENCRYPTION KEY CHANGES AT MIDNIGHT EVERY SINGLE FRIDAY',
  'THE NEW WIFI PASSWORD IS ON THE NOTICEBOARD SO PLEASE TAKE IT DOWN',
  'A STRONG PASSPHRASE USES FOUR RANDOM WORDS THAT ONLY YOU WILL REMEMBER',
];

export const R2_ENCRYPTED = [2, 4, 5, 7]; // packet numbers sent in ROT13 in round 2

export const SRC_IPS = ['192.0.2.11', '192.0.2.12', '192.0.2.13', '192.0.2.14', '192.0.2.15', '192.0.2.16', '192.0.2.17', '192.0.2.18'];
export const DST_IPS = ['203.0.113.21', '203.0.113.22', '203.0.113.23', '203.0.113.24', '203.0.113.25', '203.0.113.26', '203.0.113.27', '203.0.113.28'];

export function rot13(s) {
  return s.replace(/[A-Z]/g, c => String.fromCharCode(((c.charCodeAt(0) - 65 + 13) % 26) + 65));
}

export function split8(msg) {
  const words = msg.split(/\s+/);
  const out = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.round((i * words.length) / 8), b = Math.round(((i + 1) * words.length) / 8);
    out.push(words.slice(a, b).join(' '));
  }
  return out;
}

// small seeded RNG so a group's network behaves the same after a refresh
export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function makeCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)];
  return s;
}

export function cleanName(s, max = 20) {
  return (s || '').replace(/[^A-Za-z0-9 \-']/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function cleanMessage(s, max = 40) {
  return (s || '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').slice(0, max);
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Intercepted packets for the round 2 "router's-eye view": a mix of plaintext and ROT13
export function interceptPool(seed, ownIndex) {
  const r = rng('intercept-' + seed);
  const pool = [];
  const others = ROUND1_MESSAGES.concat(ROUND2_MESSAGES).filter((_, i) => i !== ownIndex && i !== ownIndex + 8);
  const picks = shuffle(others, r).slice(0, 10);
  const encFlags = shuffle([true, true, true, true, true, false, false, false, false, false], r);
  picks.forEach((m, i) => {
    const parts = split8(m);
    const n = 1 + Math.floor(r() * 8);
    const enc = encFlags[i];
    pool.push({ n, src: SRC_IPS[Math.floor(r() * 8)], dst: DST_IPS[Math.floor(r() * 8)], data: enc ? rot13(parts[n - 1]) : parts[n - 1], enc });
  });
  return pool;
}
