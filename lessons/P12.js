// Lesson 12 – Summative assessment. The test itself runs from the assessment builder (or MS Forms).
// No notes and no marked activities on these screens, so this lesson has no answer keys.

export default {
  id: 'P12',
  title: 'Summative assessment',
  notes: {},
  screens: [
    {
      id: 'brief', type: 'slide', title: 'Summative assessment',
      body: `<p>Today you'll show what you've learned in <b>Securing the Digital World</b>.</p>
        <div class="cards3">
          <div><h3>Time</h3><p>40 minutes.</p></div>
          <div><h3>Covers</h3><p>Authentication and MFA, scams and social engineering, encryption and ciphers, networks and HTTPS, passwords and hardware, digital footprint and privacy.</p></div>
          <div><h3>Marks</h3><p>40 marks. Short answers: write in full sentences and use the terms from your notes.</p></div></div>`,
    },
    {
      id: 'rules', type: 'slide', title: 'Rules',
      body: `<ol class="steps"><li>Work on your own and in silence.</li>
          <li>Close every other tab and app. No notes, OneNote or AI tools.</li>
          <li>Read each question twice. Check how many marks it is worth – that tells you how much to write.</li>
          <li>When you finish, check your answers, submit, then move to the early-finisher challenge.</li></ol>`,
    },
    {
      id: 'test', type: 'slide', title: 'Start the test', minutes: 40,
      body: `<p>Your teacher will open the test. Use the link or code on the board.</p>
        <p class="muted">Students absent today sit the test when they return – your teacher will arrange a time.</p>`,
      teacher: 'Share the MS Forms link. The test is 40 minutes; students with extra working time in their learner profile get 5–10 extra minutes. Keep this lesson set to Teacher-led only so absent students can\'t open it until you release a catch-up sitting.',
    },
    {
      id: 'unbreakable', type: 'tps', title: 'Early finishers: the unbreakable cipher', group: 'On your own',
      prompt: 'Design a cipher you think is unbreakable. Explain how it works, how you would share the key safely, and how someone might still try to break it.',
    },
  ],
};
