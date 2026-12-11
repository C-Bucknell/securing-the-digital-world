// Lesson 6 – Securing data in transit: HTTPS and XOR (from Lesson 5 deck slides 13–19).

export default {
  id: 'P06',
  title: 'Securing data in transit: HTTPS and XOR',
  notes: {
    N1: 'Why we need encryption in transit',
    N2: 'Text to binary',
    N3: 'XOR',
  },
  screens: [
    {
      id: 'recall', type: 'quick', title: 'Recall',
      question: 'In Packet Puzzle, which packets could every router on the path read?',
      options: ['Only the ROT13 packets', 'The plaintext packets', 'None of them', 'Only packets that were dropped'],
      teacher: 'Students open OneNote, write the date and the heading "HTTPS and XOR". Follow up: why isn\'t the Lesson 3 Caesar cipher safe for a credit card number?',
    },
    {
      id: 'why', type: 'slide', title: 'Why we need encryption in transit', note: 'N1',
      body: `<div class="cards2">
          <div><h3>[[Plaintext]]</h3><p>Readable by anyone who intercepts it.</p><p class="muted">CARD 4111 1111…</p></div>
          <div><h3>[[Ciphertext]]</h3><p>Scrambled – only the holder of the [[secret key]] can read it.</p><p class="muted">PNEQ 9X2Q R7…</p></div></div>
        <p>[[Cryptography]] is needed because any device on the path can copy a packet. A router that copies your data is a <b>man-in-the-middle</b>.</p>
        <p>[[HTTPS]] (the padlock in your browser) uses [[TLS]] to encrypt data between your browser and the website – so card details are safe to send.</p>`,
    },
    {
      id: 'rot13', type: 'slide', title: 'What about ROT13?', note: 'N1',
      body: `<p>ROT13 is the Lesson 3 Caesar cipher with a shift of 13. It isn't real security because there is [[no secret key]] – everyone knows the shift.</p>`,
    },
    {
      id: 'binary', type: 'slide', title: 'Text to binary', note: 'N2',
      body: `<p>Computers store every letter as a number. The number comes from a character set: [[ASCII]], which is part of [[Unicode]].</p>
        <p>Then the number is stored in [[binary]] – 8 bits (1 byte). You learned binary in Year 7.</p>
        <table class="lesson-table"><tr><th>Letter</th><th>ASCII number</th><th>8-bit binary</th></tr>
          <tr><td>A</td><td>65</td><td>0100 0001</td></tr><tr><td>C</td><td>67</td><td>0100 0011</td></tr><tr><td>H</td><td>72</td><td>0100 1000</td></tr></table>`,
    },
    {
      id: 'xor', type: 'slide', title: 'XOR – compare the bits', note: 'N3',
      body: `<table class="lesson-table"><tr><th>Bit A</th><th>Bit B</th><th>A XOR B</th></tr>
          <tr><td>0</td><td>0</td><td>0</td></tr><tr><td>0</td><td>1</td><td>1</td></tr><tr><td>1</td><td>0</td><td>1</td></tr><tr><td>1</td><td>1</td><td>0</td></tr></table>
        <p>The rule: [[same bits give 0]], [[different bits give 1]].</p>
        <p>To encrypt: letter → number → binary → XOR with the [[key]]. XOR with the [[same key]] again to decrypt.</p>
        <p>XOR is [[symmetric encryption]]: one key encrypts and decrypts.</p>`,
    },
    {
      id: 'worked', type: 'sim', sim: 'xor', title: 'Worked example',
      intro: 'C = 67 = 0100 0011. Key = 0000 1111. XOR result = 0100 1100 = 76 = L. Now type L: XOR with the same key gives C back. Click key bits to try other keys.',
    },
    {
      id: 'turn-a', type: 'sim', sim: 'xor', title: 'Your turn', group: 'Pairs', minutes: 5,
      intro: 'Work it out on paper first, then check with the simulator.',
      task: { prompt: 'XOR the letter A (0100 0001) with the key 0000 1111. Which letter do you get?' },
    },
    {
      id: 'turn-h', type: 'sim', sim: 'xor', title: 'Your turn', group: 'Pairs', minutes: 3,
      intro: 'One more – then XOR your answer with the key again to prove you get H back.',
      task: { prompt: 'XOR the letter H (0100 1000) with the key 0000 1111. Which letter do you get?' },
    },
    {
      id: 'vault', type: 'game', game: 'xor-vault', title: 'XOR Vault Live', group: 'Pairs', minutes: 12,
      steps: ['Open the game – your alias is filled in for you. One device per pair is enough.',
        'Each vault shows the bytes of a codeword that was XOR\'d with a key. Click the result bits to XOR each byte with the key.',
        'Turn each result into a number, then a letter (A = 65 … Z = 90), and type the codeword.',
        'Six vaults. The first three pairs to open each vault earn bonus points. Vault 6 has no key – you\'ll need to find it.'],
      watch: 'Same bits give 0, different bits give 1. Check the place values: 128 64 32 16 8 4 2 1.',
      teacher: 'Click Start XOR Vault game, then Start the game on the dashboard once pairs are in. All six vaults open at once. Show answers on the dashboard reads them from the teacher-only answer keys. Paper version: the six XOR Vault sheets in the printables. Extension: XOR your initials with key 0011 0011 and swap with another pair.',
    },
    {
      id: 'spot-https', type: 'spot', title: 'Spot it: who can read it now?', group: 'Pairs', minutes: 3, scene: 'cafe',
      instructions: 'Same café as last lesson – but this time the website uses HTTPS. Click every place where someone could still read your message.',
      spots: [
        { id: 'laptop', label: 'Your laptop', x: 8, y: 30 },
        { id: 'wifi', label: 'Café Wi-Fi signal', x: 28, y: 30 },
        { id: 'router', label: 'Café router', x: 48, y: 30 },
        { id: 'isp', label: 'Internet routers', x: 68, y: 30 },
        { id: 'server', label: 'Website server', x: 90, y: 30 },
        { id: 'sniffer', label: 'Stranger at the next table with a laptop', x: 28, y: 78 },
        { id: 'earbuds', label: 'Your Bluetooth earbuds', x: 8, y: 78 },
        { id: 'coffee', label: "The café's coffee machine", x: 70, y: 78 },
      ],
      good: 'Exactly – with HTTPS only the two ends can read it.', bad: 'Not quite – with HTTPS only the green ones can read it.',
      teacher: 'Only your laptop and the website server can read the message. Everything in between sees ciphertext.',
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'HTTPS uses ___ to encrypt data between the browser and the website.' },
        { tag: 'N1', text: 'ROT13 is not real security because there is no secret ___.' },
        { tag: 'N3', text: 'In XOR, different bits give ___.' },
        { tag: 'N3', text: 'XOR is symmetric encryption: the same ___ encrypts and decrypts.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Why is it safe to send card details to a website that uses HTTPS?', 'Explain how XOR encrypts a letter.'],
      teacher: 'Next lesson starts with the 30-minute formative check on authentication, encryption and keeping information safe.',
    },
  ],
};
