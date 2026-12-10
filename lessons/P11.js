// Lesson 11 – Recap and Phish or Legit.
// A recap, not a revision lesson: a quick look back at the big ideas, then the Phish or Legit game.
// Students plan and do their own revision for the summative assessment (lesson 12).
// No marked activities, so this lesson has no answer keys.

export default {
  id: 'P11',
  title: 'Recap and Phish or Legit',
  notes: {},
  screens: [
    {
      id: 'brief', type: 'slide', title: 'Recap, not revision',
      body: `<p>Today is a quick look back at the big ideas of the unit, then a game.</p>
        <ul>
          <li>Recap the big idea from each lesson.</li>
          <li>Play <b>Phish or Legit</b>: spot the scams and name the red flags.</li>
          <li>Plan your own revision for the summative assessment.</li></ul>
        <p class="muted">Revising is your job. Your notes, the self-paced lessons and your exit tickets are all still here to use.</p>`,
      teacher: 'Keep the recap brisk (about 10 minutes). The point is to jog memories, not reteach: students revise on their own before lesson 12.',
    },
    {
      id: 'big-ideas', type: 'slide', title: 'The big ideas',
      body: `<table class="lesson-table">
          <tr><th>Lesson</th><th>Big idea</th></tr>
          <tr><th>1. Authentication and MFA</th><td>Prove who you are with something you know, have or are. MFA uses two or more.</td></tr>
          <tr><th>2. Spot the Scam</th><td>Scammers use pressure, fake senders and links to trick you into acting fast.</td></tr>
          <tr><th>3–4. Ciphers</th><td>Encryption turns plaintext into ciphertext using a key. Anyone with the key can decrypt it.</td></tr>
          <tr><th>5. Networks and packets</th><td>LAN, WAN and WPAN. Data travels in packets; TCP uses ACKs so lost packets are resent.</td></tr>
          <tr><th>6. HTTPS and XOR</th><td>HTTPS encrypts data in transit, so routers on the path can't read it.</td></tr>
          <tr><th>7. Smart scams</th><td>AI can fake writing, voices and faces. Check the real address and verify another way.</td></tr>
          <tr><th>8. Passwords and hardware</th><td>Long passphrases take far longer to crack, even on fast hardware.</td></tr>
          <tr><th>9. Breaking ciphers</th><td>Frequency analysis breaks simple substitution ciphers.</td></tr>
          <tr><th>10. Digital footprint</th><td>What you share can stay online. Check privacy settings and think before you post.</td></tr>
        </table>`,
      teacher: 'Cold-call one student per row for an example from their own notes before revealing your own.',
    },
    {
      id: 'red-flags', type: 'slide', title: 'Red flags to look for',
      body: `<div class="cards3">
          <div><h3>Urgency or pressure</h3><p>"Act now", short deadlines.</p></div>
          <div><h3>Too good to be true</h3><p>Prizes, free stuff, easy money.</p></div>
          <div><h3>Unsolicited</h3><p>You didn't ask for it: it arrives out of the blue.</p></div>
          <div><h3>Fake or unknown sender</h3><p>Look-alike domains, free email addresses.</p></div>
          <div><h3>Suspicious link</h3><p>Goes somewhere that isn't the real site.</p></div>
          <div><h3>Asks for private details</h3><p>Passwords, codes, bank details.</p></div>
          <div><h3>Strange payment</h3><p>Gift cards, crypto, small "fees".</p></div>
          <div><h3>Threats</h3><p>Account closed, fines, arrest.</p></div>
          <div><h3>Pretends to be someone you trust</h3><p>A friend, teacher, company or admin.</p></div>
        </div>
        <p class="muted">Also watch for spelling mistakes and unexpected attachments.</p>`,
    },
    {
      id: 'pol', type: 'game', game: 'phish-or-legit', title: 'Phish or Legit', group: 'On your own', minutes: 15,
      steps: ['Open the game – your alias is filled in for you. Everyone plays on their own device.',
        'Read each message carefully. Hover over (or tap) links to see where they really go.',
        'Choose Phish or Legit. If it\'s Phish, tick the red flags that gave it away.',
        'At the end, check every answer and read why it was Phish or Legit.'],
      watch: 'Ticking every red flag doesn\'t earn the bonus point – only the flags that are really there.',
      teacher: 'Click Start Phish or Legit game, then Start game on the dashboard once everyone is in. Each student gets 20 messages. Use the Messages tab to find the most-missed ones to discuss, and Project leaderboard at the end if you want to.',
    },
    {
      id: 'tps-fooled', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 4,
      prompt: 'Which message fooled you (or nearly did)? Which red flag should have given it away?',
      teacher: 'Pick two or three pair answers to spotlight. Link each back to a red flag on the previous slide.',
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket: my revision plan',
      prompts: ['Which topic from this unit are you most confident about?',
        'Which topic will you revise on your own before the summative assessment?',
        'How will you revise it? (e.g. redo your notes blanks, go back through a self-paced lesson, test yourself)'],
      teacher: 'Read these before lesson 12 to see who has a plan. Remind students the self-paced lessons and their notes stay open for revision.',
    },
  ],
};
