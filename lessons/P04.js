// Lesson 4 – Encrypt & Ambush (mirrors the "Lesson 4" section of the Ciphers deck, as taught).
// Encrypt & Ambush runs on its own site (Firebase Hosting) until it is integrated.
const EA_URL = 'https://encrypt-and-ambush.web.app/';

export default {
  id: 'P04',
  title: 'Encrypt & Ambush',
  notes: {},
  screens: [
    {
      id: 'brief', type: 'slide', title: 'Mission briefing',
      body: `<p>You are rival spy agencies fighting over control of a digital map. Your communications have been compromised – only <b>encrypted</b> messages are safe.</p>
        <p>Intercept enemy plans, protect your base and outsmart everyone.</p>
        <p class="muted">Today you'll use what you learned about the Caesar cipher in Lesson 3.</p>`,
      teacher: 'Put students in teams. Each team picks its encryption method now and must keep it all game – this sets up frequency analysis in Lesson 9.',
    },
    {
      id: 'wheel', type: 'sim', sim: 'caesar', shift: 5, title: 'Your cipher wheel', group: 'Teams', minutes: 5,
      intro: 'Choose your team\'s secret shift and practise encrypting a command quickly. Encrypting fast wins rounds!',
      teacher: 'The on-screen wheel locks once you move to the game, so teams should write down their shift now and practise encrypting by hand (writing out the alphabet and counting along).',
    },
    {
      id: 'rules', type: 'slide', title: 'How the game works',
      body: `<div class="cards3">
          <div><h3>Commands</h3><p>Each round your team sends <b>one</b> encrypted command: MOVE, AMBUSH a team, DEFEND your base, or STEAL a point (only if you intercept).</p></div>
          <div><h3>A round</h3><p>Write one encrypted command. One is revealed at a time and other teams have 30 seconds to crack it. Crack it and you can BLOCK, CHANGE or STEAL.</p></div>
          <div><h3>Winning</h3><p>Each square you control = 1 point. Your base = 2 points. +1 for each successful interception. Most points wins.</p></div></div>
        <p><b>Rule:</b> every round you must use the same encryption method.</p>`,
    },
    {
      id: 'play', type: 'slide', title: 'Play Encrypt & Ambush', group: 'Teams', minutes: 30,
      body: `<ol class="steps"><li>Open the game in a new tab: <a class="btn" href="${EA_URL}" target="_blank" rel="noopener">Open Encrypt & Ambush</a></li>
          <li>Join with the game code on the board and pick your team colour.</li>
          <li>Encrypt your command with your team's method, and keep your key secret.</li>
          <li>When a command is revealed, race to crack it!</li></ol>`,
      teacher: 'Run the game from the Encrypt & Ambush teacher console. If the site is down, use the paper rules (hidden slides 15–18 in the Ciphers deck). From this screen until you end the lesson, the on-screen cipher wheel is locked on students\' devices (in every lesson), so they must encrypt by hand.',
    },
    {
      id: 'debrief', type: 'tps', title: 'Debrief', group: 'Pairs', minutes: 6,
      prompt: 'Which teams got cracked, and why? What would make your cipher harder to break?',
      teacher: 'Draw out: using the same method every round leaves a pattern – that is exactly what frequency analysis exploits (Lesson 9).',
    },
    {
      id: 'homework', type: 'slide', title: 'Homework',
      body: `<p>Send a friend an encrypted message using <a href="https://cryptii.com/pipes/caesar-cipher" target="_blank" rel="noopener">cryptii.com</a>. Try a Caesar cipher, then experiment with other encryption types.</p>`,
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['What made a team\'s messages easy to crack?', 'Suggest one way to make a cipher harder to break.'],
    },
  ],
};
