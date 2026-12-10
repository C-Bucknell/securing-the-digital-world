// Lesson 1 – Authentication and MFA (mirrors the Lesson 1 deck as taught).
// [[word]] = red note word · note = notes section · teacher = teacher-only notes.
// Answer keys are NOT in this file: see keys/new-lesson-keys.json (upload to lessonKeys/P01).

export default {
  id: 'P01',
  title: 'Authentication and MFA',
  notes: {
    N1: 'What is authentication?',
    N2: 'Three types of authentication factors',
    N3: 'Multi-factor authentication (MFA)',
  },
  screens: [
    {
      id: 'unlock', type: 'slide', title: 'Unlock this!',
      body: `<p>Think about every way you unlocked something today – your phone, your laptop, your locker, an app, a door.</p>
        <div class="cards3">
          <div><h3>🔢</h3><p>A PIN or password</p></div>
          <div><h3>👆</h3><p>A fingerprint or your face</p></div>
          <div><h3>📱</h3><p>A code sent to your phone</p></div></div>
        <p class="muted">What do all of these have in common?</p>`,
      teacher: 'Students open OneNote, write the date and the heading "Authentication". 5-minute discussion: why is this done, why is it needed, what does it provide?',
    },
    {
      id: 'tps-common', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 5,
      prompt: 'Passwords, fingerprints, face unlock and codes sent to your phone: what do they have in common, and why do we need them?',
      teacher: 'Draw out: they all prove who you are before you get access. Lead into the definition.',
    },
    {
      id: 'what', type: 'slide', title: 'What is authentication?', note: 'N1',
      body: `<p>[[Authentication]] is proving you are who you say you are before a digital system lets you in.</p>
        <p>It protects your accounts and data from [[unauthorised access]] – people who aren't meant to see or change them.</p>
        <p>The things you use to prove who you are are called [[authentication factors]].</p>`,
    },
    {
      id: 'three', type: 'slide', title: 'Three types of authentication factors', note: 'N2',
      body: `<div class="cards3">
          <div><h3>Something you [[know]]</h3><p>Information only you should know.</p><p class="muted">Password, passphrase, PIN, security question, pattern lock</p></div>
          <div><h3>Something you [[have]]</h3><p>An object only you should have.</p><p class="muted">Phone receiving a code, security key, ID card, smartwatch</p></div>
          <div><h3>Something you [[are]]</h3><p>A part of you – [[biometrics]].</p><p class="muted">Fingerprint, face, voice, retina</p></div></div>`,
    },
    {
      id: 'know', type: 'reveal', title: 'Strengths and weaknesses', note: 'N2',
      intro: 'Each factor type has strengths and weaknesses. Reveal each card and add one weakness of each type to your notes.',
      cards: [
        { front: 'Something you know – what can go wrong?', back: 'It can be guessed, seen over your shoulder, re-used on other sites, or tricked out of you by a phishing message.' },
        { front: 'Something you have – what can go wrong?', back: 'It can be lost, stolen or borrowed. A code sent by SMS can sometimes be intercepted.' },
        { front: 'Something you are – what can go wrong?', back: "You can't change it if it's copied, and it can fail (a cut finger, a sore throat, poor lighting)." },
      ],
    },
    {
      id: 'mfa', type: 'slide', title: 'Multi-factor authentication (MFA)', note: 'N3',
      body: `<p>[[Multi-factor authentication]] (MFA) asks for [[two or more]] factors of [[different types]] before you can log in.</p>
        <p>Example: a password (something you know) <b>and</b> a code sent to your phone (something you have).</p>
        <p>If your password is [[compromised]] (stolen or guessed), MFA still protects the account, because the attacker doesn't have your second factor.</p>
        <p class="muted">Two passwords is <b>not</b> MFA – they are both something you know.</p>`,
    },
    {
      id: 'qc-mfa', type: 'quick', title: 'Quick check',
      question: 'Which of these is multi-factor authentication?',
      options: ['A password and a security question', 'A PIN and a fingerprint', 'Two different passwords', 'A long passphrase'],
    },
    {
      id: 'sort-factors', type: 'sort', title: 'Authentication sorting challenge', group: 'Pairs', minutes: 15,
      instructions: 'Sort each item into something you know, have or are. Copy your finished table into your notes.',
      buckets: ['Something you know', 'Something you have', 'Something you are'],
      items: ['Password', 'Security question', 'Passphrase', 'Phone receiving a verification code', 'USB security key',
        'Smartwatch proximity unlock', 'Facial recognition', 'Fingerprint', 'Voice unlock', 'Student ID card',
        'Bank card PIN', 'Pattern lock', 'Retina scan', 'Authenticator app on your phone'],
      teacher: 'Pairs, 15 minutes. Debate the tricky ones: the authenticator app is something you have (the phone); the PIN is something you know even though it goes with a card.',
    },
    {
      id: 'tps-sort', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 5,
      prompt: 'What surprised you in the sort? Which type is easiest to steal or guess? Name a pair of items that together make MFA (e.g. bank card + PIN = have + know).',
    },
    {
      id: 'design', type: 'slide', title: 'Design a future authentication system', group: 'Groups of three', minutes: 15,
      body: `<p>In groups of three, design an authentication system for the year 2040 – for a school, a bank, a car or a game.</p>
        <ul><li>Use at least <b>two different factor types</b>.</li>
          <li>Explain what happens if one factor is stolen or lost.</li>
          <li>Make it easy to use – people avoid security that's annoying.</li></ul>
        <h3>Sentence starters</h3>
        <ul><li>Our system is for … and protects …</li><li>The user proves who they are with … (something they know/have/are) and …</li>
          <li>If someone steals …, they still can't get in because …</li><li>It is easy to use because …</li></ul>`,
      teacher: 'Move around and discuss, or have groups present. Look for the three factors, creative thinking and a clear explanation.',
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: '___ is proving you are who you say you are before a system lets you in.' },
        { tag: 'N2', text: 'A fingerprint is something you ___.' },
        { tag: 'N2', text: 'A security key is something you ___.' },
        { tag: 'N3', text: 'MFA needs two or more factors of ___ types.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Name the three types of authentication factor, with one example of each.',
        'A hacker has stolen your password. Explain how MFA still protects your account.'],
      teacher: 'Check students can name all three factor types and explain that MFA still protects the account when the password has been stolen.',
    },
  ],
};
