// Securing the Digital World – database rules tests for the platform's own paths.
// Runs against the Realtime Database emulator only, never the live database.
// Run with: npm test
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, push } from 'firebase/database';

const P = 'RZNJbGMHzNYT6bGfl8LxgJbXnby2'; // primary owner
let env;
const ms = (email) => ({ email, firebase: { sign_in_provider: 'microsoft.com' } });
const pw = (email) => ({ email, firebase: { sign_in_provider: 'password' } });
const AN = { firebase: { sign_in_provider: 'anonymous' } };
const db = (uid, tok) => (uid ? env.authenticatedContext(uid, tok).database() : env.unauthenticatedContext().database());

// People
const owner = () => db(P, ms('owner@school.edu.au'));
const admin = () => db('admin1', ms('admin@school.edu.au'));
const tA = () => db('tA', ms('ta@school-a.edu.au'));         // active, school A
const tB = () => db('tB', ms('tb@school-b.edu.au'));         // active, school B
const tPend = () => db('tPend', ms('tp@school-a.edu.au'));   // pending
const tDeact = () => db('tDeact', ms('td@school-a.edu.au')); // deactivated
const stu = (n) => db('s' + n, ms(`s${n}@school-a.edu.au`)); // Microsoft student

const member = (n, code = 'ABC234', extra = {}) => ({ email: `s${n}@school-a.edu.au`, alias: 'Agent' + n, joinCode: code, method: 'microsoft', joinedAt: 1000, ...extra });
const newClass = (teacherUid, schoolId, extra = {}) => ({
  name: '8A Cyber', year: 8, semester: 1, unit: 'sdw', unitName: 'Securing the Digital World',
  schoolId, teacherUid, teacherName: 'T', joinCode: 'NEW234', open: true, createdAt: 1, ...extra,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-sdw',
    database: { rules: readFileSync(process.env.RULES_FILE || new URL('../database.rules.json', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (c) => {
    await set(ref(c.database()), {
      roles: { admins: { admin1: { name: 'A1' } } },
      schools: { sA: { name: 'School A' }, sB: { name: 'School B' } },
      teachers: {
        tA: { name: 'TA', status: 'active', schoolId: 'sA' },
        tB: { name: 'TB', status: 'active', schoolId: 'sB' },
        tPend: { name: 'TP', status: 'pending', schoolId: 'sA' },
        tDeact: { name: 'TD', status: 'deactivated', schoolId: 'sA' },
      },
      classes: {
        c1: newClass('tA', 'sA', { joinCode: 'ABC234', open: true }),
        c2: newClass('tB', 'sB', { joinCode: 'XYZ789', open: false }),
      },
      joinCodes: { ABC234: { classId: 'c1', schoolId: 'sA' }, XYZ789: { classId: 'c2', schoolId: 'sB' } },
      members: { c1: { s2: member(2), s3: member(3) } },
      studentClasses: { s2: { c1: true }, s3: { c1: true } },
      teacherClasses: { tA: { c1: true }, tB: { c2: true } },
    });
  });
});

// ---------------------------------------------------------------- classes: creating
test('a pending teacher cannot create a class', async () => {
  await assertFails(set(ref(tPend(), 'classes/cNew'), newClass('tPend', 'sA')));
});
test('a deactivated teacher cannot create a class', async () => {
  await assertFails(set(ref(tDeact(), 'classes/cNew'), newClass('tDeact', 'sA')));
});
test('an active teacher can create a class for their own school only', async () => {
  await assertSucceeds(set(ref(tA(), 'classes/cNew'), newClass('tA', 'sA')));
  await assertFails(set(ref(tA(), 'classes/cNew2'), newClass('tA', 'sB')));
});
test('an active teacher can create a class with push(), as the teacher page does', async () => {
  await assertSucceeds(push(ref(tA(), 'classes'), newClass('tA', 'sA')));
});
test('a teacher cannot create a class owned by someone else', async () => {
  await assertFails(set(ref(tA(), 'classes/cNew'), newClass('tB', 'sA')));
});
test('a class must belong to a school that exists', async () => {
  await assertFails(set(ref(admin(), 'classes/cNew'), newClass('admin1', 'sNope')));
});
test('an admin and the owner can create a class for any school', async () => {
  await assertSucceeds(set(ref(admin(), 'classes/cNew'), newClass('admin1', 'sB')));
  await assertSucceeds(set(ref(owner(), 'classes/cNew2'), newClass(P, 'sA')));
});
test('a student cannot create a class', async () => {
  await assertFails(set(ref(stu(1), 'classes/cNew'), newClass('s1', 'sA')));
});

// ---------------------------------------------------------------- classes: reading and changing
test("a teacher reads their own class but not another teacher's", async () => {
  await assertSucceeds(get(ref(tA(), 'classes/c1')));
  await assertFails(get(ref(tA(), 'classes/c2')));
});
test('only owners and admins can list all classes', async () => {
  await assertSucceeds(get(ref(admin(), 'classes')));
  await assertSucceeds(get(ref(owner(), 'classes')));
  await assertFails(get(ref(tA(), 'classes')));
  await assertFails(get(ref(stu(2), 'classes')));
});
test("a member reads their class; a non-member can't", async () => {
  await assertSucceeds(get(ref(stu(2), 'classes/c1')));
  await assertFails(get(ref(stu(1), 'classes/c1')));
  await assertFails(get(ref(db(null), 'classes/c1')));
});
test('the class teacher can open/close joining, lock/open lessons and lead', async () => {
  await assertSucceeds(update(ref(tA(), 'classes/c1'), { open: false }));
  await assertSucceeds(update(ref(tA(), 'classes/c1'), { 'lessons/P05': 'open' }));
  await assertSucceeds(update(ref(tA(), 'classes/c1'), { live: { lessonId: 'P05', screen: 0, startedAt: 1, by: 'tA' } }));
  await assertSucceeds(update(ref(tA(), 'classes/c1'), { live: null }));
});
test("another teacher or a student can't change a class", async () => {
  await assertFails(update(ref(tB(), 'classes/c1'), { open: false }));
  await assertFails(update(ref(stu(2), 'classes/c1'), { live: { lessonId: 'P05', screen: 3 } }));
});
test('a teacher cannot hand their class to another teacher; an admin can', async () => {
  await assertFails(update(ref(tA(), 'classes/c1'), { teacherUid: 'tB' }));
  await assertSucceeds(update(ref(admin(), 'classes/c1'), { teacherUid: 'tB' }));
});
test('a teacher cannot move their class to another school; an admin can', async () => {
  await assertFails(update(ref(tA(), 'classes/c1'), { schoolId: 'sB' }));
  await assertSucceeds(update(ref(admin(), 'classes/c1'), { schoolId: 'sB' }));
});

// ---------------------------------------------------------------- teacherClasses index
test('teachers manage their own class index only', async () => {
  await assertSucceeds(set(ref(tA(), 'teacherClasses/tA/c1'), true));
  await assertFails(set(ref(tA(), 'teacherClasses/tA/c2'), true)); // not their class
  await assertFails(set(ref(tA(), 'teacherClasses/tB/c1'), true));
  await assertSucceeds(get(ref(tA(), 'teacherClasses/tA')));
  await assertFails(get(ref(tA(), 'teacherClasses/tB')));
  await assertSucceeds(get(ref(admin(), 'teacherClasses/tB')));
});

// ---------------------------------------------------------------- joining codes
test('a joining code can be read without signing in, but codes cannot be listed', async () => {
  await assertSucceeds(get(ref(db(null), 'joinCodes/ABC234')));
  await assertFails(get(ref(db(null), 'joinCodes')));
  await assertFails(get(ref(stu(2), 'joinCodes')));
  await assertFails(get(ref(tA(), 'joinCodes')));
});
test('a teacher can create a code for their own class only, and not take over a code', async () => {
  await env.withSecurityRulesDisabled((c) => set(ref(c.database(), 'classes/cNew'), newClass('tA', 'sA')));
  await assertSucceeds(set(ref(tA(), 'joinCodes/NEW234'), { classId: 'cNew', schoolId: 'sA' }));
  await assertFails(set(ref(tB(), 'joinCodes/QQQ234'), { classId: 'c1', schoolId: 'sA' }));
  await assertFails(set(ref(tB(), 'joinCodes/ABC234'), { classId: 'c2', schoolId: 'sB' }));
  await assertFails(set(ref(stu(2), 'joinCodes/QQQ235'), { classId: 'c1', schoolId: 'sA' }));
});
test('codes must be 6 characters from the safe alphabet', async () => {
  await assertFails(set(ref(tA(), 'joinCodes/ABC10O'), { classId: 'c1', schoolId: 'sA' })); // 1, 0, O not allowed
  await assertFails(set(ref(tA(), 'joinCodes/ABC23'), { classId: 'c1', schoolId: 'sA' }));
});

// ---------------------------------------------------------------- joining a class (members)
test('a Microsoft student can join an open class with the right code, then index it', async () => {
  await assertSucceeds(set(ref(stu(1), 'members/c1/s1'), member(1)));
  await assertSucceeds(set(ref(stu(1), 'studentClasses/s1/c1'), true));
});
test('a class-code student (email/password account) can join an open class', async () => {
  const email = 'sam.p@abc234.students.sdw.invalid';
  const s = db('code1', pw(email));
  await assertSucceeds(set(ref(s, 'members/c1/code1'), { email, alias: 'Sam', joinCode: 'ABC234', method: 'code', joinedAt: 1 }));
});
test('a student cannot index a class before joining it', async () => {
  await assertFails(set(ref(stu(1), 'studentClasses/s1/c1'), true));
});
test('a student cannot join with the wrong code', async () => {
  await assertFails(set(ref(stu(1), 'members/c1/s1'), member(1, 'XYZ789')));
});
test('a student cannot join a closed class, even with the right code', async () => {
  await assertFails(set(ref(stu(1), 'members/c2/s1'), member(1, 'XYZ789')));
});
test("a student's member email must match their sign-in", async () => {
  await assertFails(set(ref(stu(1), 'members/c1/s1'), member(1, 'ABC234', { email: 'someone.else@school-a.edu.au' })));
});
test('anonymous and signed-out users cannot join', async () => {
  await assertFails(set(ref(db('anon1', AN), 'members/c1/anon1'), member(1)));
  await assertFails(set(ref(db(null), 'members/c1/s1'), member(1)));
});
test("a student cannot write or delete another student's member record", async () => {
  await assertFails(set(ref(stu(1), 'members/c1/s2'), member(1)));
  await assertFails(update(ref(stu(3), 'members/c1/s2'), { alias: 'Hacked' }));
  await assertFails(remove(ref(stu(3), 'members/c1/s2')));
});
test('a student reads only their own member record, never the class list', async () => {
  await assertSucceeds(get(ref(stu(2), 'members/c1/s2')));
  await assertFails(get(ref(stu(2), 'members/c1/s3')));
  await assertFails(get(ref(stu(2), 'members/c1')));
  await assertFails(get(ref(stu(2), 'members')));
});
test("a student can change their alias (2–24 characters) but not their join date", async () => {
  await assertSucceeds(update(ref(stu(2), 'members/c1/s2'), { alias: 'Cipher' }));
  await assertFails(update(ref(stu(2), 'members/c1/s2'), { alias: 'X' }));
  await assertFails(update(ref(stu(2), 'members/c1/s2'), { alias: 'X'.repeat(25) }));
  await assertFails(update(ref(stu(2), 'members/c1/s2'), { joinedAt: 5 }));
});
test("a student reads only their own class index", async () => {
  await assertSucceeds(get(ref(stu(2), 'studentClasses/s2')));
  await assertFails(get(ref(stu(2), 'studentClasses/s3')));
});
test('the class teacher and admins see the class list; other teachers do not', async () => {
  await assertSucceeds(get(ref(tA(), 'members/c1')));
  await assertSucceeds(get(ref(admin(), 'members/c1')));
  await assertFails(get(ref(tB(), 'members/c1')));
});
test('the class teacher can remove a student; another teacher cannot', async () => {
  await assertFails(remove(ref(tB(), 'members/c1/s2')));
  await assertSucceeds(remove(ref(tA(), 'studentClasses/s2/c1')));
  await assertSucceeds(remove(ref(tA(), 'members/c1/s2')));
});

// ---------------------------------------------------------------- schools and teachers
test('schools: any signed-in user reads; only owners and admins write', async () => {
  await assertSucceeds(get(ref(stu(2), 'schools')));
  await assertFails(get(ref(db(null), 'schools')));
  await assertFails(set(ref(tA(), 'schools/sC'), { name: 'School C' }));
  await assertSucceeds(push(ref(admin(), 'schools'), { name: 'School C', createdAt: 1, createdBy: 'admin1' }));
  await assertFails(set(ref(admin(), 'schools/sD'), { name: 'X' })); // name too short
});
test('a new teacher can request access (pending); an admin approves and sets their school', async () => {
  await assertSucceeds(set(ref(db('tNew', ms('new@school-a.edu.au')), 'teachers/tNew'), { name: 'New', email: 'new@school-a.edu.au', status: 'pending', schoolId: 'sA' }));
  await assertFails(update(ref(db('tNew', ms('new@school-a.edu.au')), 'teachers/tNew'), { status: 'active' }));
  await assertSucceeds(update(ref(admin(), 'teachers/tNew'), { status: 'active', schoolId: 'sA', decidedBy: 'admin1', decidedAt: 1 }));
});
test('an active teacher cannot change their own school', async () => {
  await assertFails(update(ref(tA(), 'teachers/tA'), { schoolId: 'sB' }));
});
