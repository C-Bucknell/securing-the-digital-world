# Securing the Digital World – notes for Claude Code

Year 8 Digital Technologies cyber security platform for Chris Bucknell (Casey Grammar). Plain HTML and JavaScript ES modules, no build step. Firebase Realtime Database and Auth, in the existing **encrypt-and-ambush** Firebase project. Hosted on GitHub Pages.

## Rules for this repo
- **No Claude attribution:** don't add "Generated with Claude Code", Co-Authored-By lines or any other Claude attribution to commits, PRs or files.
- **Rules are shared:** `database.rules.json` is shared with the live Encrypt & Ambush game. Never deploy rules without testing them in the emulator first, and get Chris's go-ahead before every deploy.
- **Spelling:** Australian English in all student-facing text.
- **Network terms:** use LAN, WAN and WPAN (never MAN or PAN).

## Phase 1 handover tasks
1. **Create the repo:** create the GitHub repo `securing-the-digital-world` under Chris's account (private until launch, or public for Pages) and push this folder.
2. **Turn on GitHub Pages:** branch main, root folder.
3. **Test the rules in the emulator:**
   - Run `firebase emulators:start --only database,auth` with `database.rules.json`.
   - Write rules tests (e.g. with @firebase/rules-unit-testing) covering these cases:
     - A student can join an open class with the right code, and can't join a closed class.
     - A student can read only their own members record, never classmates'.
     - A teacher can read only their own classes; an admin can read all of them.
     - A pending teacher can't create classes.
     - An active teacher can create classes only for their own schoolId.
     - Every existing Encrypt & Ambush path behaves exactly as before. Compare against the rules in the encrypt-and-ambush repo.
4. **Show Chris the test results** before running `firebase deploy --only database`.

## Steps only Chris can do (Firebase and Azure consoles)
- **Enable Email/Password sign-in:** Authentication → Sign-in method → Email/Password. Class-code logins use it.
- **Authorise the Pages domain:** Authentication → Settings → Authorized domains → add the GitHub Pages domain.
- **Check the Microsoft app registration:** confirm that students in his school can sign in with Microsoft.

## What's next (Phase 2, due for review 23 Dec 2026)
The lesson player:
- teacher-led mode, where students' screens follow the teacher
- self-paced catch-up
- 10 activity types
- notes tags that match the OneNote framework
- the live lesson dashboard

**Pilot lesson:** P5 Networks and packets, using Packet Puzzle Live. Rename Packet Puzzle's database paths to `ppGames`, `ppGroups` and `ppTraffic`, because Encrypt & Ambush already uses `games`.

The full plan is in the "Securing the Digital World – Platform Development Plan" Claude Doc.
