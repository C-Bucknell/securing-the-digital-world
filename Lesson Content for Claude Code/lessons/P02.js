// Lesson 2 – Spot the Scam. Mirrors the coverage of the Grok "Spot the Scam" lesson taught in 2026,
// with our own story, messages and wording (no Grok content is copied).

export default {
  id: 'P02',
  title: 'Spot the Scam',
  notes: {
    N1: 'Scams and phishing',
    N2: 'Red flags',
    N3: 'Checking the sender',
    N4: 'What to do with a scam message',
  },
  screens: [
    {
      id: 'story', type: 'slide', title: 'Two messages, one bad day',
      body: `<div class="cards2">
          <div><h3>Jess, 13</h3><p>An email: <b>"5,000 FREE GEMZ!!! Claim in the next hour!"</b> She clicks the link, types her game username and password… and her account is emptied.</p></div>
          <div><h3>Jess's dad</h3><p>A text: <b>"Your parcel is on hold. Pay the $2.95 fee within 2 hours: ozpost-fees.info"</b> He types his card details into the page.</p></div></div>
        <p>That night the bank statement shows: <b>OZPOST-FEES −$1,000</b>.</p>`,
      teacher: 'Students open OneNote, write the date and the heading "Spot the Scam". Tell the story, then move straight to the Think/Pair/Share.',
    },
    {
      id: 'tps-missed', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 4,
      prompt: 'What did Jess and her dad each miss? What should have made them stop and check?',
    },
    {
      id: 'scam', type: 'slide', title: 'Scams and phishing', note: 'N1',
      body: `<p>A [[scam]] is a trick to get money, information or access from someone. Scams arrive by email, text, social media, phone call – even in person.</p>
        <p>[[Phishing]] is a scam message designed to steal personal details such as passwords or bank details.</p>
        <p>Phishing is a kind of [[social engineering]]: tricking people rather than hacking the computer.</p>
        <h3>What can a scammer do with your details?</h3>
        <ul><li>Log in to your email, games, social media or bank account.</li><li>Pretend to be you to scam your friends.</li>
          <li>Take over your phone number, or buy things in your name.</li></ul>`,
    },
    {
      id: 'flags', type: 'slide', title: 'Red flags', note: 'N2',
      body: `<p>[[Red flags]] are warning signs that a message is probably a scam.</p>
        <div class="cards3">
          <div><h3>[[Too good to be true]]</h3><p>Free phones, prizes, game currency, easy money.</p></div>
          <div><h3>[[Unsolicited]]</h3><p>You didn't ask for it: a prize for a competition you never entered, a delivery you aren't expecting.</p></div>
          <div><h3>[[Under pressure]]</h3><p>"Act now", "within 24 hours", "only 3 left".</p></div>
          <div><h3>[[Untrusted source]]</h3><p>A sender you don't know, or a fake version of one you do.</p></div>
          <div><h3>[[Dodgy design]]</h3><p>Spelling mistakes, odd fonts, a blurry logo, strange layout.</p></div></div>`,
    },
    {
      id: 'inbox', type: 'spot', title: 'Inbox hunt', group: 'Pairs', minutes: 5,
      instructions: "Sam's inbox has ten emails. One is a scam. Click the scam.",
      spots: [
        { id: 'netball', label: 'Netball club: snack roster', x: 25, y: 10 },
        { id: 'library', label: 'Library: book due Friday', x: 75, y: 10 },
        { id: 'game', label: 'Game update: new levels this week', x: 25, y: 30 },
        { id: 'friend', label: 'Mia: beach tomorrow?', x: 75, y: 30 },
        { id: 'teacher', label: 'Mr Reid: history project due', x: 25, y: 50 },
        { id: 'prize', label: 'Mega Shopz: U WON A FREE PHONE!! 24hrs', x: 75, y: 50 },
        { id: 'bank', label: 'Your bank: new MFA option in the app', x: 25, y: 70 },
        { id: 'party', label: 'Ava: party invite', x: 75, y: 70 },
        { id: 'privacy', label: 'Game company: privacy policy update', x: 25, y: 90 },
        { id: 'aunt', label: 'Aunty Jen: photos from the weekend', x: 75, y: 90 },
      ],
      good: 'Found it!', bad: 'Not quite – the green one is the scam.',
      teacher: 'The prize email is unsolicited, too good to be true and puts you under pressure. Ask: why are the bank and game emails probably real? (They tell you to use the app, and ask for nothing.)',
    },
    {
      id: 'qc-flags', type: 'quick', title: 'Quick check',
      question: '"Congratulations! You won a free phone in our competition. Claim it in the next 24 hours." You never entered a competition. Which red flag does "you never entered" show?',
      options: ['Dodgy design', 'Unsolicited', 'Untrusted source', 'None – it is probably real'],
    },
    {
      id: 'sender', type: 'slide', title: 'Checking the sender', note: 'N3',
      body: `<p>Check the sender's real email address, not just the name shown.</p>
        <p>The part after the @ is the [[domain]]. A fake domain may have a [[spelling mistake]], an extra word or a different ending.</p>
        <table class="lesson-table">
          <tr><th>Name shown</th><th>Address</th><th>Real?</th></tr>
          <tr><td>Australia Post</td><td>noreply@auspost.com.au</td><td>Looks right</td></tr>
          <tr><td>Australia Post</td><td>fees@auspost-delivery.info</td><td>Fake – extra words, wrong ending</td></tr>
          <tr><td>Netflix</td><td>billing@netfliix.com</td><td>Fake – spelling mistake</td></tr></table>`,
    },
    {
      id: 'qc-domain', type: 'quick', title: 'Quick check',
      question: 'Which sender address is most likely fake?',
      options: ['info@redcross.org.au', 'donate@redcros.con', 'support@microsoft.com', 'news@abc.net.au'],
    },
    {
      id: 'sort-sms', type: 'sort', title: 'Phishing or not?', group: 'Pairs', minutes: 5,
      instructions: "Sort Sam's text messages into phishing and not phishing.",
      buckets: ['Phishing', 'Not phishing'],
      items: ['TicketZone: free concert tickets for our top fans, first 50 only! tiketzone.biz',
        "Daphne: hey it's me, new number – I'll message you after school",
        'GameHub: Someone is trying to log in!!! Log in NOW and change ur password: gamehub-secure.lol',
        'Harry (in your contacts): are you going to training this arvo?',
        '1,000 FREE COINS for your account – claim at this website NOW',
        'Mum (in your contacts): running 10 min late, wait at the library'],
      teacher: "Daphne's new number asks for nothing, so there are no red flags – but it's worth checking with her another way before sharing anything private.",
    },
    {
      id: 'spot-parcel', type: 'spot', title: 'Hold on: what gives it away?', group: 'Pairs', minutes: 5,
      instructions: "You aren't expecting a parcel. Click every red flag in this email.",
      spots: [
        { id: 'from', label: 'From: OzPost <paymnts@ozpost.con>', x: 30, y: 12 },
        { id: 'logo', label: 'Blurry, stretched logo', x: 75, y: 12 },
        { id: 'hello', label: 'Hello,', x: 20, y: 38 },
        { id: 'urgent', label: 'PAY WITHIN 12 HOURS OR YOUR PACKAGE WILL NOT BE DELIVERED', x: 55, y: 38 },
        { id: 'link', label: 'Pay here: https://ozpost.con/paynmets', x: 40, y: 64 },
        { id: 'footer', label: 'Thank you for using our service', x: 40, y: 88 },
      ],
      good: 'You found every red flag!', bad: 'Not quite – the green ones are the red flags.',
      teacher: 'The four red flags: the untrusted sender address, the dodgy logo, the pressure to pay within 12 hours, and the dodgy link. Never click a link in a message like this.',
    },
    {
      id: 'todo', type: 'slide', title: 'What to do with a scam message', note: 'N4',
      body: `<ol class="steps">
          <li>[[Don't click]] links or open attachments, and don't reply – even as a joke. A reply tells scammers your account is real.</li>
          <li>Never share passwords, codes or bank details.</li>
          <li>[[Tell a trusted adult]], and [[delete]] the message.</li>
          <li>[[Report]] it – to the platform, your school, or the Australian Government's [[Scamwatch]] website.</li></ol>
        <p class="muted">Not sure? Check with the person or company another way – call them or use their official app.</p>`,
    },
    {
      id: 'sort-do', type: 'sort', title: 'Do or don\'t?', group: 'On your own', minutes: 3,
      instructions: 'You receive a message you think is a scam. Sort each action.',
      buckets: ['Do', "Don't"],
      items: ['Report it on Scamwatch', 'Reply to tell them you know it is a scam', 'Delete it', 'Click the link to see if it is real',
        'Tell a trusted adult', 'Check with the company using its official app'],
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your notes.',
      blanks: [
        { tag: 'N1', text: '___ is a scam message designed to steal personal details.' },
        { tag: 'N2', text: 'A message about something you never asked for is ___.' },
        { tag: 'N3', text: 'The part of an email address after the @ is the ___.' },
        { tag: 'N4', text: 'You can report scams to the Australian Government website called ___.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['List three red flags that a message is a scam.', 'What should you do when you get a scam message?'],
    },
  ],
};
