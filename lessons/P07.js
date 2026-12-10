// Lesson 7 – Formative check, then Social engineering 2.0 (builds on Lesson 2; does not re-teach it).

export default {
  id: 'P07',
  title: 'Formative + when scams get smart',
  notes: {
    N1: 'Types of social engineering',
    N2: 'More red flags',
    N3: 'Read the address from the right',
    N4: 'AI: weapon and shield',
  },
  screens: [
    {
      id: 'formative', type: 'slide', title: 'Formative check (30 minutes)', minutes: 30,
      body: `<p>Complete the formative check on <b>authentication</b>, <b>encryption</b> and <b>keeping information safe</b>.</p>
        <p>Work on your own. Your teacher will use the results to plan the rest of the unit – it doesn't count towards your grade.</p>
        <p class="muted">Your teacher will give you the link (or it opens in the platform's assessment section).</p>`,
      teacher: 'Run the formative from the assessment builder or MS Forms. Students absent today complete it when they catch up – it is listed for them on this screen.',
    },
    {
      id: 'recall', type: 'tps', title: 'Recall from Lesson 2', group: 'Pairs', minutes: 3,
      prompt: 'List the three red flags from Lesson 2 (dodgy design, unsolicited, untrusted source). Give one example of each.',
    },
    {
      id: 'types', type: 'slide', title: 'Types of social engineering', note: 'N1',
      body: `<p>[[Social engineering]] tricks people, not computers, into giving away information or access.</p>
        <div class="cards2">
          <div><h3>[[Phishing]]</h3><p>Sent to thousands of people at once – <b>untargeted</b>.</p></div>
          <div><h3>[[Spear phishing]]</h3><p><b>Targeted</b> at one person, using details about them (name, school, sport).</p></div>
          <div><h3>[[Spoofing]]</h3><p>Faking a sender name, address or phone number so a message looks like it is from someone you trust.</p></div>
          <div><h3>[[Malware]]</h3><p>Malicious software. [[Ransomware]] locks your files and demands payment to unlock them.</p></div></div>`,
    },
    {
      id: 'qc-spear', type: 'quick', title: 'Quick check',
      question: 'An email to you says "Hi Sam, great goal in the Year 8 soccer final on Saturday – here are the team photos". It contains a link to a fake login page. What is this?',
      options: ['Phishing', 'Spear phishing', 'Ransomware', 'Not a scam'],
    },
    {
      id: 'flags', type: 'slide', title: 'More red flags', note: 'N2',
      body: `<div class="cards2">
          <div><h3>[[Unexpected attachment]]</h3><p>A file you weren't expecting – "invoice.zip", "photos.exe". Opening it can install malware.</p></div>
          <div><h3>[[Threats]]</h3><p>"Your account will be deleted", "Pay now or police will be contacted". Fear makes people act without thinking.</p></div></div>`,
    },
    {
      id: 'right', type: 'slide', title: 'Read the address from the right', note: 'N3',
      body: `<p>Scammers put a real brand name <b>at the start</b> of an address. The part that matters is at the [[right]] – the real [[domain]] is the last part before the end of the address.</p>
        <table class="lesson-table"><tr><th>Address</th><th>Real domain</th></tr>
          <tr><td>alerts@commbank.com.au.verify-login.net</td><td><b>verify-login.net</b> – fake</td></tr>
          <tr><td>noreply@commbank.com.au</td><td><b>commbank.com.au</b> – real</td></tr></table>`,
    },
    {
      id: 'sort-addr', type: 'sort', title: 'Real or fake?', group: 'Pairs', minutes: 4,
      instructions: 'Read each address from the right. Is it really from the company it claims to be?',
      buckets: ['Real', 'Fake'],
      items: ['support@amaz0n-help.com', 'noreply@auspost-delivery-update.info', 'service@paypa1.com',
        'no-reply@accounts.google.com', 'alerts@commbank.com.au.verify-login.net', 'm.reid@caseygrammar.vic.edu.au'],
    },
    {
      id: 'ai', type: 'slide', title: 'AI: weapon and shield', note: 'N4',
      body: `<div class="cards2">
          <div><h3>AI as a [[weapon]]</h3><p>Perfect spelling and grammar in any language. [[Voice clones]] from a few seconds of audio. [[Deepfake]] videos.</p></div>
          <div><h3>AI as a [[shield]]</h3><p>Spam filters that learn new scams. Malware detection. Banks flagging unusual transactions.</p></div></div>
        <p>Spelling mistakes are disappearing – so check the <b>sender</b> and the <b>request</b>, not the spelling.</p>`,
    },
    {
      id: 'path-mum', type: 'path', title: '"Hi Mum"', group: 'Pairs', minutes: 4,
      start: 'start',
      nodes: {
        start: { text: 'Your mum gets a text from an unknown number: "Hi Mum, I dropped my phone, this is my new number. Can you send $400 for a new one? Need it today x". What should she do?',
          choices: [{ label: 'Send the money – it sounds like you', to: 'pay' }, { label: 'Reply and ask questions', to: 'reply' }, { label: 'Call your old number or contact you another way', to: 'call' }] },
        pay: { end: 'bad', text: 'The $400 goes to a scammer. The message was unsolicited, urgent and asked for money – three red flags.' },
        reply: { text: 'The scammer replies with your name and school – found on your public social media. It sounds convincing now. What next?',
          choices: [{ label: 'Send the money', to: 'pay' }, { label: 'Stop and call you on your old number', to: 'call' }] },
        call: { end: 'good', text: 'You answer on your old number – your phone is fine. Checking through a channel you already trust beats any scam. She reports it to Scamwatch.' },
      },
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'Phishing aimed at one particular person is called ___ phishing.' },
        { tag: 'N1', text: '___ locks your files and demands payment.' },
        { tag: 'N3', text: 'Read an email address from the ___ to find the real domain.' },
        { tag: 'N4', text: 'AI that copies a person\'s voice from a few seconds of audio makes a ___.' },
      ],
    },
    {
      id: 'tps-flags', type: 'tps', title: 'Think, Pair, Share', group: 'Pairs', minutes: 3,
      prompt: 'Spelling errors are disappearing because of AI. Which red flags still work? Why?',
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['What is the difference between phishing and spear phishing?', 'What is the real domain in alerts@commbank.com.au.verify-login.net?'],
    },
  ],
};
