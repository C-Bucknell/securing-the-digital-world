# Securing the Digital World – platform (Phase 1: foundations)

The online platform for the Year 8 Digital Technologies cyber security unit. Phase 1 covers accounts, schools, classes and joining. The lesson player, assessments and games are added in later phases.

## Try it safely (demo mode)
Open `index.html?demo` (students) and `teacher.html?demo` (teachers) from a local web server or GitHub Pages.

- Demo mode keeps all data in that one browser, and its tabs stay in sync.
- On the teacher page, sign in as `owner@demo` to be the platform owner.
- Any other email is a new teacher, who has to request access.
- On the student page, any email works for "Sign in with Microsoft". Class-code logins work too.

## What Phase 1 does
**Teachers**
- Sign in with Microsoft.
- New teachers request access, choosing their school. An owner or admin approves them and assigns the school.
- Create classes (name, year, semester). Each class gets a 6-character joining code.
- Open or close joining. Set each of the 12 lessons to Locked or Open. Lead any open lesson (students' screens follow) or leave it self-paced.
- See the class list, remove students, and download the class list as a CSV.

**Students**
- Sign in with Microsoft, or with a class-code login (class code + username + password they choose).
- Join a class with the joining code and choose an alias.
- See the mission map for the 12 lessons.

**Administration (owners and admins)**
- Add schools.
- Approve, reject or switch off teachers, and set each teacher's school.
- Owners and admins are the same accounts as Encrypt & Ambush, managed on its admin page.

## What is stored
Students are linked to the class (and semester) that completed the unit.

| Path | Contents | Who can read |
| --- | --- | --- |
| `schools/{id}` | School name | Any signed-in user |
| `teachers/{uid}` | Name, email, school, status | Shared with Encrypt & Ambush |
| `classes/{id}` | Name, year, semester, school, teacher, joining code, lesson settings | The class's teacher, admins, and the class's students |
| `joinCodes/{code}` | Which class a code belongs to | Anyone who knows the code |
| `members/{classId}/{uid}` | Email (Microsoft) or class-code login, alias, class code, method, date joined | The class's teacher and admins; each student sees only their own |
| `studentClasses/{uid}`, `teacherClasses/{uid}` | Indexes of each person's classes | The person themselves |

Class-code logins are Firebase email/password accounts with a made-up address, for example `sam.p@abc123.students.sdw.invalid`. The student only ever types the class code, a username and a password.

## Before going live (Firebase console, Encrypt & Ambush project)
1. **Authentication → Sign-in method:** enable **Email/Password** (for class-code logins). Microsoft is already enabled.
2. **Authentication → Settings → Authorized domains:** make sure the GitHub Pages domain is listed.
3. **Microsoft sign-in for students:** the Azure app registration must allow the accounts that will sign in. Students in the same school tenant as you are fine. Students at other schools need a registration set to accept other organisations, and their school's IT may need to approve it. Until then they can use class-code logins.
4. **Realtime Database → Rules:** publish `database.rules.json`. It contains the current Encrypt & Ambush rules unchanged, plus the platform's new paths.
   - Test it in the Rules Playground first: sign in as a student and try to read another class's members (it should be refused).
   - Keep a copy of the current rules before publishing.
5. **Region:** the existing database is in Singapore (asia-southeast1). Keeping student data in Australia needs a second database instance in australia-southeast1, which requires the pay-as-you-go plan.

## Testing the database rules
The rules are tested in the Firebase emulator, never against the live database. You need Node.js and Java 21.

1. `npm install` (once)
2. `npm test`

This runs two suites in `tests/`:
- `platform-rules.test.mjs`: classes, joining codes, members, schools and teachers.
- `ea-regression.test.mjs`: the Encrypt & Ambush rules suite, copied unchanged, to prove its paths behave exactly as before.

If the emulator fails on Windows with "Unable to establish loopback connection", set this first (PowerShell):
`$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$env:USERPROFILE\.jtmp"` (and create that folder).

## Files
- `index.html`, `js/student.js`: the student pages.
- `teacher.html`, `js/teacher.js`: the teacher dashboard and administration.
- `js/backend.js`: Firebase and demo-mode data and sign-in.
- `js/config.js`: Firebase config (Encrypt & Ambush project), owner and settings.
- `js/lessons.js`: the 12 lessons.
- `js/ui.js`: shared helpers.
- `database.rules.json`: the merged security rules.

## Notes for later phases
- **Packet Puzzle Live clash:** Packet Puzzle Live currently uses the path `games`, which Encrypt & Ambush also uses. When it moves into this project, its paths are renamed (`ppGames`, `ppGroups`, `ppTraffic`).
- **Encrypt & Ambush student access:** its team rules only accept anonymous sign-ins. They need a small change so that signed-in platform students can join games.
