# Mockups and screenshots

**Built** = a screenshot of working code, taken in demo mode. **Design** = a static mockup of a screen that is not built yet; its HTML source is in `src/` and uses the platform's own `css/style.css`. Treat the designs as the intended layout and behaviour, not pixel-perfect specifications.

| File | Status | Screen |
| --- | --- | --- |
| 01-student-sign-in.png | Built (Phase 1) | Student sign-in: Microsoft, or a class-code login (log in / create a login) |
| 02-student-mission-map.png | Built (Phase 1) | Mission map. An open lesson shows **"Open – self-paced"**; while the teacher leads it, it shows **"Live now – join your teacher"** |
| 03-teacher-class-view.png | Built (Phase 1) | Class view: joining code, each lesson Locked/Open with a **Lead** button, "Leading now … Stop leading", student list, CSV |
| 04-teacher-leading.png | Design (Phase 2) | Teacher leading a lesson. Slide with red note words and a OneNote tag; previous/next; "Your turn: unlock activity"; projector mode; stop leading. Side panel: who is connected, live quick-check results, what's coming up |
| 05-student-following.png | Design (Phase 2) | Student following the teacher live: the same screen, an amber "Live – following …" bar, and a OneNote reminder |
| 06-student-activity-sort.png | Design (Phase 2) | "Your turn" activity (Sort it: LAN / WAN / WPAN), in pairs, with a timer and lock-in |
| 07-student-selfpaced.png | Design (Phase 2) | The same lesson done self-paced (missed the class or teacher away): screen list with progress, previous/next driven by the student |
| 08-teacher-class-overview.png | Design (Phase 3) | Teacher dashboard class overview: students × P1–P12 grid coloured by status, plus formative, summative, exit tickets, participation and flags |
| 09-csv-import-preview.png | Design (Phase 3) | AI-marking CSV import preview: rows to add, kept, blank and errors; "Replace my marks"; import as drafts |
| 10a–10d-phish-or-legit-*.png | Built (game) | Phish or Legit: student play, results and review, teacher dashboard, red-flag analysis |
| 11-packet-puzzle-student.png, 12-packet-puzzle-teacher.png | Built (game) | Packet Puzzle Live: student Round 1 and the teacher dashboard |
| 13-architecture.png | Diagram | Platform architecture (from the plan; read "CyberQuest" as "Securing the Digital World") |
| 14-build-timeline.png | Diagram | Build timeline to 26 January 2027 |

## Delivery model (applies to every lesson)
- A lesson is **Locked** or **Open** for a class.
- **Any open lesson** can be **led by the teacher at any time**: the teacher's current screen drives students' screens. The teacher can lead the theory and then release students to activities, or not lead the lesson at all.
- **Any open lesson** can also be done **self-paced**: by students who missed the class, when the teacher is away, or when the teacher chooses not to lead it.
- "Completed" belongs to each student (their progress), not to the class.
