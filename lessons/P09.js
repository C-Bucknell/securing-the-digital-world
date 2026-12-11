// Lesson 9 – Breaking ciphers: frequency analysis and Vigenère (Exercises 4 and 5 from the Ciphers deck).

export default {
  id: 'P09',
  title: 'Breaking ciphers',
  notes: {
    N1: 'Frequency analysis',
    N2: 'The Vigenère cipher',
    N3: 'The arms race',
  },
  screens: [
    {
      id: 'starter', type: 'tps', title: 'Think, Pair, Share', group: 'Pairs', minutes: 3,
      prompt: 'In Encrypt & Ambush, how did teams crack messages without knowing the shift?',
    },
    {
      id: 'freq', type: 'slide', title: 'Frequency analysis', note: 'N1',
      body: `<p>In English, some letters appear far more often than others. The most common are [[E]], T, A, O, I, N.</p>
        <p>[[Frequency analysis]] counts the letters in a ciphertext. In a Caesar cipher the most common ciphertext letter probably stands for <b>E</b> – which tells you the [[shift]].</p>
        <p class="muted">Arab scholar Al-Kindi described frequency analysis over 1,100 years ago.</p>`,
    },
    {
      id: 'ex4', type: 'sim', sim: 'caesar', shift: 18, title: 'Exercise 4', group: 'Pairs', minutes: 5,
      intro: 'This message uses a Caesar cipher. Type it into the simulator and move the shift slider until it makes sense. (Hint: the message tells you the shift.)',
      task: { prompt: 'Decode: BPQA PIA JMMV APQNBML JG MQOPB' },
      teacher: 'Shifted by 8, so a slider shift of 18 (26 − 8) decodes it.',
    },
    {
      id: 'ex5', type: 'sim', sim: 'caesar', shift: 1, title: 'Exercise 5', group: 'Pairs', minutes: 5,
      intro: 'No hint this time. Look for a repeated pattern – which letter appears most often?',
      task: { prompt: 'Decode: VXKT BT RWTTHT EATPHT' },
      teacher: 'T is the most common ciphertext letter, so T = E, a shift of 15. Slider shift 11 decodes it.',
    },
    {
      id: 'codebreakers', type: 'game', game: 'code-breakers', title: 'Code Breakers Live', group: 'Pairs', minutes: 12,
      steps: ['Open the game – your alias is filled in for you. One device per pair is enough.',
        'Your teacher releases intercepted messages one at a time. The faster you crack each one, the more points you get.',
        'Use the letter-frequency chart: the most common letter is probably E. Work out the shift, then decode.',
        'The last intercept isn\'t a Caesar shift – every letter is swapped for a different one. Use the chart and common words like THE.'],
      watch: 'A long message gives a more reliable frequency count than a short one.',
      teacher: 'Click Start Code Breakers game, then Start the game on the dashboard (it releases intercept 1). Release the next intercept when most pairs have cracked the current one. Show answers on the dashboard reads them from the teacher-only answer keys. Excel extension: students who finish build a COUNTIF letter-frequency table.',
    },
    {
      id: 'vig', type: 'slide', title: 'The Vigenère cipher', note: 'N2',
      body: `<p>The [[Vigenère cipher]] uses a [[keyword]]. Each letter of the keyword gives a different Caesar shift (A = 0, B = 1 … Z = 25), repeating along the message.</p>
        <table class="lesson-table"><tr><th>Plaintext</th><td>H</td><td>E</td><td>L</td><td>L</td><td>O</td></tr>
          <tr><th>Keyword</th><td>K (10)</td><td>E (4)</td><td>Y (24)</td><td>K (10)</td><td>E (4)</td></tr>
          <tr><th>Ciphertext</th><td>R</td><td>I</td><td>J</td><td>V</td><td>S</td></tr></table>
        <p>The two L's become <b>different</b> letters (J and V). The same letter is [[encrypted differently]], so simple frequency analysis doesn't work.</p>`,
    },
    {
      id: 'qc-vig', type: 'quick', title: 'Quick check',
      question: 'Why is the Vigenère cipher harder to break with frequency analysis than a Caesar cipher?',
      options: ['It uses numbers instead of letters', 'The same plaintext letter can become different ciphertext letters', 'It removes all the vowels', 'It only works on short messages'],
    },
    {
      id: 'vig-try', type: 'sim', sim: 'none', title: 'Your turn: Vigenère', group: 'Pairs', minutes: 5,
      intro: 'Encrypt the word <b>CAT</b> with the keyword <b>KEY</b> (K = 10, E = 4, Y = 24). Shift each letter by its keyword letter.',
      task: { prompt: 'What is CAT encrypted with the keyword KEY?' },
    },
    {
      id: 'race', type: 'order', title: 'The arms race', note: 'N3', group: 'Pairs', minutes: 3,
      instructions: 'Every cipher gets broken, so a stronger one is invented. Put these in order, oldest first.',
      items: ['Vigenère cipher', 'Modern encryption – HTTPS and TLS', 'Caesar cipher', 'Frequency analysis breaks Caesar'],
    },
    {
      id: 'race-note', type: 'slide', title: 'The arms race', note: 'N3',
      body: `<p>Cryptography is an [[arms race]]: codemakers invent a cipher, codebreakers find a weakness, codemakers invent something stronger.</p>
        <p>Caesar → frequency analysis → Vigenère → modern encryption (HTTPS/TLS) – which relies on keys so large that guessing would take computers longer than the age of the universe.</p>`,
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'The most common letter in English is ___.' },
        { tag: 'N1', text: 'Counting letters to break a cipher is called ___.' },
        { tag: 'N2', text: 'The Vigenère cipher uses a ___ to give a different shift for each letter.' },
        { tag: 'N3', text: 'Codemakers and codebreakers are in an ___.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Explain how frequency analysis breaks a Caesar cipher.', 'Why does Vigenère resist frequency analysis?'],
    },
  ],
};
