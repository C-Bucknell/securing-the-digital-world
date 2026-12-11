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
      id: 'detective', type: 'play', play: 'stranger', title: 'Stranger Detective', group: 'Pairs', minutes: 8,
      wrap: 'One post on its own rarely matters. Put together, small details tell a stranger who you are, where to find you and when. Think about what your posts add up to.',
      rounds: [
        {
          name: 'Jess', handle: 'jess.k_08',
          intro: 'These are posts from Jess, a fictional Year 8 student. Click every post that gives away something a stranger could use.',
          posts: [
            { id: 'uniform', icon: '🤳', text: 'First day of term! Selfie in my uniform in front of the school sign 🏫', clue: 'School', reveals: 'Northgate College (from the uniform and sign)', edit: 'Crop out the sign and crest', why: 'The uniform and sign show exactly which school to find her at.' },
            { id: 'sunset', icon: '🌅', text: 'Best night ever 😍' },
            { id: 'birthday', icon: '🎂', text: 'Turning 14 on 3 March – party at mine!', clue: 'Age and birthday', reveals: '14, born 3 March', edit: 'Just say "birthday party soon!"', why: 'A full birthday is used to guess passwords and answer security questions, and "at mine" invites people to her home.' },
            { id: 'meme', icon: '🐱', text: 'When the teacher says "quick quiz" 🙀 (cat meme)' },
            { id: 'street', icon: '🏠', text: 'Our new house! 🔑 (the street sign is in the photo)', clue: 'Home', reveals: 'Her street', edit: 'Post a photo with no street sign or house number', why: 'The street sign in the photo shows where she lives.' },
            { id: 'netball', icon: '🏐', text: 'Netball every Tuesday 5 pm at the Kingston courts, come watch!', clue: 'Routine', reveals: 'Kingston courts, Tuesdays at 5 pm', edit: 'Post about the game afterwards, with no time or place', why: 'A regular time and place tells a stranger where she will be and when.' },
            { id: 'song', icon: '🎵', text: 'This song is stuck in my head' },
          ],
        },
        {
          name: 'Max', handle: 'maxplays_44',
          intro: 'Max, a fictional student, uses the same username on every app. Click every post that gives away something a stranger could use.',
          posts: [
            { id: 'job', icon: '🍕', text: 'First shift at Bayside Pizza tonight! Working Fridays and Saturdays now 💪', clue: 'Workplace and shifts', reveals: 'Bayside Pizza, Friday and Saturday nights', edit: 'Say "started a new job!" without the name or shifts', why: 'The workplace and shifts tell a stranger where he will be every weekend.' },
            { id: 'dog', icon: '🐶', text: 'Look at this sleepy boy 😴' },
            { id: 'bus', icon: '🚌', text: 'The 828 bus home is late AGAIN 🙄', clue: 'Route home', reveals: 'Catches the 828 bus home', edit: 'Complain about the bus without the route number', why: 'The bus route narrows down where he lives and how he gets there.' },
            { id: 'holiday', icon: '✈️', text: 'Off to Queensland for two weeks!! House is empty, see ya 👋', clue: 'When home is empty', reveals: 'Nobody home for the next two weeks', mustDelete: true, edit: 'Remove "house is empty"', why: 'Telling everyone the house is empty is an invitation to burglars. Post holiday photos when you get back.' },
            { id: 'quiz', icon: '📝', text: 'Got 8/10 on the maths quiz, let\'s gooo' },
            { id: 'user', icon: '🎮', text: 'Add me on every game, I\'m maxplays_44 everywhere', clue: 'Linked accounts', reveals: 'All his accounts, linked by one username', edit: 'Use different usernames on different apps', why: 'One username everywhere lets a stranger join up everything he posts on every app.' },
          ],
        },
        {
          name: 'Priya', handle: 'priya.swims',
          intro: 'Priya, a fictional student, posts a lot of photos. Click every post that gives away something a stranger could use.',
          posts: [
            { id: 'permit', icon: '🪪', text: 'GOT MY LEARNER\'S PERMIT!! 📸 (photo of the card)', clue: 'Full name, date of birth and address', reveals: 'Everything printed on her permit', mustDelete: true, edit: 'Blur her name', why: 'An ID card shows full name, date of birth, address and card number: enough to steal her identity. Never post ID, even partly blurred.' },
            { id: 'cake', icon: '🧁', text: 'Made cupcakes, they\'re a bit flat 😂' },
            { id: 'swim', icon: '🏊', text: 'Swim squad 6 am Mon, Wed and Fri at the aquatic centre, so tired 😴', clue: 'Routine', reveals: 'Aquatic centre, 6 am Monday, Wednesday and Friday', edit: 'Say "early swim training again" with no days or place', why: 'A regular early-morning routine at a named place tells a stranger exactly where and when to find her.' },
            { id: 'live', icon: '📍', text: 'At Lakeside Park right now! (live location on)', clue: 'Where she is right now', reveals: 'Her live location', edit: 'Post after she has left, with location off', why: 'Live location tells anyone exactly where she is at this moment.' },
            { id: 'rain', icon: '🌧️', text: 'Rain again. Of course.' },
            { id: 'book', icon: '📚', text: 'Just finished this book and I\'m not okay 😭' },
          ],
        },
      ],
      teacher: 'Pairs work through three fictional students. Round 1: Jess (school, birthday, home, routine). Round 2: Max (workplace, bus route, empty house, one username everywhere). Round 3: Priya (ID card, routine, live location). Holiday and ID posts must be deleted, not edited. Debrief: no single post is the problem, it is what they add up to. Paper alternative: the printed cyber-sharing cards.',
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
