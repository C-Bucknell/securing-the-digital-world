// Small shared helpers for the platform pages.
import { backend, DEMO } from './backend.js';
import { PRIMARY_OWNER } from './config.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function cleanAlias(s) {
  return (s || '').replace(/[^A-Za-z0-9 \-_'.]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}
export function cleanUsername(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 20);
}
export function cleanCode(s) {
  return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

// 6-character joining codes without look-alike characters (no I, O, 0, 1).
export function makeJoinCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += L[Math.floor(Math.random() * L.length)];
  return s;
}

export function fmtDate(ms) {
  if (!ms) return '–';
  return new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function toCSV(rows) {
  return rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');
}
export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

// What a signed-in user may do (same model as Encrypt & Ambush).
export async function loadAccess(user) {
  const uid = user.uid;
  const val = async p => { try { return await backend.get(p); } catch { return null; } };
  const [owner, admin, teacher] = await Promise.all([val('roles/owners/' + uid), val('roles/admins/' + uid), val('teachers/' + uid)]);
  const isPrimary = uid === PRIMARY_OWNER;
  const isOwner = isPrimary || !!owner;
  const isAdmin = isOwner || !!admin;
  return { user, isPrimary, isOwner, isAdmin, teacher, isTeacher: isAdmin || (teacher && teacher.status === 'active') };
}

export function showDemoBanner() {
  if (DEMO) document.getElementById('demo')?.classList.remove('hidden');
}

// Keep ?demo on links between pages. link('lesson.html', { c: id, l: 'P05' })
export function link(page, params = {}) {
  const qs = new URLSearchParams(params);
  if (DEMO) qs.set('demo', '');
  const s = qs.toString().replace(/demo=(&|$)/, 'demo$1');
  return page + (s ? '?' + s : '');
}
