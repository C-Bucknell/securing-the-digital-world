// Securing the Digital World – rules tests for Phase 2 paths: lesson answer keys, responses,
// presence, progress, and Packet Puzzle Live (ppGames, ppGroups, ppTraffic).
// Runs against the Realtime Database emulator only. Run with: npm test
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, push } from 'firebase/database';

let env;
const ms = (email) => ({ email, firebase: { sign_in_provider: 'microsoft.com' } });
const AN = { firebase: { sign_in_provider: 'anonymous' } };
const db = (uid, tok) => (uid ? env.authenticatedContext(uid, tok).database() : env.unauthenticatedContext().database());
const admin = () => db('admin1', ms('admin@school.edu.au'));
const tA = () => db('tA', ms('ta@a.edu.au'));
const tB = () => db('tB', ms('tb@b.edu.au'));
const tPend = () => db('tPend', ms('tp@a.edu.au'));
const stu = (n) => db('s' + n, ms(`s${n}@a.edu.au`));
const anon = () => db('anon1', AN);
const answer = (v, locked = false) => ({ v: JSON.stringify(v), locked, at: 1 });
const member = (n) => ({ email: `s${n}@a.edu.au`, alias: 'Agent' + n, joinCode: 'ABC234', joinedAt: 1 });
const cls = (t, s, lessons) => ({ name: '8A', schoolId: s, teacherUid: t, joinCode: 'ABC234', open: true, lessons });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-sdw-p2',
    database: { rules: readFileSync(process.env.RULES_FILE || new URL('../database.rules.json', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (c) => {
    await set(ref(c.database()), {
      roles: { admins: { admin1: { name: 'A1' } } },
      schools: { sA: { name: 'A' }, sB: { name: 'B' } },
      teachers: { tA: { status: 'active', schoolId: 'sA' }, tB: { status: 'active', schoolId: 'sB' }, tPend: { status: 'pending', schoolId: 'sA' } },
      classes: { c1: cls('tA', 'sA', { P01: 'locked', P05: 'open' }), c2: cls('tB', 'sB', { P05: 'open' }) },
      members: { c1: { s2: member(2), s3: member(3) } },
      lessonKeys: { P05: { 'qc-wpan': 1 } },
      responses: { c1: { P05: { s3: { 'qc-wpan': answer(0, true) } } } },
      ppGames: { ABCD: { teacher: 'tA', status: 'lobby' } },
    });
  });
});

// ---------------------------------------------------------------- answer keys
test('active teachers and admins can read answer keys; students, pending teachers and guests cannot', async () => {
  await assertSucceeds(get(ref(tA(), 'lessonKeys/P05')));
  await assertSucceeds(get(ref(admin(), 'lessonKeys/P05')));
  await assertFails(get(ref(stu(2), 'lessonKeys/P05')));
  await assertFails(get(ref(tPend(), 'lessonKeys/P05')));
  await assertFails(get(ref(anon(), 'lessonKeys/P05')));
  await assertFails(get(ref(db(null), 'lessonKeys/P05')));
});
test('only admins can change answer keys', async () => {
  await assertSucceeds(set(ref(admin(), 'lessonKeys/P05/qc-ack'), 1));
  await assertFails(set(ref(tA(), 'lessonKeys/P05/qc-ack'), 2));
  await assertFails(set(ref(stu(2), 'lessonKeys/P05/qc-ack'), 2));
});

// ---------------------------------------------------------------- responses
test('a member can save an answer in an open lesson', async () => {
  await assertSucceeds(set(ref(stu(2), 'responses/c1/P05/s2/qc-wpan'), answer(1)));
  await assertSucceeds(set(ref(stu(2), 'responses/c1/P05/s2/qc-wpan'), answer(1, true)));
});
test('a member cannot answer in a locked lesson', async () => {
  await assertFails(set(ref(stu(2), 'responses/c1/P01/s2/x'), answer(1)));
});
test('a locked-in answer cannot be changed or deleted by the student', async () => {
  await assertFails(set(ref(stu(3), 'responses/c1/P05/s3/qc-wpan'), answer(1, true)));
  await assertFails(remove(ref(stu(3), 'responses/c1/P05/s3/qc-wpan')));
});
test('a student cannot answer for a classmate or in a class they are not in', async () => {
  await assertFails(set(ref(stu(2), 'responses/c1/P05/s3/qc-ack'), answer(1)));
  await assertFails(set(ref(stu(2), 'responses/c2/P05/s2/qc-ack'), answer(1)));
  await assertFails(set(ref(stu(9), 'responses/c1/P05/s9/qc-ack'), answer(1)));
});
test('answers must be the right shape and size', async () => {
  await assertFails(set(ref(stu(2), 'responses/c1/P05/s2/a'), { v: 'x'.repeat(2001), locked: false, at: 1 }));
  await assertFails(set(ref(stu(2), 'responses/c1/P05/s2/a'), { v: '1', at: 1 }));
  await assertFails(set(ref(stu(2), 'responses/c1/P05/s2/a'), { ...answer(1), name: 'extra' }));
});
test('a student reads only their own answers; the class teacher and admins read the class', async () => {
  await assertSucceeds(get(ref(stu(3), 'responses/c1/P05/s3')));
  await assertFails(get(ref(stu(2), 'responses/c1/P05/s3')));
  await assertFails(get(ref(stu(2), 'responses/c1')));
  await assertSucceeds(get(ref(tA(), 'responses/c1')));
  await assertFails(get(ref(tB(), 'responses/c1')));
  await assertSucceeds(get(ref(admin(), 'responses/c1')));
});
test('the class teacher can clear an answer so a student can try again', async () => {
  await assertSucceeds(remove(ref(tA(), 'responses/c1/P05/s3/qc-wpan')));
  await assertFails(remove(ref(tB(), 'responses/c1/P05/s3')));
});

// ---------------------------------------------------------------- presence
test('a member can write and remove only their own presence', async () => {
  const p = { lessonId: 'P05', screen: 3, mode: 'live', at: 1 };
  await assertSucceeds(set(ref(stu(2), 'presence/c1/s2'), p));
  await assertSucceeds(remove(ref(stu(2), 'presence/c1/s2')));
  await assertFails(set(ref(stu(2), 'presence/c1/s3'), p));
  await assertFails(set(ref(stu(9), 'presence/c1/s9'), p));
  await assertFails(set(ref(stu(2), 'presence/c1/s2'), { ...p, mode: 'hacking' }));
});
test('only the class teacher and admins see who is connected', async () => {
  await assertSucceeds(get(ref(tA(), 'presence/c1')));
  await assertSucceeds(get(ref(admin(), 'presence/c1')));
  await assertFails(get(ref(tB(), 'presence/c1')));
  await assertFails(get(ref(stu(2), 'presence/c1')));
});

// ---------------------------------------------------------------- progress
test('a member records their own lesson progress, as the player does', async () => {
  await assertSucceeds(update(ref(stu(2), 'progress/c1/s2/P05'), { screen: 4, mode: 'self', at: 1, 'seen/brief': true }));
  await assertSucceeds(get(ref(stu(2), 'progress/c1/s2')));
  await assertFails(get(ref(stu(2), 'progress/c1/s3')));
  await assertFails(update(ref(stu(2), 'progress/c1/s3/P05'), { screen: 1 }));
  await assertFails(update(ref(stu(2), 'progress/c1/s2/P05'), { score: 100 }));
  await assertFails(update(ref(stu(2), 'progress/c1/s2/XYZ'), { screen: 1 }));
});
test('the class teacher reads class progress; other teachers cannot', async () => {
  await assertSucceeds(get(ref(tA(), 'progress/c1')));
  await assertFails(get(ref(tB(), 'progress/c1')));
});

// ---------------------------------------------------------------- live lesson control
test('the class teacher controls the live screen and reveals answers; students cannot', async () => {
  await assertSucceeds(update(ref(tA(), 'classes/c1/live'), { lessonId: 'P05', screen: 3, open: 3 }));
  await assertSucceeds(set(ref(tA(), 'classes/c1/reveals/P05/qc-wpan'), 1));
  await assertSucceeds(get(ref(stu(2), 'classes/c1/reveals/P05')));
  await assertFails(update(ref(stu(2), 'classes/c1/live'), { screen: 9 }));
  await assertFails(set(ref(stu(2), 'classes/c1/reveals/P05/qc-ack'), 1));
});

// ---------------------------------------------------------------- Packet Puzzle Live
test('an active teacher can create a Packet Puzzle game; students, pending teachers and guests cannot', async () => {
  await assertSucceeds(set(ref(tA(), 'ppGames/WXYZ'), { teacher: 'tA', status: 'lobby', classId: 'c1' }));
  await assertFails(set(ref(stu(2), 'ppGames/QRST'), { teacher: 's2', status: 'lobby' }));
  await assertFails(set(ref(tPend(), 'ppGames/QRST'), { teacher: 'tPend', status: 'lobby' }));
  await assertFails(set(ref(anon(), 'ppGames/QRST'), { teacher: 'anon1', status: 'lobby' }));
  await assertFails(set(ref(tA(), 'ppGames/bad1'), { teacher: 'tA', status: 'lobby' }));
});
test('only the game teacher can change or end a game', async () => {
  await assertSucceeds(update(ref(tA(), 'ppGames/ABCD'), { status: 'r1' }));
  await assertFails(update(ref(tB(), 'ppGames/ABCD'), { status: 'ended' }));
  await assertFails(update(ref(stu(2), 'ppGames/ABCD'), { status: 'ended' }));
  await assertSucceeds(remove(ref(tA(), 'ppGames/ABCD')));
});
test('a signed-in student can join a game as their own group only', async () => {
  await assertSucceeds(set(ref(stu(2), 'ppGroups/ABCD/s2'), { name: 'Falcon', idx: 0, joinedAt: 1 }));
  await assertFails(set(ref(stu(2), 'ppGroups/ABCD/s3'), { name: 'Falcon', idx: 0, joinedAt: 1 }));
  await assertFails(set(ref(stu(2), 'ppGroups/NONE/s2'), { name: 'Falcon', idx: 0, joinedAt: 1 }));
  await assertFails(set(ref(stu(2), 'ppGroups/ABCD/s2'), { name: 'x'.repeat(21), idx: 0, joinedAt: 1 }));
  await assertFails(set(ref(anon(), 'ppGroups/ABCD/anon1'), { name: 'Falcon', idx: 0, joinedAt: 1 }));
});
test('a group can send a short message once it has joined; it cannot pretend to be another group', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'ppGroups/ABCD/s2'), { name: 'Falcon' }));
  await assertSucceeds(push(ref(stu(2), 'ppTraffic/ABCD'), { fromUid: 's2', text: 'HELLO', enc: false, ts: 1 }));
  await assertFails(push(ref(stu(2), 'ppTraffic/ABCD'), { fromUid: 's3', text: 'HELLO', enc: false, ts: 1 }));
  await assertFails(push(ref(stu(2), 'ppTraffic/ABCD'), { fromUid: 's2', text: 'x'.repeat(41), enc: false, ts: 1 }));
  await assertFails(push(ref(stu(3), 'ppTraffic/ABCD'), { fromUid: 's3', text: 'HELLO', enc: false, ts: 1 }));
});
test('Packet Puzzle data does not touch the Encrypt & Ambush games path', async () => {
  await assertFails(set(ref(tA(), 'games/ABCD/groups/s2'), { name: 'x' }));
});

// ---------------------------------------------------------------- My notes
test('a member saves their own lesson notes; classmates cannot read or write them', async () => {
  const n = { b: { 'network-0': 'network' }, f: { N1: 'A LAN is local.' }, at: 1 };
  await assertSucceeds(set(ref(stu(2), 'notes/c1/s2/P05'), n));
  await assertSucceeds(get(ref(stu(2), 'notes/c1/s2/P05')));
  await assertFails(get(ref(stu(3), 'notes/c1/s2/P05')));
  await assertFails(set(ref(stu(3), 'notes/c1/s2/P05'), n));
  await assertFails(set(ref(stu(9), 'notes/c1/s9/P05'), n));
});
test('notes must be the right shape and size', async () => {
  await assertFails(set(ref(stu(2), 'notes/c1/s2/P05'), { b: {}, f: { N1: 'x' } }));
  await assertFails(set(ref(stu(2), 'notes/c1/s2/P05'), { f: { N1: 'x'.repeat(3001) }, at: 1 }));
  await assertFails(set(ref(stu(2), 'notes/c1/s2/P05'), { b: { a: 'x'.repeat(61) }, at: 1 }));
  await assertFails(set(ref(stu(2), 'notes/c1/s2/P05'), { f: { hack: 'x' }, at: 1 }));
  await assertFails(set(ref(stu(2), 'notes/c1/s2/P05'), { score: 5, at: 1 }));
});
test('the class teacher and admins can read class notes; other teachers cannot', async () => {
  await assertSucceeds(get(ref(tA(), 'notes/c1')));
  await assertSucceeds(get(ref(admin(), 'notes/c1')));
  await assertFails(get(ref(tB(), 'notes/c1')));
});

// ---------------------------------------------------------------- attendance
test('the class teacher records and changes attendance; students and other teachers cannot', async () => {
  await assertSucceeds(set(ref(tA(), 'attendance/c1/sess1'), { lessonId: 'P05', startedAt: 1, by: 'tA' }));
  await assertSucceeds(set(ref(tA(), 'attendance/c1/sess1/marks/s2'), { s: 'present', at: 2, auto: true }));
  await assertSucceeds(set(ref(tA(), 'attendance/c1/sess1/marks/s2'), { s: 'late', at: 3, auto: false }));
  await assertSucceeds(update(ref(tA(), 'attendance/c1/sess1'), { endedAt: 4, 'marks/s3': { s: 'absent', at: 4, auto: true } }));
  await assertSucceeds(get(ref(tA(), 'attendance/c1')));
  await assertSucceeds(get(ref(admin(), 'attendance/c1')));
  await assertFails(get(ref(tB(), 'attendance/c1')));
  await assertFails(get(ref(stu(2), 'attendance/c1')));
  await assertFails(set(ref(stu(2), 'attendance/c1/sess1/marks/s2'), { s: 'present', at: 5 }));
  await assertFails(set(ref(tB(), 'attendance/c1/sess2'), { lessonId: 'P05', startedAt: 1 }));
});
test('attendance marks must be present, late or absent', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'attendance/c1/sess1'), { lessonId: 'P05', startedAt: 1 }));
  await assertFails(set(ref(tA(), 'attendance/c1/sess1/marks/s2'), { s: 'wagging', at: 1 }));
  await assertFails(set(ref(tA(), 'attendance/c1/sess1/marks/s2'), { s: 'present' }));
  await assertFails(set(ref(tA(), 'attendance/c1/sess9'), { lessonId: 'P05' }));
});

// ---------------------------------------------------------------- clearing and deleting class data
test('the class teacher can clear a lesson\'s answers and delete a class\'s data, but not write at those levels', async () => {
  await assertSucceeds(remove(ref(tA(), 'responses/c1/P05')));
  await assertSucceeds(remove(ref(tA(), 'responses/c1')));
  await assertSucceeds(remove(ref(tA(), 'progress/c1')));
  await assertSucceeds(remove(ref(tA(), 'presence/c1')));
  await assertSucceeds(remove(ref(tA(), 'notes/c1')));
  await assertSucceeds(remove(ref(tA(), 'attendance/c1')));
  await assertFails(set(ref(tA(), 'responses/c1/P05'), { s2: { x: { v: '1', locked: true, at: 1 } } }));
  await assertFails(set(ref(tA(), 'progress/c1'), { s2: { P05: { screen: 1 } } }));
});
test('other teachers and students cannot clear a class\'s data', async () => {
  await assertFails(remove(ref(tB(), 'responses/c1/P05')));
  await assertFails(remove(ref(tB(), 'progress/c1')));
  await assertFails(remove(ref(stu(2), 'responses/c1/P05')));
  await assertFails(remove(ref(stu(2), 'notes/c1')));
});
test('the class teacher can delete their whole class, in the order the class page does it', async () => {
  await env.withSecurityRulesDisabled(c => update(ref(c.database()), { 'joinCodes/ABC234': { classId: 'c1', schoolId: 'sA' }, 'studentClasses/s2/c1': true, 'teacherClasses/tA/c1': true }));
  for (const p of ['responses/c1', 'progress/c1', 'presence/c1', 'notes/c1', 'attendance/c1', 'members/c1/s2', 'members/c1/s3',
    'studentClasses/s2/c1', 'joinCodes/ABC234', 'teacherClasses/tA/c1', 'classes/c1']) await assertSucceeds(remove(ref(tA(), p)));
  await assertFails(remove(ref(tB(), 'classes/c2/name')));
});

// ---------------------------------------------------------------- teacher-led only lessons and released answers
test('students can answer in a "teacher-led only" lesson, and not in a locked one', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'classes/c1/lessons/P05'), 'led'));
  await assertSucceeds(set(ref(stu(2), 'responses/c1/P05/s2/qc-wpan'), answer(1, true)));
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'classes/c1/lessons/P05'), 'locked'));
  await assertFails(set(ref(stu(2), 'responses/c1/P05/s2/qc-ack'), answer(1)));
});
test('the class teacher can release and hide all answers for a lesson; students cannot', async () => {
  await assertSucceeds(update(ref(tA(), 'classes/c1/reveals/P05'), { 'qc-wpan': 1, 'qc-ack': 1 }));
  await assertFails(update(ref(stu(2), 'classes/c1/reveals/P05'), { 'qc-wpan': 2 }));
  await assertSucceeds(remove(ref(tA(), 'classes/c1/reveals/P05')));
  await assertFails(remove(ref(tB(), 'classes/c1/reveals/P05')));
});

// ---------------------------------------------------------------- Phish or Legit (polGames / polPlayers)
const polGame = (t, status = 'lobby') => ({ teacher: t, status, count: 20, showBoard: false, createdAt: 1, classId: 'c1' });
test('active teachers and admins can create Phish or Legit games; students and pending teachers cannot', async () => {
  await assertSucceeds(set(ref(tA(), 'polGames/WXYZ'), polGame('tA')));
  await assertSucceeds(set(ref(admin(), 'polGames/WXYA'), polGame('admin1')));
  await assertFails(set(ref(stu(2), 'polGames/WXYB'), polGame('s2')));
  await assertFails(set(ref(tPend(), 'polGames/WXYC'), polGame('tPend')));
  await assertFails(set(ref(tA(), 'polGames/WXYD'), polGame('tB')));            // must be the creator
  await assertFails(set(ref(tA(), 'polGames/WXYE'), { ...polGame('tA'), count: 500 }));
  await assertFails(set(ref(tA(), 'polGames/bad1'), polGame('tA')));             // code must be 4 capital letters
});
test('only the game\'s teacher can change or delete a Phish or Legit game', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'polGames/WXYZ'), polGame('tA')));
  await assertSucceeds(update(ref(tA(), 'polGames/WXYZ'), { status: 'open' }));
  await assertFails(update(ref(tB(), 'polGames/WXYZ'), { status: 'closed' }));
  await assertFails(update(ref(stu(2), 'polGames/WXYZ'), { status: 'closed' }));
  await assertSucceeds(remove(ref(tA(), 'polGames/WXYZ')));
});
test('students play as themselves only, and not after the game is closed', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'polGames/WXYZ'), polGame('tA', 'open')));
  const p = { name: 'Agent2', joinedAt: 1, items: [1, 2, 3], answers: {}, startedAt: 0, finishedAt: 0 };
  await assertSucceeds(set(ref(stu(2), 'polPlayers/WXYZ/s2'), p));
  await assertSucceeds(update(ref(stu(2), 'polPlayers/WXYZ/s2'), { 'answers/0': { v: 'phish', flags: ['UNS'], note: 'out of the blue', t: 2 } }));
  await assertFails(set(ref(stu(2), 'polPlayers/WXYZ/s3'), p));
  await assertFails(update(ref(stu(2), 'polPlayers/WXYZ/s2'), { name: 'x'.repeat(30) }));
  await assertFails(set(ref(stu(2), 'polPlayers/NONE/s2'), p));                  // no such game
  await assertSucceeds(remove(ref(tA(), 'polPlayers/WXYZ/s2')));                 // teacher can remove a player
  await env.withSecurityRulesDisabled(c => update(ref(c.database(), 'polGames/WXYZ'), { status: 'closed' }));
  await assertFails(set(ref(stu(2), 'polPlayers/WXYZ/s2'), p));
});

// ---------------------------------------------------------------- relief codes
const DAY = 86400000;
const relief = (o = {}) => ({ cid: 'c1', lid: 'P05', from: Date.now() - 1000, expires: Date.now() + DAY - 2000, by: 'tA', className: '8A', ...o });
const rel = () => db('relief1', { firebase: { sign_in_provider: 'anonymous' } });
const startRelief = async (code = 'ABCDEFGH', o = {}) => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'reliefCodes/' + code), relief(o)));
  await assertSucceeds(set(ref(rel(), 'reliefSessions/relief1'), { code, cid: 'c1', at: 1 }));
};
test('the class teacher creates and cancels relief codes; others cannot', async () => {
  await assertSucceeds(set(ref(tA(), 'reliefCodes/ABCDEFGH'), relief()));
  await assertFails(set(ref(tB(), 'reliefCodes/ABCDEFGJ'), relief({ by: 'tB' })));         // not their class
  await assertFails(set(ref(stu(2), 'reliefCodes/ABCDEFGK'), relief({ by: 's2' })));
  await assertFails(set(ref(tA(), 'reliefCodes/ABCDEFGL'), relief({ expires: Date.now() + 3 * DAY }))); // more than one day
  await assertSucceeds(set(ref(tA(), 'reliefCodes/ABCDEFGM'), relief({ from: Date.now() + 14 * DAY, expires: Date.now() + 14 * DAY + 3600000 }))); // two weeks ahead
  await assertFails(set(ref(tA(), 'reliefCodes/ABCDEFGN'), relief({ from: Date.now() + 16 * DAY, expires: Date.now() + 16 * DAY + 3600000 })));  // too far ahead
  await assertFails(set(ref(tA(), 'reliefCodes/abc'), relief()));                         // bad code
  await assertFails(update(ref(tB(), 'reliefCodes/ABCDEFGH'), { lid: 'P06' }));
  await assertSucceeds(remove(ref(tA(), 'reliefCodes/ABCDEFGH')));
});
test('a relief teacher with a valid code sees where students are (no names), and nothing else', async () => {
  await startRelief();
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'presence/c1/s2'), { lessonId: 'P05', screen: 4, mode: 'self', at: 1, done: false }));
  await assertSucceeds(get(ref(rel(), 'presence/c1')));
  await assertFails(get(ref(rel(), 'presence/c2')));
  await assertFails(set(ref(rel(), 'classes/c1/live'), { lessonId: 'P05', screen: 0, startedAt: 1, by: 'relief1' })); // can't drive screens
  await assertSucceeds(get(ref(rel(), 'progress/c1')));                                   // screens seen, no answers
  await assertFails(get(ref(rel(), 'progress/c2')));
  for (const p of ['classes/c1', 'classes/c1/name', 'classes/c1/live', 'members/c1', 'members/c1/s2', 'responses/c1/P05', 'attendance/c1', 'notes/c1', 'lessonKeys/P05'])
    await assertFails(get(ref(rel(), p)));
  await assertFails(set(ref(rel(), 'classes/c1/reveals/P05/qc-wpan'), 1));
  await assertSucceeds(set(ref(stu(2), 'presence/c1/s2'), { lessonId: 'P05', screen: 5, mode: 'self', at: 2, done: true }));
});
test('relief roster and note live apart from the code, and only the class teacher writes them', async () => {
  await assertSucceeds(set(ref(tA(), 'reliefCodes/ABCDEFGH'), relief({ students: 24, lessons: { P05: 'open', P11: 'led' } })));
  await assertFails(set(ref(tA(), 'reliefCodes/ABCDEFGJ'), relief({ roster: { s2: { a: 'Agent2', e: 's2@a.edu.au' } } }))); // not in the code any more
  await assertFails(set(ref(tA(), 'reliefCodes/ABCDEFGK'), relief({ note: 'hi' })));
  const data = { note: 'Seating plan is on the desk.', roster: { s2: { a: 'Agent2', e: 's2@a.edu.au' }, s3: { a: 'Agent3', e: 'S3K7Q2' } } };
  await assertSucceeds(set(ref(tA(), 'reliefData/ABCDEFGH'), data));
  await assertFails(set(ref(tB(), 'reliefData/ABCDEFGH'), data));
  await assertFails(set(ref(tA(), 'reliefData/ABCDEFGL'), data));                          // no such code
  await assertFails(set(ref(tA(), 'reliefData/ABCDEFGH'), { ...data, roster: { s2: { a: 'Agent2', e: 'x', phone: '0400' } } }));
  await assertFails(set(ref(tA(), 'reliefData/ABCDEFGH'), { ...data, note: 'x'.repeat(700) }));
  await assertSucceeds(set(ref(tA(), 'reliefData/ABCDEFGH'), { note: 'No students have joined yet.' }));  // empty class: no roster
  await assertSucceeds(set(ref(tA(), 'reliefData/ABCDEFGH'), data));
  await assertSucceeds(get(ref(tA(), 'reliefData/ABCDEFGH')));
  await assertFails(get(ref(tB(), 'reliefData/ABCDEFGH')));
  await assertFails(get(ref(stu(2), 'reliefData/ABCDEFGH')));
  await assertSucceeds(update(ref(tA(), 'reliefUses'), { ABCDEFGH: null }));
  await assertSucceeds(update(ref(tA(), 'reliefData'), { ABCDEFGH: null }));
  await assertSucceeds(update(ref(tA(), 'reliefCodes'), { ABCDEFGH: null }));
});
test('the roster can only be read on the day, by the device using the code; uses are logged for the teacher', async () => {
  const data = { roster: { s2: { a: 'Agent2', e: 's2@a.edu.au' } } };
  // made for tomorrow: nobody but the teacher can read the roster yet
  await env.withSecurityRulesDisabled(async c => { await set(ref(c.database(), 'reliefCodes/ABCDEFGH'), relief({ from: Date.now() + DAY, expires: Date.now() + 2 * DAY })); await set(ref(c.database(), 'reliefData/ABCDEFGH'), data); });
  await assertSucceeds(get(ref(rel(), 'reliefCodes/ABCDEFGH')));                           // can see when it starts
  await assertFails(get(ref(rel(), 'reliefData/ABCDEFGH')));
  await assertFails(set(ref(rel(), 'reliefUses/ABCDEFGH/relief1'), { first: 1, last: 1, dev: 'Chrome on Windows' }));
  // today's code
  await startRelief('ABCDEFGJ');
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'reliefData/ABCDEFGJ'), data));
  await assertSucceeds(get(ref(rel(), 'reliefData/ABCDEFGJ')));
  await assertFails(get(ref(rel(), 'reliefData/ABCDEFGH')));                               // only the code it is using
  await assertSucceeds(set(ref(rel(), 'reliefUses/ABCDEFGJ/relief1'), { first: 5, last: 5, dev: 'Chrome on Windows' }));
  await assertSucceeds(update(ref(rel(), 'reliefUses/ABCDEFGJ/relief1'), { last: 9 }));
  await assertFails(update(ref(rel(), 'reliefUses/ABCDEFGJ/relief1'), { first: 1 }));      // can't rewrite when it was first opened
  await assertFails(set(ref(rel(), 'reliefUses/ABCDEFGJ/other'), { first: 5, last: 5, dev: 'x' }));
  await assertFails(remove(ref(rel(), 'reliefUses/ABCDEFGJ/relief1')));                    // can't hide its own use
  await assertFails(get(ref(rel(), 'reliefUses/ABCDEFGJ')));
  await assertSucceeds(get(ref(tA(), 'reliefUses/ABCDEFGJ')));
  await assertFails(get(ref(tB(), 'reliefUses/ABCDEFGJ')));
  // after its time window ends
  await env.withSecurityRulesDisabled(c => update(ref(c.database(), 'reliefCodes/ABCDEFGJ'), { expires: Date.now() - 1 }));
  await assertFails(get(ref(rel(), 'reliefData/ABCDEFGJ')));
  await assertFails(update(ref(rel(), 'reliefUses/ABCDEFGJ/relief1'), { last: 99 }));
});
test('relief codes stop working outside their day', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'reliefCodes/ABCDEFGH'), relief({ from: Date.now() + DAY, expires: Date.now() + 2 * DAY })));
  await assertFails(set(ref(rel(), 'reliefSessions/relief1'), { code: 'ABCDEFGH', cid: 'c1', at: 1 })); // not yet
  await startRelief('ABCDEFGJ');
  await assertSucceeds(get(ref(rel(), 'presence/c1')));
  await env.withSecurityRulesDisabled(c => update(ref(c.database(), 'reliefCodes/ABCDEFGJ'), { expires: Date.now() - 1 }));
  await assertFails(get(ref(rel(), 'presence/c1')));                                       // expired
  await assertFails(get(ref(rel(), 'progress/c1')));
});
test('the relief page records its visit the way relief.js does it', async () => {
  await startRelief('ABCDEFGJ');
  const r = rel(), p = 'reliefUses/ABCDEFGJ/relief1', now = Date.now();
  await assertFails(update(ref(r, p), { last: now }));                                   // first visit: nothing to update yet
  await assertSucceeds(set(ref(r, p), { first: now, last: now, dev: 'Edge on Windows' }));
  await assertSucceeds(update(ref(r, p), { last: now + 60000 }));                         // heartbeat
});

// ---------------------------------------------------------------- race games: XOR Vault and Code Breakers (raceGames / racePlayers)
const raceGame = (t, status = 'lobby', extra = {}) => ({ teacher: t, kind: 'xor-vault', status, showBoard: true, createdAt: 1, classId: 'c1', ...extra });
const racer = (name = 'Agent2') => ({ name, joinedAt: 1 });
test('active teachers and admins can create race games; students and pending teachers cannot', async () => {
  await assertSucceeds(set(ref(tA(), 'raceGames/RACE'), raceGame('tA')));
  await assertSucceeds(set(ref(admin(), 'raceGames/RACF'), { ...raceGame('admin1'), kind: 'code-breakers' }));
  await assertFails(set(ref(stu(2), 'raceGames/RACG'), raceGame('s2')));
  await assertFails(set(ref(tPend(), 'raceGames/RACH'), raceGame('tPend')));
  await assertFails(set(ref(tA(), 'raceGames/RACJ'), raceGame('tB')));                    // must be the creator
  await assertFails(set(ref(tA(), 'raceGames/RACK'), { ...raceGame('tA'), kind: 'other' }));
  await assertFails(set(ref(tA(), 'raceGames/RACL'), { ...raceGame('tA'), answer: 'SAFE' })); // nothing extra
  await assertFails(set(ref(tA(), 'raceGames/rac1'), raceGame('tA')));                    // code must be 4 capital letters
});
test('only the race game\'s teacher can start it, release puzzles, end it or delete it', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'raceGames/RACE'), raceGame('tA')));
  await assertSucceeds(update(ref(tA(), 'raceGames/RACE'), { status: 'live', startedAt: 5, 'released/v1': 5 }));
  await assertSucceeds(update(ref(tA(), 'raceGames/RACE'), { 'released/v2': 6, showBoard: false }));
  await assertFails(update(ref(tA(), 'raceGames/RACE'), { status: 'paused' }));
  await assertFails(update(ref(stu(2), 'raceGames/RACE'), { 'released/v3': 7 }));
  await assertFails(update(ref(tB(), 'raceGames/RACE'), { status: 'closed' }));
  await assertSucceeds(update(ref(tA(), 'raceGames/RACE'), { status: 'closed', endedAt: 9 }));
  await assertSucceeds(remove(ref(tA(), 'raceGames/RACE')));
});
test('students join and play race games as themselves only', async () => {
  const t0 = Date.now();
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'raceGames/RACE'), raceGame('tA', 'live', { released: { v1: t0 } })));
  await assertSucceeds(set(ref(stu(2), 'racePlayers/RACE/s2'), racer()));
  await assertSucceeds(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'tries/v1': 1 }));
  await assertSucceeds(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v1': t0 + 1000 }));
  await assertFails(set(ref(stu(2), 'racePlayers/RACE/s3'), racer('Agent3')));          // not as a classmate
  await assertFails(update(ref(stu(3), 'racePlayers/RACE/s2'), { 'solved/v1': t0 + 2 }));
  await assertFails(set(ref(stu(2), 'racePlayers/NONE/s2'), racer()));                  // no such game
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { name: 'x'.repeat(30) }));
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { score: 9999 }));       // scores are worked out, never stored
  await assertSucceeds(get(ref(stu(3), 'racePlayers/RACE')));                           // leaderboard: players can read the game
});
test('a race solve time cannot be faked: only released puzzles, not in the future, not changed later', async () => {
  const t0 = Date.now();
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'raceGames/RACE'), raceGame('tA', 'live', { released: { v1: t0 } })));
  await assertSucceeds(set(ref(stu(2), 'racePlayers/RACE/s2'), racer()));
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v2': t0 + 5 }));          // v2 not released yet
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v1': t0 + 3600000 }));    // in the future
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v1': t0 - 600000 }));     // before it opened
  await assertSucceeds(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v1': t0 + 10 }));
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'solved/v1': t0 + 1 }));          // can't move an earlier time
  await assertFails(update(ref(stu(2), 'racePlayers/RACE/s2'), { 'tries/v2': 1 }));                // tries only on released puzzles
});
test('players cannot change a closed race game; the teacher can remove a player', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'raceGames/RACE'), raceGame('tA', 'live', { released: { v1: 1 } })));
  await assertSucceeds(set(ref(stu(2), 'racePlayers/RACE/s2'), racer()));
  await assertFails(remove(ref(tB(), 'racePlayers/RACE/s2')));
  await assertSucceeds(remove(ref(tA(), 'racePlayers/RACE/s2')));
  await env.withSecurityRulesDisabled(c => update(ref(c.database(), 'raceGames/RACE'), { status: 'closed' }));
  await assertFails(set(ref(stu(2), 'racePlayers/RACE/s2'), racer()));
});
