// Lesson 3 – Encryption and classical ciphers (mirrors the "Lesson 3" section of the Ciphers deck, slides 1–12, as taught).

export default {
  id: 'P03',
  title: 'Encryption and classical ciphers',
  notes: {
    N1: 'What is encryption?',
    N2: 'Substitution and the Caesar cipher',
    N3: 'Key space and classical ciphers today',
  },
  screens: [
    {
      id: 'starter', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 5,
      prompt: 'A scammer has your password, but MFA still protects you. What if they intercept your message instead – how could you stop them reading it?',
      teacher: 'Students open OneNote, write the date and the heading "Encryption". Draw out: scramble the message so only the right person can read it – encryption.',
    },
    {
      id: 'what', type: 'slide', title: 'What is encryption?', note: 'N1',
      body: `<p>[[Encryption]] converts readable information into a coded form to protect it from [[unauthorised access]].</p>
        <p>Readable information is [[plaintext]]. Encrypted information is [[ciphertext]]. A [[key]] is the secret that locks and unlocks it.</p>
        <p>Purpose: encryption keeps information [[confidential]] and secures communication, so only the intended person can read it.</p>`,
    },
    {
      id: 'history', type: 'slide', title: 'A short history of cryptography', note: 'N1',
      body: `<div class="cards3">
          <div><h3>Ancient</h3><p>Simple [[substitution ciphers]] hid military and royal messages.</p></div>
          <div><h3>Manual methods</h3><p>Done by hand: easy to use, but they follow [[predictable patterns]] and are easy to break.</p></div>
          <div><h3>Modern</h3><p>Maths and computing power create complex algorithms that protect everything from messages to bank transfers.</p></div></div>`,
    },
    {
      id: 'caesar', type: 'slide', title: 'The Caesar cipher', note: 'N2',
      body: `<p>In a [[substitution cipher]], each letter is replaced by another letter.</p>
        <p>Julius Caesar, the Roman general, shifted every letter [[three]] places along the alphabet. This is the [[Caesar cipher]].</p>
        <table class="lesson-table"><tr><th>Plain</th><td>A</td><td>B</td><td>C</td><td>D</td><td>E</td><td>…</td><td>X</td><td>Y</td><td>Z</td></tr>
          <tr><th>Cipher</th><td>D</td><td>E</td><td>F</td><td>G</td><td>H</td><td>…</td><td>A</td><td>B</td><td>C</td></tr></table>
        <p>THIS CODE WAS INVENTED BY JULIUS CAESAR → <b>WKLV FRGH ZDV LQYHQWHG EB MXOLXV FDHVDU</b></p>`,
    },
    {
      id: 'ex1', type: 'sim', sim: 'caesar', shift: 3, title: 'Exercise 1: decode it', group: 'On your own', minutes: 5,
      intro: 'Use the slider to find the shift that turns the ciphertext back into English. (To undo a shift of 3, shift by 23.) Type the decoded message below.',
      task: { prompt: 'Decode: JRQH WR ZDWFK KDUOHTXLQV. EDFN DW VHYHQ.' },
    },
    {
      id: 'ex2', type: 'quick', title: 'Exercise 2: how many shifts?',
      question: 'You can shift by any amount, not just 3. How many different useful Caesar shifts are there for our 26-letter alphabet?',
      options: ['3', '13', '25', '26!'],
      teacher: '25 useful shifts (a shift of 26 – or 0 – gives back the plaintext). So a Caesar cipher can be cracked by trying every shift.',
    },
    {
      id: 'ex7', type: 'sim', sim: 'none', title: 'Exercise 7: a substitution cipher', group: 'Pairs', minutes: 6,
      intro: `In a Caesar cipher the cipher alphabet is in order. If it is jumbled, it's a general substitution cipher. Use this table to decode the message.
        <table class="lesson-table"><tr><th>Plain</th><td>A</td><td>B</td><td>C</td><td>D</td><td>E</td><td>F</td><td>G</td><td>H</td><td>I</td><td>J</td><td>K</td><td>L</td><td>M</td></tr>
        <tr><th>Cipher</th><td>H</td><td>N</td><td>X</td><td>E</td><td>L</td><td>B</td><td>T</td><td>J</td><td>D</td><td>Z</td><td>K</td><td>R</td><td>Q</td></tr>
        <tr><th>Plain</th><td>N</td><td>O</td><td>P</td><td>Q</td><td>R</td><td>S</td><td>T</td><td>U</td><td>V</td><td>W</td><td>X</td><td>Y</td><td>Z</td></tr>
        <tr><th>Cipher</th><td>C</td><td>M</td><td>A</td><td>W</td><td>Y</td><td>G</td><td>S</td><td>V</td><td>I</td><td>O</td><td>F</td><td>P</td><td>U</td></tr></table>`,
      task: { prompt: 'Decode: ZHCVHYP NYDCTG SJL GCMO' },
    },
    {
      id: 'keyspace', type: 'slide', title: '26! combinations', note: 'N3',
      body: `<p>For a 26-letter alphabet there are <b>26!</b> (26 factorial = 26 × 25 × 24 × … × 2 × 1) different substitution ciphers:</p>
        <p style="font-size:26px"><b>403 291 461 126 605 635 584 000 000</b></p>
        <p>The number of possible keys is called the [[key space]]. A bigger key space means more keys to try, so it is [[harder to break by trying every key]].</p>`,
    },
    {
      id: 'today', type: 'slide', title: 'Classical ciphers today', note: 'N3',
      body: `<div class="cards2">
          <div><h3>Then</h3><p>Classical ciphers introduced the basic ideas: plaintext, ciphertext and keys.</p></div>
          <div><h3>Now</h3><p>Classical ciphers are [[no longer secure]] enough for real data. Modern encryption uses complex maths and computing power.</p></div></div>
        <p class="muted">Next lesson you'll use ciphers in a game – and later in the unit you'll find out how they are broken.</p>`,
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'Readable information is called ___.' },
        { tag: 'N1', text: 'Encrypted information is called ___.' },
        { tag: 'N2', text: 'The Caesar cipher shifts each letter ___ places.' },
        { tag: 'N3', text: 'The number of possible keys is the key ___.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Why is a Caesar cipher not safe for sending a credit card number?',
        'Next lesson, teams will need to encrypt messages fast. Which method would you use, and why?'],
      teacher: 'Homework: send a friend an encrypted message using cryptii.com (Caesar cipher).',
    },
  ],
};
