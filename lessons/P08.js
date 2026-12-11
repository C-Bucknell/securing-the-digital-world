// Lesson 8 – Passwords under attack, and the hardware that cracks them (applies Lesson 1 MFA; adds D01 hardware).

export default {
  id: 'P08',
  title: 'Cracking passwords and hardware',
  notes: {
    N1: 'How passwords are attacked',
    N2: 'Making passwords strong',
    N3: 'Hardware that matters',
  },
  screens: [
    {
      id: 'feedback', type: 'slide', title: 'Formative feedback',
      body: `<p>Your teacher will go through the class results from last lesson's formative check.</p>
        <p>Open your formative feedback and write <b>one thing to work on</b> at the top of today's notes.</p>`,
      teacher: 'Share the 2–3 most-missed questions from the formative. Keep it short (5 min).',
    },
    {
      id: 'attacks', type: 'slide', title: 'How passwords are attacked', note: 'N1',
      body: `<div class="cards3">
          <div><h3>[[Brute force]]</h3><p>Try <b>every</b> possible combination: aaaa, aaab, aaac…</p></div>
          <div><h3>[[Dictionary attack]]</h3><p>Try common words and leaked passwords first: password, 123456, qwerty, football…</p></div>
          <div><h3>[[Credential stuffing]]</h3><p>Use a username and password leaked from one site to log in to <b>other</b> sites. Works when people reuse passwords.</p></div></div>`,
    },
    {
      id: 'qc-attack', type: 'quick', title: 'Quick check',
      question: 'A gaming site is hacked and its passwords leak. Attackers then log in to players\' email accounts with the same passwords. What attack is this?',
      options: ['Brute force', 'Dictionary attack', 'Credential stuffing', 'Spear phishing'],
    },
    {
      id: 'keyspace', type: 'slide', title: 'Making passwords strong', note: 'N2',
      body: `<p>Every extra character multiplies the number of possible passwords – the [[key space]]. You saw this with ciphers in Lesson 3.</p>
        <p>6 lowercase letters: 26 × 26 × 26 × 26 × 26 × 26 ≈ <b>309 million</b> – a modern computer tries that in under a second.</p>
        <p>[[Length]] beats complexity. A [[passphrase]] of four random words (e.g. <i>tractor violin puddle orbit</i>) is long and easy to remember.</p>
        <p>A [[password manager]] creates and remembers a different strong password for every account – so credential stuffing doesn't work.</p>`,
    },
    {
      id: 'crack', type: 'play', play: 'crack-clock', title: 'Password Lab: the crack clock', group: 'Pairs', minutes: 6,
      intro: 'Try made-up passwords and watch how long a computer guessing 10 billion passwords a second would take. Reach as many goals as you can, and record two results in your notes.',
      teacher: 'Point out: going from 8 to 12 lowercase letters beats adding symbols to an 8-character password, and common words fall to a dictionary attack however many symbols they have. Students must never type real passwords: nothing typed is saved, only which goals they reached.',
    },
    {
      id: 'crack-order', type: 'play', play: 'crack-order', title: 'Password Lab: crack order', group: 'Pairs', minutes: 4,
      instructions: 'Put these passwords in order: fastest to crack at the top, slowest at the bottom. Then check.',
      passwords: ['Gx7#qL2v', 'P@ssw0rd!', 'kayak lemon tundra', 'zqxwvbnm', 'Gx7#qL2v9!Ab', 'Tiger2012'],
      good: 'Length beats complexity, and real words fall to a dictionary attack.',
      teacher: 'Order: P@ssw0rd! and Tiger2012 (instant – dictionary words with predictable swaps, either order), zqxwvbnm (seconds), Gx7#qL2v (days), Gx7#qL2v9!Ab (millions of years), kayak lemon tundra (slowest – longest). The surprise: the all-lowercase passphrase beats the random 12-character password because it is longer.',
    },
    {
      id: 'qc-strong', type: 'quick', title: 'Quick check',
      question: 'Which password is the strongest?',
      options: ['P@ssw0rd!', 'Tiger2012', 'tractor violin puddle orbit', 'qwertyuiop'],
    },
    {
      id: 'path-mfa', type: 'path', title: 'Password Lab finale: the bank transfer', group: 'Pairs', minutes: 4,
      start: 'start',
      nodes: {
        start: { text: 'An attacker has guessed your bank password. They try to log in and transfer $2,000. Your bank account has MFA turned on – it texts a one-time code to your phone. What happens?',
          choices: [{ label: 'The attacker gets straight in', to: 'in' }, { label: 'The attacker is stopped at the code', to: 'code' }] },
        in: { end: 'bad', text: 'Not with MFA on. The password is only one factor (something you know). The attacker still needs your phone (something you have).' },
        code: { text: 'The attacker can\'t log in without the code. A minute later they text you: "Bank security here – read me the code we just sent." What do you do?',
          choices: [{ label: 'Read them the code', to: 'give' }, { label: 'Don\'t reply, change your password and call the bank on its official number', to: 'safe' }] },
        give: { end: 'bad', text: 'You just handed over your second factor. Banks never ask for one-time codes. The $2,000 is gone.' },
        safe: { end: 'good', text: 'MFA stopped the attack and you didn\'t fall for the social engineering. Changing the password locks the attacker out for good.' },
      },
    },
    {
      id: 'hardware', type: 'slide', title: 'Hardware that matters', note: 'N3',
      body: `<table class="lesson-table"><tr><th>Component</th><th>Job</th></tr>
          <tr><td>[[CPU]] (central processing unit)</td><td>Runs instructions – the "brain".</td></tr>
          <tr><td>[[GPU]] (graphics processing unit)</td><td>Thousands of small cores doing simple maths at once – graphics, gaming, video editing… and <b>password cracking</b>.</td></tr>
          <tr><td>[[RAM]]</td><td>Short-term memory for programs that are open now. Lost when the power goes off.</td></tr>
          <tr><td>[[Storage]] (SSD/hard drive)</td><td>Keeps files when the power is off.</td></tr>
          <tr><td>[[Bandwidth]]</td><td>How much data the network connection can move per second.</td></tr></table>
        <p>Desktops, laptops, tablets and phones make different trade-offs between power, portability, battery life and cost.</p>`,
    },
    {
      id: 'sort-hw', type: 'sort', title: 'Which component?', group: 'Pairs', minutes: 4,
      instructions: 'Match each situation to the component that matters most.',
      buckets: ['CPU', 'GPU', 'RAM', 'Storage', 'Bandwidth'],
      items: ['Trying billions of passwords a second', 'Having 40 browser tabs open without slowing down', 'Keeping 10 years of family photos',
        'Streaming a 4K movie without buffering', 'Rendering 3D graphics in a game', 'Running the operating system\'s instructions',
        'Uploading a large video to the cloud quickly', 'Saving a game so it is still there tomorrow'],
    },
    {
      id: 'rig', type: 'reveal', title: 'Build the rig', group: 'Pairs', minutes: 8,
      intro: 'For each client, choose a device type (desktop, laptop, tablet or phone) and the component that matters most. Then reveal a suggested answer.',
      cards: [
        { front: 'A professional gamer who streams online', back: 'Desktop with a powerful GPU, plenty of RAM and high upload bandwidth.' },
        { front: 'A video editor who travels for work', back: 'A powerful laptop – strong GPU and CPU, lots of RAM and fast, large storage.' },
        { front: 'A grandparent who only emails and video-calls family', back: 'A tablet – simple, portable and inexpensive. Doesn\'t need a powerful GPU.' },
        { front: 'A family in a remote community sharing one phone', back: 'A phone with good battery and reception. Bandwidth is limited, so offline features and data-saving matter.' },
      ],
    },
    {
      id: 'tps-rig', type: 'tps', title: 'Justify your build', group: 'Pairs', minutes: 3,
      prompt: 'Choose one client. Justify your device choice: why is it better for them than one other option?',
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'Trying every possible combination is a ___ attack.' },
        { tag: 'N1', text: 'Using leaked passwords from one site on other sites is called ___.' },
        { tag: 'N2', text: 'A ___ creates and remembers a different strong password for every account.' },
        { tag: 'N3', text: 'The ___ has thousands of cores and is used for password cracking.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Why does length beat complexity in a password?', 'Why would an attacker want a computer with a powerful GPU?'],
    },
  ],
};
