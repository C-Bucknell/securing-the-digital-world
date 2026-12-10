// The unit's 12 lessons (missions). Lesson 11 is a recap (not a teacher-run revision lesson: students revise on their own). A lesson with ready: true has a content file in lessons/ (e.g. lessons/P05.js).
export const LESSONS = [
  { id: 'P01', n: 1, title: 'Authentication and MFA', icon: '🔐', week: 1, ready: true },
  { id: 'P02', n: 2, title: 'Spot the Scam', icon: '🕵️', week: 1, ready: true },
  { id: 'P03', n: 3, title: 'Encryption and classical ciphers', icon: '📜', week: 2, ready: true },
  // lockSims: while the teacher leads this lesson at or past screen index `from`, students' simulators of these kinds are locked
  // in every lesson (so the cipher wheel can't be used during the Encrypt & Ambush game). Screen 3 is "Play Encrypt & Ambush".
  { id: 'P04', n: 4, title: 'Encrypt & Ambush', icon: '⚔️', week: 2, ready: true, noNotes: true, lockSims: { from: 3, sims: ['caesar'], why: 'while the Encrypt & Ambush game is on' } },
  { id: 'P05', n: 5, title: 'Networks and packets', icon: '📦', week: 3, ready: true },
  { id: 'P06', n: 6, title: 'Securing data in transit: HTTPS and XOR', icon: '🔒', week: 3, ready: true },
  { id: 'P07', n: 7, title: 'Formative + when scams get smart', icon: '🤖', week: 4, ready: true },
  { id: 'P08', n: 8, title: 'Cracking passwords and hardware', icon: '🧮', week: 4, ready: true },
  { id: 'P09', n: 9, title: 'Breaking ciphers', icon: '🧩', week: 5, ready: true },
  { id: 'P10', n: 10, title: 'Digital footprint and privacy', icon: '👣', week: 5, ready: true },
  { id: 'P11', n: 11, title: 'Recap and Phish or Legit', icon: '🎣', week: 6, ready: true, noNotes: true },
  { id: 'P12', n: 12, title: 'Summative assessment', icon: '🏁', week: 6, ready: true, noNotes: true },
];

// Whether a lesson is available to a class. Any open lesson can be led by the teacher
// (students' screens follow) or done self-paced (catch-up, absence, teacher away).
// locked – students can't see it · led – only while the teacher leads it · open – self-paced any time (and the teacher can still lead it)
export const LESSON_STATES = {
  locked: 'Locked',
  led: 'Teacher-led only',
  open: 'Self-paced',
};
// Older values from early test classes all mean "open" (self-paced).
export const lessonState = v => (!v || v === 'locked' ? 'locked' : v === 'led' ? 'led' : 'open');

// Loads a lesson's content file (screens, red note words, OneNote tags).
export async function loadLesson(id) {
  if (!/^P\d\d$/.test(id)) throw new Error('Unknown lesson');
  return (await import(`../lessons/${id}.js`)).default;
}
export const lessonInfo = id => LESSONS.find(l => l.id === id);

// Simulators locked for students by the class's live lesson (see lockSims above). Returns { sims, why } or null.
export function lockedSims(live) {
  const m = live && live.lessonId && LESSONS.find(l => l.id === live.lessonId);
  if (!m || !m.lockSims || (live.screen || 0) < m.lockSims.from) return null;
  return m.lockSims;
}
