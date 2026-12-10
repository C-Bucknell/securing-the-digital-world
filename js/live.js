// Starting and finishing a led lesson, and its attendance record.
// attendance/{class}/{session} = { lessonId, startedAt, endedAt?, by, marks: { uid: { s: 'present'|'late'|'absent', at, auto } } }
import { backend } from './backend.js';

export const LATE_AFTER_MS = 10 * 60000; // joined more than 10 minutes after the start = late

export async function startLeading(cid, lid, uid) {
  const startedAt = backend.now();
  const session = await backend.push(`attendance/${cid}`, { lessonId: lid, startedAt, by: uid });
  await backend.update('classes/' + cid, { live: { lessonId: lid, screen: 0, startedAt, by: uid, session } });
  return session;
}

// Stop leading: anyone never seen during the lesson is marked absent (the teacher can still change it later).
export async function stopLeading(cid, live, members) {
  if (live && live.session) {
    const marks = (await backend.get(`attendance/${cid}/${live.session}/marks`).catch(() => null)) || {};
    const upd = { endedAt: backend.now() };
    Object.keys(members || {}).forEach(u => { if (!marks[u]) upd['marks/' + u] = { s: 'absent', at: backend.now(), auto: true }; });
    await backend.update(`attendance/${cid}/${live.session}`, upd).catch(() => {});
  }
  await backend.update('classes/' + cid, { live: null });
}

export const ATT = { present: 'Present', late: 'Late', absent: 'Absent' };
export const ATT_SHORT = { present: 'P', late: 'L', absent: 'A' };
