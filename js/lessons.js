// The unit's 12 lessons (missions). Lesson content files come in Phase 2.
export const LESSONS = [
  { id: 'P01', n: 1, title: 'Authentication and MFA', icon: '🔐', week: 1 },
  { id: 'P02', n: 2, title: 'Spot the Scam', icon: '🕵️', week: 1 },
  { id: 'P03', n: 3, title: 'Encryption and classical ciphers', icon: '📜', week: 2 },
  { id: 'P04', n: 4, title: 'Encrypt & Ambush', icon: '⚔️', week: 2 },
  { id: 'P05', n: 5, title: 'Networks and packets', icon: '📦', week: 3 },
  { id: 'P06', n: 6, title: 'Securing data in transit: HTTPS and XOR', icon: '🔒', week: 3 },
  { id: 'P07', n: 7, title: 'Formative + when scams get smart', icon: '🤖', week: 4 },
  { id: 'P08', n: 8, title: 'Cracking passwords and hardware', icon: '🧮', week: 4 },
  { id: 'P09', n: 9, title: 'Breaking ciphers', icon: '🧩', week: 5 },
  { id: 'P10', n: 10, title: 'Digital footprint and privacy', icon: '👣', week: 5 },
  { id: 'P11', n: 11, title: 'Revision', icon: '🎯', week: 6 },
  { id: 'P12', n: 12, title: 'Summative test', icon: '🏁', week: 6 },
];

// Whether a lesson is available to a class. Any open lesson can be led by the teacher
// (students' screens follow) or done self-paced (catch-up, absence, teacher away).
export const LESSON_STATES = {
  locked: 'Locked',
  open: 'Open',
};
// Older values from early test classes all mean "open".
export const lessonState = v => (!v || v === 'locked' ? 'locked' : 'open');
