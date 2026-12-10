// Lesson 10 – Digital footprints, privacy and Safety by Design (S03).

export default {
  id: 'P10',
  title: 'Digital footprint and privacy',
  notes: {
    N1: 'Your digital footprint',
    N2: 'Identifying information',
    N3: 'Privacy settings and policies',
    N4: 'Safety by Design',
  },
  screens: [
    {
      id: 'starter', type: 'tps', title: 'Think, Pair, Share', group: 'Pairs', minutes: 3,
      prompt: 'If a stranger searched your name online right now, what could they find out about you?',
    },
    {
      id: 'footprint', type: 'slide', title: 'Your digital footprint', note: 'N1',
      body: `<p>Your [[digital footprint]] is the trail of data you leave online. It is hard to delete and can last for years.</p>
        <div class="cards2">
          <div><h3>[[Active]] footprint</h3><p>Data you <b>choose</b> to share – posts, comments, photos, a profile bio.</p></div>
          <div><h3>[[Passive]] footprint</h3><p>Data collected <b>without you noticing</b> – location history, cookies, what you click and watch.</p></div></div>`,
    },
    {
      id: 'sort-fp', type: 'sort', title: 'Active or passive?', group: 'Pairs', minutes: 3,
      instructions: 'Is each one part of your active or passive digital footprint?',
      buckets: ['Active', 'Passive'],
      items: ['Posting a photo from the beach', 'An app recording your location in the background', 'Writing a game review',
        'A website tracking which pages you visit', 'Your streaming app remembering what you watched', 'Commenting on a friend\'s video'],
    },
    {
      id: 'identify', type: 'slide', title: 'Identifying information', note: 'N2',
      body: `<p>[[Identifying information]] can be used to work out who you are or where you are: full name, address, school, birthday, phone number, photos of your uniform or house.</p>
        <p>One detail on its own may seem harmless. [[Combined]], small details can identify you – and help a scammer write a convincing spear-phishing message (Lesson 7).</p>`,
    },
    {
      id: 'detective', type: 'spot', title: 'Stranger Detective', group: 'Pairs', minutes: 5,
      instructions: 'These are posts from "Jess", a fictional student. Click every post that gives away identifying information a stranger could use.',
      spots: [
        { id: 'uniform', label: 'Selfie in school uniform with the school sign behind', x: 22, y: 12 },
        { id: 'sunset', label: 'Photo of a sunset – "best night ever"', x: 72, y: 12 },
        { id: 'birthday', label: '"Turning 14 on 3 March – party at mine!"', x: 22, y: 45 },
        { id: 'meme', label: 'A cat meme', x: 72, y: 45 },
        { id: 'street', label: 'Photo of her new house with the street sign visible', x: 22, y: 78 },
        { id: 'song', label: '"This song is stuck in my head"', x: 72, y: 78 },
      ],
      good: 'Spot on – those posts combine to show who Jess is and where to find her.', bad: 'Not quite – the green posts are the ones a stranger could use.',
      teacher: 'Discuss: put together, uniform + birthday + street tell a stranger her school, age and home. Paper alternative: the printed cyber-sharing cards.',
    },
    {
      id: 'sort-share', type: 'sort', title: 'OK to share?', group: 'Pairs', minutes: 4,
      instructions: 'Sort each item: OK to share publicly, share with caution (friends you know only), or don\'t share.',
      buckets: ['OK to share', 'Share with caution', "Don't share"],
      items: ['Your favourite band', 'Your home address', 'A photo from a family holiday', 'Your password', 'Your opinion of a movie',
        'Your phone number', 'A photo of your sports team in uniform', 'Your bank card details'],
      teacher: 'Marked as: band and movie opinion OK; holiday photo and team photo in uniform share with caution; address, password, phone number and bank card don\'t share. Ask pairs to justify any "caution" choices they disagree with.',
    },
    {
      id: 'settings', type: 'slide', title: 'Privacy settings and policies', note: 'N3',
      body: `<p>[[Privacy settings]] control who can see what you share. Many apps start with [[defaults]] that share more than you'd expect – check them when you sign up.</p>
        <p>A [[privacy policy]] says what data an organisation collects, why and who it shares it with.</p>
        <p>An app should only ask for [[essential data]] – what it really needs to work.</p>`,
    },
    {
      id: 'sign', type: 'sort', title: 'Would you sign this?', group: 'Pairs', minutes: 4,
      instructions: 'A free recipe app asks for this data when you sign up. Which data is essential for a recipe app to work?',
      buckets: ['Essential', 'Not essential'],
      items: ['An email address to log in', 'Your exact location at all times', 'Your contacts list', 'Your dietary needs (e.g. vegetarian)',
        'Access to your microphone', 'A password'],
    },
    {
      id: 'tps-sign', type: 'tps', title: 'Think, Pair, Share', group: 'Pairs', minutes: 3,
      prompt: 'Why might a free recipe app want your location and contacts? What would you do before signing up?',
    },
    {
      id: 'sbd', type: 'slide', title: 'Safety by Design', note: 'N4',
      body: `<p>[[Safety by Design]] is an approach from Australia's [[eSafety Commissioner]]: companies should build safety and privacy into their products from the start, not add it after harm happens.</p>
        <ul><li>Private accounts by default for young people</li><li>Easy reporting and blocking</li><li>Only collecting the data that's needed</li></ul>
        <p class="muted">Deepfakes (Lesson 7) are one reason this matters: a photo you share can be edited by AI.</p>`,
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: 'Data collected without you noticing is your ___ footprint.' },
        { tag: 'N2', text: 'Small details ___ together can identify you.' },
        { tag: 'N3', text: 'An app should only ask for ___.' },
        { tag: 'N4', text: 'Safety by Design comes from Australia\'s ___.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Give one example of an active and one of a passive digital footprint.', 'What one privacy setting will you check tonight?'],
      teacher: 'Next lesson: recap and Phish or Legit. Remind students to plan their own revision for the summative.',
    },
  ],
};
