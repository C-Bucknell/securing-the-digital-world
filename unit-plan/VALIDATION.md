# Unit plan – completeness check

Checked against *Requirements for a 100% Complete Curriculum Document* on 11 December 2026.

**Status: Content complete** (not yet Validated or Approved).

## Open items (must be resolved before "Validated")
1. **Summative weighting** – recorded as TBC (Stage 2).
2. **Section G (extended response, 5 marks)** – the item isn't written yet, so the outcomes it assesses can't be confirmed. Finalise it with the test paper.
3. **Week 3 dates** – assumes the first lesson back is Thursday 28 January 2027 and that Week 3 runs to Friday 5 February. Confirm against the 2027 school calendar.
4. **Review** – a knowledgeable teacher or leader needs to review the plan (§5 Review), then mark it Approved / Ready to teach.

## Intentionally blank or not applicable
- **WWW/EBI** – Weeks 3–6 are blank until taught (allowed before teaching). Weeks 1–2 were taught in November–December 2026, and their reflections are for the teacher to add.
- **Author, version and review date in the document** – the Casey template has no fields for them, so they're recorded on the platform page (version 1.0) instead.
- **GRASPS** – the summative is a closed-book test set by the unit design, not a performance task. Its conditions, sections, outcomes and standards are fully described instead.
- **Student-specific adjustments** – deliberately left out of this general plan. They'll be added per class in a separate, teacher-only version.

## Checks that pass
- **§1 Identity:** year level, topic, term, length and lessons per week (2) are stated. The curriculum is Victorian Curriculum F–10 V2.0 Digital Technologies Levels 7–8, and no obsolete branding (e.g. "CyberQuest") remains.
- **§2 Stage 1:**
  - Six content descriptions, checked against the VCAA Technologies document in the unit folder: VC2TDI8S01, S02, S03, D01, D06 and C05.
  - Codes that aren't covered are named, with where they're taught instead.
  - Understandings, essential questions, knowledge and skills are all present. "I can" success criteria are given for every week.
- **Gate 1:** every goal maps to at least one lesson and one evidence source (see Other Evidence, "Evidence for every goal").
- **§3 Stage 2:**
  - Diagnostic, embedded and formative evidence are described: Lesson 7 check, feedback in Lesson 8, then acting on it.
  - Summative name, conditions, due date, sections, outcomes, standards, access alternatives, integrity, feedback and moderation are all described.
- **Gate 2:** no summative section depends on content the lessons don't teach. Sections A–F and H map to Lessons 1–10, and G is open item 2.
- **§4 Stage 3:**
  - Six weeks with dates and two lessons each, 12 in total. No duplicated weeks, and the Lesson 3–5 slots are removed with their labels.
  - Each lesson has its focus, activities, resources and check for learning.
  - Each week has UDL engagement, representation, and action and expression options, plus scaffolds, extension and accessibility.
- **Gate 3:** all 12 lessons are accounted for, with no placeholders.
- **§6 Template:**
  - The official tokenised template from the CaseyCurriculum site was used, and all 24 tokens were detected and replaced, with no `[[TOKEN]]` left.
  - Header, footer, logo, styles and tables are unchanged. The only change outside the tokens: the template's three empty paragraphs after the last table became one 1 pt paragraph, to avoid a blank final page.
  - The template's own empty bullet between "Conditions" and "Due" is left as it is.
  - Opened in Word and checked visually: 10 pages, no overflow.

## How to rebuild the Word file
The plan's content is in `unit-plan.json`, which both the Word document and the platform page (`unit-plan.html`) use. After editing it:
```
python -c "import zipfile; zipfile.ZipFile('unit-plan/Casey-Model-Template-TOKENISED.docx').extractall('tmp-un')"
python <docx skill>/scripts/merge_runs.py tmp-un/
python unit-plan/fill_template.py tmp-un unit-plan/unit-plan.json
cd tmp-un && zip -XrD "../unit-plan/Securing the Digital World - Year 8 UBD 2026-27.docx" . && cd .. && rm -rf tmp-un
```
