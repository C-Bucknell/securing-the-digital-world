// Phish or Legit – flags, item bank, picking and scoring helpers
import { ITEMS1 } from './items1.js';
import { ITEMS2 } from './items2.js';

export const ITEMS = [...ITEMS1, ...ITEMS2];
export const BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));

// Red flags students can tick when they choose "Phish"
export const FLAGS = [
  { k: 'URG', t: 'Urgency or pressure', d: '"Act now", short deadlines, "only 3 left"' },
  { k: 'TOO', t: 'Too good to be true', d: 'Prizes, free stuff, easy money' },
  { k: 'SPL', t: 'Spelling or grammar mistakes', d: 'Typos, odd wording, generic "Dear customer"' },
  { k: 'DOM', t: 'Fake or unknown sender', d: 'Look-alike domain, free email address, unknown number' },
  { k: 'LNK', t: 'Suspicious link', d: 'The link goes somewhere that isn\'t the real site' },
  { k: 'ATT', t: 'Unexpected attachment', d: '.zip, .exe, .docm or "enable macros"' },
  { k: 'THR', t: 'Threats', d: 'Account closed, fines, arrest, files deleted' },
  { k: 'INF', t: 'Asks for private details', d: 'Passwords, codes, bank details, address, ID' },
  { k: 'PAY', t: 'Strange payment', d: 'Gift cards, crypto, small "fees", bank transfer' },
  { k: 'IMP', t: 'Pretends to be someone you trust', d: 'A friend, family member, teacher, company or admin' },
  { k: 'UNS', t: 'Unsolicited', d: 'You didn\'t ask for it: a prize, offer, refund, job or stranger out of the blue' },
];
export const FLAG_NAME = Object.fromEntries(FLAGS.map(f => [f.k, f.t]));

export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle(arr, r = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Random set for one student: about 60% phish / 40% legit, then shuffled
export function pickItems(n, seed) {
  const r = rng(seed);
  n = Math.max(5, Math.min(ITEMS.length, n | 0));
  const phish = shuffle(ITEMS.filter(i => i.verdict === 'phish'), r);
  const legit = shuffle(ITEMS.filter(i => i.verdict === 'legit'), r);
  let p = Math.round(n * 0.6), l = n - p;
  if (l > legit.length) { l = legit.length; p = n - l; }
  if (p > phish.length) { p = phish.length; l = n - p; }
  return shuffle([...phish.slice(0, p), ...legit.slice(0, l)], r).map(i => i.id);
}

// Score one answer. 1 point for the right verdict; on phish items, +1 reason point when
// at least one correct red flag is ticked and at least half of the ticked flags are correct.
export function scoreOne(item, ans) {
  if (!ans) return { answered: false, correct: false, reason: false, pts: 0, max: item.verdict === 'phish' ? 2 : 1, hit: [], wrong: [], missed: item.flags.slice() };
  const correct = ans.v === item.verdict;
  const ticked = ans.v === 'phish' ? (ans.flags || []) : [];
  const hit = ticked.filter(f => item.flags.includes(f));
  const wrong = ticked.filter(f => !item.flags.includes(f));
  const missed = item.flags.filter(f => !ticked.includes(f));
  const reason = item.verdict === 'phish' && correct && hit.length >= 1 && hit.length * 2 >= ticked.length;
  return { answered: true, correct, reason, pts: (correct ? 1 : 0) + (reason ? 1 : 0), max: item.verdict === 'phish' ? 2 : 1, hit, wrong, missed };
}

export function scorePlayer(p) {
  const ids = p.items || [];
  const ans = p.answers || {};
  let pts = 0, max = 0, correct = 0, reasons = 0, answered = 0, phishSeen = 0;
  const per = ids.map((id, i) => {
    const it = BY_ID[id]; const s = scoreOne(it, ans[i]);
    pts += s.pts; max += s.max; if (s.correct) correct++; if (s.reason) reasons++; if (s.answered) answered++;
    if (it.verdict === 'phish') phishSeen++;
    return { item: it, ans: ans[i], ...s };
  });
  return { pts, max, correct, reasons, answered, total: ids.length, phishSeen, per };
}

export function makeCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)];
  return s;
}
export function cleanName(s, max = 24) {
  return (s || '').replace(/[^A-Za-z0-9 \-'.]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
export function cleanNote(s, max = 140) {
  return (s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function fmtTime(ms) {
  if (!ms || ms < 0) return '–';
  const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Render a message as an email, SMS or DM mock-up (shared by student and teacher review)
export function renderItem(it) {
  const body = esc(it.body).replace(/\n/g, '<br>');
  const link = it.link ? `<div class="msg-link"><a href="#" data-url="${esc(it.link.url)}" class="fake-link">${esc(it.link.text)}</a>
      <div class="hover-url">Link goes to: <b>${esc(it.link.url)}</b></div></div>` : '';
  const att = it.att ? `<div class="att">📎 ${esc(it.att)}</div>` : '';
  if (it.type === 'email') {
    return `<div class="msg email"><div class="msg-top"><span class="kind">✉️ Email</span></div>
      <div class="ehead"><div><span class="lbl">From:</span> <b>${esc(it.from)}</b> &lt;${esc(it.addr)}&gt;</div>
      <div><span class="lbl">Subject:</span> ${esc(it.subject)}</div></div>
      <div class="ebody">${body}${link}${att}</div></div>`;
  }
  if (it.type === 'sms') {
    return `<div class="msg sms"><div class="msg-top"><span class="kind">💬 Text message</span></div>
      <div class="sms-from">${esc(it.from)}</div><div class="bubble">${body}${link}${att}</div></div>`;
  }
  return `<div class="msg dm"><div class="msg-top"><span class="kind">📱 ${esc(it.platform || 'Direct')} message</span></div>
    <div class="dm-from"><span class="avatar">${esc((it.from.replace(/^@/, '')[0] || '?').toUpperCase())}</span>${esc(it.from)}</div>
    <div class="bubble">${body}${link}${att}</div></div>`;
}

export function toCSV(rows) {
  return rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');
}
