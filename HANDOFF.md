# Handoff to Claude Code – Securing the Digital World platform

**Owner:** Chris Bucknell ("Buckers"), Coordinator of Digital Technologies, Casey Grammar School
**Date:** 10 December 2026
**Deadline:** the whole platform must be in place by **26 January 2027**
**Folder:** `OneDrive – Casey Grammar › 2027 Classes › Yr 8 › Cyber › Unit Files › Securing the Digital World - Platform`

---

## 1. What this is
Securing the Digital World is a 12-lesson Year 8 Digital Technologies unit on cyber security (Victorian Curriculum V2.0, Levels 7–8). This project turns the unit into a self-contained online platform. It replaces the lesson PowerPoints with interactive, teacher-led lessons and has the unit's games built in. Students still write their notes in OneNote, using a framework the teacher provides; the platform does not replace that.

It must support many classes and many schools at the same time. Each school is sandboxed and exports its own data.

## 2. Non-negotiable rules
1. **No Claude attribution.** Don't add "Generated with Claude Code", Co-Authored-By lines, or any Claude mention to commits, PR descriptions or files. Ask Chris first if in doubt.
2. **The Firebase project is shared with the live Encrypt & Ambush game.** Every Encrypt & Ambush database path must keep working exactly as now. Never deploy `database.rules.json` without:
   - (a) emulator tests passing
   - (b) a saved copy of the current live rules
   - (c) Chris's explicit go-ahead
3. **Answers stay in the database,** readable only by teacher accounts. Never put answer keys in page code.
4. **Student data is kept to a minimum:** Microsoft email (the username) or class-code login, the class code they joined with, their alias, and their class, semester and unit. Nothing else identifies them.
5. **Australian English** in all student-facing text. Network terms are **LAN, WAN, WPAN**, never MAN or PAN.
6. **No build step:** plain HTML and JavaScript ES modules, Firebase modular SDK from gstatic. Chris maintains it himself.
7. **PDFs** generated for print are A4.
8. **Every lesson needs a projector fallback** that works with no database (planned for Phase 2).

## 3. Decisions already made
| Area | Decision |
| --- | --- |
| Unit length | 12 lessons (6 weeks of two 50-minute periods). Lesson 11 is a recap with Phish or Legit, not a revision lesson: students revise on their own. P1–P4 have already been taught this round; their platform versions must mirror what was taught |
| Sign-in | Students: Microsoft account (main) **or** class-code login (class code + username + password). Teachers: Microsoft only |
| Joining | The teacher creates a class and gets a 6-character joining code; students join with it and choose an alias (as Encrypt & Ambush does) |
| Teachers | Request access, then an owner or admin approves them and assigns their school. Same `teachers` and `roles` model as Encrypt & Ambush |
| Delivery | **Every** lesson works both ways. The teacher can lead any open lesson at any time (students' screens follow the teacher), or not lead it at all. Any open lesson can also be done self-paced, for students who missed it, when the teacher is away, or by the teacher's choice. A lesson is Locked or Open for a class; "completed" is per student |
| Progress | Tracked per lesson for formative use; excused absences and late starters don't count against students |
| Gamification | Badges for understanding and the mission map; leaderboards only inside each game, for that class. **No course-wide points** |
| Assessment | Built into the platform and working like MS Forms. Any test can be exported to MS Forms (Word file for Quick Import) |
| Marking | The teacher marks in the platform. Multiple-choice-style items are auto-marked in the teacher's dashboard. No Cloud Functions or paid plan |
| AI marking | CSV export of responses → the teacher uses an approved AI tool → CSV import of status, mark and feedback, which arrive as drafts until released (scheme in §8) |
| Firebase | One project for everything: **encrypt-and-ambush**. Encrypt & Ambush moves into the platform |
| Hosting | New GitHub repo `securing-the-digital-world` on GitHub Pages, under Chris's account |
| Pilot lesson | **P5 Networks and packets**, for review by **23 Dec 2026** |
| Unit name | **Securing the Digital World** ("CyberQuest" is rejected and must not appear anywhere) |
| Year 9 teaser | Removed: don't add one |

## 4. Current state (Phase 1 – foundations, done and tested in demo mode)
**Files:**
- `index.html` + `js/student.js`: student sign-in (Microsoft or class-code login), join a class, alias, mission map.
- `teacher.html` + `js/teacher.js`:
  - teacher sign-in and access request
  - My classes, create a class (joining code)
  - class view: open/close joining; set each of the 12 lessons to **Locked / Teacher-led only / Self-paced**; a **Lead** button on any open lesson (writes `classes/{cid}/live`) and **Stop leading**; student list; remove a student; class-list CSV
  - student mission map: an open lesson shows "Open – self-paced", or "Live now – join your teacher" while it's being led
  - Administration tab (owners and admins): add schools; approve, reject or switch off teachers; assign schools
- `js/backend.js`: Firebase backend plus a **demo backend** (add `?demo` to the URL; localStorage + BroadcastChannel, shared between tabs of one browser).
  - Demo sign-in: type any email. `owner@demo` maps to the primary owner.
- `js/config.js`: Encrypt & Ambush Firebase config, `PRIMARY_OWNER`, `REQUEST_EMAIL_TO`, `DEMO`, the class-code login domain.
- `js/lessons.js`: the 12 lessons. `js/ui.js`: shared helpers.
- `css/style.css`: theme (navy #0B1F33, teal #00A3A3, amber #F5A623, red #E5484D).
- `database.rules.json`: the **Encrypt & Ambush rules unchanged**, plus the new paths below.
- `README.md` (Chris-facing setup notes), `CLAUDE.md` (short repo rules).

**Tested:** Playwright in demo mode with no console errors. The test covered:
- the owner adds a school and creates a class
- a second teacher requests access and is approved
- a Microsoft student joins and chooses an alias
- a class-code student creates a login, joins, logs out, fails a wrong password and logs back in
- the teacher sees both students, downloads the CSV and removes a student

**Not tested:** the security rules. The cloud session couldn't download the Firebase emulator.

### Data model (Realtime Database)
| Path | Contents | Read | Write |
| --- | --- | --- | --- |
| `schools/{sid}` | `name`, `createdAt`, `createdBy` | any signed-in user | owner/admin |
| `teachers/{uid}` | Encrypt & Ambush model + `schoolId` | own; owner/admin | own while pending; owner/admin |
| `classes/{cid}` | `name, year, semester, unit, unitName, schoolId, teacherUid, teacherName, joinCode, open, createdAt, lessons{P01..P12: locked\|open}, live{lessonId, screen, startedAt, by}` | class teacher, admin, class members | create: active teacher for own schoolId (admin any school); update: class teacher or admin |
| `joinCodes/{CODE}` | `classId, schoolId` (pattern `[A-HJ-NP-Z2-9]{6}`) | public (single code only) | class teacher; admin |
| `members/{cid}/{uid}` | `email, alias (2–24), joinCode, method (microsoft\|code), joinedAt` | class teacher, admin; student reads own | student creates own if the class is open and the code matches (email must equal `auth.token.email`), can then edit alias; teacher, admin |
| `studentClasses/{uid}/{cid}` | `true` (index) | own | self once a member; teacher; admin |
| `teacherClasses/{uid}/{cid}` | `true` (index) | own; admin | self for own classes; admin |

**Class-code logins** are Firebase email/password accounts with the email `{username}@{classcode}.students.sdw.invalid`. Students only ever type the class code, a username and a password.

**Owner:** primary owner UID `RZNJbGMHzNYT6bGfl8LxgJbXnby2` (hard-coded in the Encrypt & Ambush rules and in `config.js`).

## 5. Your first tasks (Phase 1 handover)
1. **Repo:** create `securing-the-digital-world` on Chris's GitHub (check the account name with Chris; the Encrypt & Ambush repo is `C-Bucknell/encrypt-and-ambush`). Commit this folder, push, and enable GitHub Pages (main, root). No attribution.
2. **Rules tests:**
   - Set up `firebase.json` and the emulators (`database`, `auth`).
   - Write tests with `@firebase/rules-unit-testing` covering at least:
     - **Classes:**
       - a pending teacher can't create a class
       - an active teacher can create a class only for their own `schoolId`
       - an admin can create a class for any school
       - a teacher can't read another teacher's class
       - an admin can read all classes
     - **Joining and members:**
       - a student can join an open class with the correct `joinCode` and an email that matches their token
       - a student can't join a closed class, or join with the wrong code
       - a student can't write another student's member record
       - a student reads only their own `members/{cid}/{uid}`, never the whole class
       - an anonymous user can't join
       - `joinCodes/{code}` is readable without auth, but `joinCodes` can't be listed
     - **Encrypt & Ambush regression:** port representative cases from its current behaviour for `config`, `roles`, `teachers`, `teacherGames` and `games/*` (team join while anonymous, submissions, crack attempts), and confirm every result is unchanged.
   - Fix any rule problems you find, keeping the Encrypt & Ambush rules byte-identical where possible.
3. **Report the results to Chris.** Only after his go-ahead: save the current live rules to `backups/rules-YYYY-MM-DD.json`, then run `firebase deploy --only database`.
4. **Chris's console steps:** walk him through these, because only he can do them:
   - Authentication → Sign-in method → enable **Email/Password**.
   - Authentication → Settings → **Authorized domains**: add the GitHub Pages domain.
   - Confirm that the Microsoft (Entra) app registration lets his students sign in. Other schools need a multi-tenant registration and their IT's consent; class-code logins cover them until then.

## 6. Roadmap after Phase 1
| Phase | Dates | Contents | Gate |
| --- | --- | --- | --- |
| 2 | to 23 Dec 2026 | Lesson player and the P5 pilot | Chris reviews P5 |
| 3 | 21 Dec – 9 Jan | Assessment builder, progress and attendance tracking, exports, Encrypt & Ambush integrated | Chris reviews |
| 4 | 4 – 18 Jan | Convert the other 11 lessons; build the remaining games | All lessons reviewed |
| 5 | 19 – 25 Jan | Test on a school PC, two test schools, projector fallback, privacy check | Works on the school network |
| – | 26 Jan 2027 | Platform ready | – |

### Phase 2 – lesson player (pilot P5)
- **Lesson files:** one data file per lesson (screens, red note words tagged N1, N2… to match the OneNote framework, questions). Answers are stored separately, under teacher-only database paths.
- **Teacher-led mode** (available on every open lesson; the teacher may lead all of it, only the theory, or none of it):
  - the teacher's current screen is written to `classes/{cid}/live` (`lessonId`, `screen`), which Phase 1 already sets when the teacher presses Lead
  - students' screens follow it and unlock at "your turn" screens
  - the live dashboard shows who is connected, which screen each student is on, and quick-check results
- **Self-paced mode:** the same lesson, driven by the student. It's always available on an open lesson, for catch-up, teacher absence, or when the teacher doesn't lead it.
- **Relief code (done):** a one-day code for a relief teacher with a set time window, made on the class page (with an optional note). Roster and note are in `reliefData/{code}` (readable only in the window); uses (time, browser and OS) are logged in `reliefUses/{code}`. Relief lessons are **self-paced**: the relief teacher doesn't teach or project. `relief.html` (anonymous sign-in) shows what to tell the class, a lesson picker (self-paced lessons only) and a grid of students (alias and school login, carried in the code) × screens: done / working now / not yet, from `progress/{cid}` and `presence/{cid}`. Paths `reliefCodes/{code}`, `reliefSessions/{uid}`. Relief reads only that class's progress and presence, on that day. No answers, notes, keys or attendance.
- **Activity types:**
  - reveal cards
  - quick check (results live on the board)
  - sort it
  - put it in order
  - spot it (click the red flags)
  - choose a path (a decision with consequences, **no role-play**)
  - simulators (cipher wheel, ROT13, XOR, crack clock, packet journey)
  - Think/Pair/Share (one answer per pair)
  - notes check (3–5 blanks matching OneNote)
  - exit ticket
- **Projector mode:** each lesson can be shown with no database, plus a PowerPoint export.
- **Build script:** one lesson file → interactive lesson, OneNote framework (Word, red blanks), teacher answer key, relief PowerPoint.

### Phase 3 – tracking and assessment
- **Per-lesson status:** Done in class / Caught up / In progress / Excused absence / Absent and not caught up / Not yet.
- **Attendance:** auto-recorded when a student is connected during a teacher-led lesson; the teacher confirms it (Present / Late / Absent / Excused). It is not the official roll, which stays in SEQTA.
- **Participation:** activities attempted in lessons attended or caught up on.
- **Teacher dashboard views:** class overview grid (students × P1–P12 + formative + summative), live lesson, attendance, student profile, achievement (by learning intention and curriculum code), marking queue, exports.
- **Assessment builder:**
  - question types: MCQ, multi-select, true/false, short, long, number, matching, ordering, click-on-image
  - sections, question bank with random selection, shuffle, timer, open/close times, autosave
  - extra time per student, catch-up sittings
  - rubric marking, release of results
  - per-question analysis, CSV/Excel export, MS Forms export

### Encrypt & Ambush integration
- Host on the same GitHub Pages domain, so students share one sign-in session.
- Give the game its own branch of the database and merge its rules (they're already in this file).
- Launch it from the P4 lesson with the class joining code passed through.
- Its team-join rules currently require **anonymous** sign-in. Change them to accept signed-in platform students.
- Later, move its code into this repo and redirect the old address.

### Existing games to bring in
Each is in Unit Files and runs as ES modules with the same backend pattern (`DEMO` localStorage + Firebase):
- **Packet Puzzle Live** (`Lesson 05 - Packet Puzzle Live - Game`, used in P5): **rename its paths from `games/groups/traffic` to `ppGames/ppGroups/ppTraffic`**, because `games` clashes with Encrypt & Ambush.
- **Phish or Legit** (`Lesson 07 - Phish or Legit - Game`, now in `games/phish-or-legit`, used in P11): 100-message bank, red-flag scoring, teacher dashboard, CSVs. Paths `polGames/polPlayers`. Add an **Unsolicited** red flag.
- **Tests and marking guides** (`assessments.html`, button on the teacher dashboard): the Lesson 7 formative and Lesson 12 summative, with answers, marking guides, sample answers and a Microsoft Forms copy link ("Duplicate it") so another teacher can run the test under their own account. Active teachers and admins only. The content is in `lessonKeys/assessments/{P07,P12}`, deliberately outside `lessonKeys/P01–P12`, because releasing a lesson's answers copies that whole lesson entry to students. Edit `keys/assessment-P07.md`, `keys/assessment-P12.md` or `keys/forms-duplicate-links.txt` (gitignored), run `node keys/make-assessments.mjs`, then `npx firebase database:set /lessonKeys/assessments keys/assessments-upload.json --project encrypt-and-ambush`. The forms themselves are in Chris's Casey Grammar Forms account.
- **Race games** (`games/race`, paths `raceGames/racePlayers`): one engine for **XOR Vault** (P6, six vaults all open at once, rank bonus) and **Code Breakers** (P9, teacher releases four intercepts, speed bonus; Caesar then substitution). Join with code and alias, teacher dashboard with progress, leaderboard and Project leaderboard, `?solo&kind=` for self-paced and relief. Answers are checked against SHA-256 fingerprints in `games/race/js/packs.js`; the plain answers are only in lessonKeys (`P06/xor-vault`, `P09/code-breakers`), which the dashboard's Show answers reads. `packs.js` is generated by `keys/make-race-packs.mjs` (gitignored, because it holds the answers): rerun it if puzzles change, then upload the keys. Scores are worked out from solve times, never stored.
- **In-lesson games** (`js/minigames.js`, screen type `play`): Password Lab crack clock and crack order (P8), Stranger Detective (P10). Nothing a student types is saved, only goals reached, tries and round results.
- **Still to build:**
  - Password Lab (P8): Crack Clock, Crack Order, and an MFA bank-transfer ending
  - Code Breakers (P9): frequency analysis
  - XOR Vault online (P6)
  - Stranger Detective (P10)

## 7. The 12 lessons
| P | Lesson | Curriculum | Main activity / game |
| --- | --- | --- | --- |
| 1 | Authentication and MFA (taught) | S03 | Know/Have/Are sort, design a future authentication system |
| 2 | Spot the Scam (taught; platform mirrors the Grok lesson in our own words) | S03 | Inbox hunt, SMS sort, annotate an email |
| 3 | Encryption and classical ciphers (taught) | S02 | Caesar and substitution exercises |
| 4 | Encrypt & Ambush (taught) | S02 | Encrypt & Ambush |
| 5 | Networks and packets | S02, S01 | Packet Puzzle Live (ROT13 = Caesar shift 13, no new teaching) |
| 6 | Securing data in transit: HTTPS and XOR | S02, D01 | XOR Vault |
| 7 | Formative + when scams get smart | S03, D06 | Formative (30 min), then AI scams, impersonation, reading an address |
| 8 | Cracking passwords and hardware | S03, S01 | Password Lab (incl. MFA bank transfer), Build the Rig |
| 9 | Breaking ciphers | S02, D02, D03 | Code Breakers, Vigenère challenge |
| 10 | Digital footprint and privacy | D06, C05 | Sharing Cards, Stranger Detective |
| 11 | Recap and Phish or Legit | all | Phish or Legit (recap, not revision) |
| 12 | Summative assessment (40 marks) | all | Unbreakable Cipher for early finishers |

Tracing algorithms (C02), programming, decomposition and project management belong to the separate micro:bit and HTML/CSS units, so they're **not** covered here.

**Summative blueprint (40 marks):**

| Section | Marks |
| --- | --- |
| A Authentication | 5 |
| B Phishing and threats | 7 |
| C Encryption | 8 |
| D Networks | 5 |
| E Passwords | 3 |
| F Footprint | 4 |
| G Extended response | 5 |
| H Hardware | 3 |

19 marks are auto-marked and 21 are written. VCAA-style whole marks only.

**Teaching rules:** every lesson has theory that students take notes on, with key words in red matching the OneNote blanks. Activities are Think/Pair/Share, pairs or groups of three. No stand-up/sit-down activities and no role-play. Use VCAA Digital Technologies glossary wording, e.g. packets = header + **payload**; phishing = **untargeted**; XOR = symmetric encryption.

## 8. AI marking round trip (CSV)
**Export:** one row per student per question.

Columns:
- `export_id, assessment_id, assessment_title, class_code`
- `student_email, student_key, alias`
- `question_id, question_number, question_type, question_text`
- `max_mark, marking_guide, student_response`
- `auto_status, auto_mark, submitted_at`
- `status, mark, feedback`, left blank for filling in

Format: UTF-8 with BOM, file name `<assessment_id>_<class_code>_responses_<YYYY-MM-DD>.csv`.

**Import:** the platform reads `export_id, assessment_id, student_email` (required, used for matching), `student_key` (optional cross-check), `question_id, status, mark, feedback`.

Validation:
- `status` is correct, partial or incorrect
- `mark` is a whole number from 0 to `max_mark`, where correct = max and incorrect = 0
- `feedback` is up to 500 characters

Behaviour:
- Shows a preview and lists errors before anything is applied.
- Doesn't overwrite the teacher's own marks unless "Replace my marks" is ticked.
- Imports arrive as drafts; the teacher reviews them, then releases results.
- Logged and undoable until released.

The export screen includes a copy-ready marking prompt for the AI tool. The doc tells teachers to use only a school-approved AI tool, because the file contains emails.

## 9. Known issues and open items
- **Database region:** the database is in asia-southeast1 (Singapore). Keeping data in Australia needs a second database instance in australia-southeast1, on the pay-as-you-go plan. Chris and the school need to decide.
- **Rules untested:** see §5.
- **Lesson content still to make:**
  - split the Lesson 5 deck, notes and answers into Lessons 5 and 6
  - trim Lesson 6 into Lesson 7 and add the "Hi Mum" slides
  - new P8 and P10 content
  - summative question bank, formative fixes and six revision slides

  The cloud Cowork session is producing these; coordinate with Chris.

## 10. Mockups
The `mockups/` folder holds screenshots of what's built and design mockups of what's next, with an index in `mockups/README.md`. The HTML sources of the designs are in `mockups/src/`. Follow them for layout and behaviour:
- **Teacher leading a lesson:** `04-teacher-leading.png`
- **Student following live:** `05-student-following.png`
- **"Your turn" activity:** `06-student-activity-sort.png`
- **Self-paced lesson:** `07-student-selfpaced.png`
- **Teacher class-overview dashboard:** `08-teacher-class-overview.png`
- **AI-marking CSV import preview:** `09-csv-import-preview.png`
- **Built games:** `10*`, `11`, `12`
- **Architecture and timeline:** `13`, `14`

## 11. Reference documents
- **Unit plan (Claude Doc):** "Year 8 Digital Technologies – Cyber Security Unit Plan": lesson-by-lesson plans, curriculum map by strand, assessment blueprints.
- **Platform plan (Claude Doc):** "Securing the Digital World – Platform Development Plan": vision, dashboard, CSV scheme, architecture, risks, decisions, VCAA Resource Hub findings.
- **Encrypt & Ambush repo:** `C-Bucknell/encrypt-and-ambush` (single `index.html`, compat SDK 10.13, `database.rules.json`).
- **Unit Files folder:** lesson decks, notes, answers and the two built games.
