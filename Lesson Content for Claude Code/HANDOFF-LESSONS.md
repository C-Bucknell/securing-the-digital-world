# Lesson content: P01–P04, P06–P10, P12

Content files for every lesson that was still "Content coming". The format matches `lessons/P05.js`.

## Files
- `lessons/P01.js` … `P04.js`, `P06.js` … `P10.js`, `P12.js`: copy these into `lessons/`.
- `keys/new-lesson-keys.json` holds the answer keys. **Never commit it.**
  - Merge it into the gitignored `keys/lesson-keys.json`.
  - Upload each lesson to `lessonKeys/{lessonId}`, which is teacher-read only.
  - Do not deploy any rules changes without emulator tests, a backup and Buckers' go-ahead.

## Changes needed in the platform
1. **`js/lessons.js`:** set `ready: true` on P01–P04, P06–P10 and P12. P04 and P12 have no notes, so add `noNotes: true` to both.
2. **`spot` feedback text:** `R.spot` hard-codes the café wording ("the places someone could read it").
   - New screens supply `good` and `bad` strings: P06 `spot-https`, P10 `detective`.
   - Use `feedback(mark(...), s.good || 'You found them all!', s.bad || '…café text…')`.
   - P02's spot screens have no `good`/`bad`. Give them neutral defaults, or add strings to them.
3. **`sim: 'none'`:** used for text-answer tasks that need no simulator. P03 `ex7`, P06 `vault` and P09 `vig-try` all use it.
   - It works today because unknown sims render nothing. Consider adding an explicit `SIMS.none = () => {}`.
4. **Tables inside `sim` intros:** `R.sim` wraps `intro` in a `<p>`, and P03 `ex7` and P06 `vault` both have a table inside their intro.
   - The browser closes the `<p>` automatically and the page renders fine.
   - Switching to a `<div class="intro">` would be cleaner.
5. **P04 Encrypt & Ambush:** this game isn't in `GAMES`, so P04 links out to it from a slide.
   - The link is set by `EA_URL` at the top of `P04.js`. **Confirm that it is the live address.**
   - Later, add a `game: 'encrypt-ambush'` entry and swap it in.
6. **Not built as games yet:** XOR Vault, Password Lab, Code Breakers and Stranger Detective. They currently run as `sim`, `spot` and `sort` screens.
7. **P07 formative and P12 summative:** both are slides with teacher notes. The tests themselves run from the assessment builder or MS Forms.

## Checks done
- Every module imports.
- Every screen that marks answers has a key, and every key's length and index range matches its screen.
- Notes tags exist and every blank is a red word.
- Each screen rendered in Chromium for both the student and teacher roles, using `renderScreen`, with no errors.
- All cipher and XOR answers were checked by script.
