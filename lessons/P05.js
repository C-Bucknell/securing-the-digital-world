// Lesson 5 – Networks and packets.
// One file per lesson. Screens run in order, in teacher-led, self-paced and projector modes.
//   [[word]]  = a red note word (matches a blank in the OneNote framework)
//   note      = the OneNote section the screen's red words belong to (N1, N2 …)
//   teacher   = notes shown only on the teacher's screen
// Answer keys are NOT in this file: they live in the database (lessonKeys/P05), readable by teachers only.
// The local copy is keys/lesson-keys.json, which is never published.

export default {
  id: 'P05',
  title: 'Networks and packets',
  notes: {
    N1: 'What is a network?',
    N2: 'Bandwidth and latency',
    N3: 'Data travels in packets',
    N4: 'When packets go missing: TCP',
  },
  screens: [
    {
      id: 'brief', type: 'slide', title: 'Mission briefing',
      body: `<div class="cols"><div><h3>Today we will</h3><ul>
        <li>describe LAN, WAN and WPAN networks</li>
        <li>compare bandwidth, latency and reliability</li>
        <li>explain how packets travel, and how TCP fixes lost packets</li>
        <li>see why anyone on the path can read a plaintext packet</li></ul></div>
        <div><h3>I can…</h3><ul>
        <li>choose the best network connection for a task and say why</li>
        <li>rebuild a message from packets and list the ACKs</li>
        <li>explain why a lost packet is resent</li></ul></div></div>`,
      teacher: 'Students open OneNote, write the date and the heading "Networks and packets".',
    },
    {
      id: 'tps-path', type: 'tps', title: 'Think · Pair · Share', group: 'Pairs', minutes: 4,
      prompt: 'Your message goes from Cranbourne to a server in Sydney. Who or what could see it on the way?',
      teacher: 'Think on your own (1 min), pair and agree on one answer (2 min), then spotlight two or three pair answers on the board.',
    },
    {
      id: 'network', type: 'slide', title: 'What is a network?', note: 'N1',
      body: `<p>A [[network]] is two or more devices connected to share data.</p>
        <div class="cards3">
          <div><h3>[[LAN]]</h3><p><b>Local area network</b></p><p>A home or a school. Devices close together on one network.</p></div>
          <div><h3>[[WAN]]</h3><p><b>Wide area network</b></p><p>Across cities and countries. The [[internet]] is the largest WAN.</p></div>
          <div><h3>[[WPAN]]</h3><p><b>Wireless personal area network</b></p><p>A few metres – [[Bluetooth]] earbuds, a smartwatch and a phone.</p></div>
        </div>`,
    },
    {
      id: 'qc-wpan', type: 'quick', title: 'Quick check',
      question: 'Which type of network is a Bluetooth smartwatch connected to?',
      options: ['LAN', 'WPAN', 'WAN', "It isn't on a network"],
    },
    {
      id: 'sort-net', type: 'sort', title: 'LAN, WAN or WPAN?', group: 'Pairs', minutes: 4,
      instructions: 'Put each example into the right type of network, then lock in your answer.',
      buckets: ['LAN – local area network', 'WAN – wide area network', 'WPAN – wireless personal area network'],
      items: ['Bluetooth earbuds', 'The internet', 'School computer lab', 'Home Wi-Fi', "A bank's network across Australia",
        'Smartwatch and phone', 'Wireless mouse', 'Printer shared in the library'],
    },
    {
      id: 'bandwidth', type: 'slide', title: 'Bandwidth and latency', note: 'N2',
      body: `<div class="cards2">
        <div><h3>[[Bandwidth]]</h3><p>How much data can travel each second.</p><p>Measured in [[Mbps]] (megabits per second).</p>
          <p class="muted">Matters most for: streaming and big downloads.</p></div>
        <div><h3>[[Latency]] (ping)</h3><p>The delay before data arrives.</p><p>Measured in [[milliseconds]] (ms).</p>
          <p class="muted">Matters most for: online gaming and video calls.</p></div></div>`,
    },
    {
      id: 'compare', type: 'slide', title: 'Wired vs Wi-Fi vs mobile', note: 'N2',
      body: `<table class="lesson-table">
        <tr><th></th><th>Wired (Ethernet)</th><th>Wi-Fi</th><th>Mobile (4G/5G)</th></tr>
        <tr><th>Bandwidth</th><td>[[Highest]]</td><td>High</td><td>[[Varies with signal]]</td></tr>
        <tr><th>Latency</th><td>[[Lowest]]</td><td>Low–medium</td><td>Medium–high</td></tr>
        <tr><th>Reliability</th><td>Very reliable</td><td>[[Walls and interference]]</td><td>Depends on coverage</td></tr>
        <tr><th>Eavesdropping</th><td>Needs access to the cable</td><td>[[Signal in the air – must be encrypted]]</td><td>In the air – encrypted by the carrier</td></tr>
      </table>`,
    },
    {
      id: 'speed-test', type: 'reveal', title: 'Speed Test Showdown', group: 'Teacher demo', minutes: 3,
      intro: 'Your teacher runs a speed test on a wired PC, the school Wi-Fi and a phone hotspot. Fill in the table in your OneNote, then reveal each card.',
      cards: [
        { front: 'Which connection wins for online gaming?', back: 'The one with the lowest ping (latency) – usually the wired PC.' },
        { front: 'Which connection wins for streaming in 4K?', back: 'The one with the highest download bandwidth – usually wired, or good school Wi-Fi.' },
        { front: 'Why might the phone hotspot be slowest?', back: 'Mobile signal varies with coverage, walls and how many people share the tower.' },
      ],
      teacher: 'Run a speed test (e.g. fast.com or speedtest.net) on each connection and write the results on the board.',
    },
    {
      id: 'path-connection', type: 'path', title: 'Choose a path', group: 'Pairs', minutes: 3,
      start: 'start',
      nodes: {
        start: { text: "You're running an online gaming tournament in your lounge room. The Wi-Fi router is two rooms away. How will you connect the console?",
          choices: [{ label: 'Run an Ethernet cable to the router', to: 'cable' }, { label: 'Use the Wi-Fi through two walls', to: 'wifi' }, { label: "Use your phone's hotspot", to: 'hotspot' }] },
        cable: { end: 'good', text: 'Wired gives the lowest latency and is very reliable. Ping stays around 10 ms and nobody lags out. Good choice for gaming.' },
        wifi: { text: 'Walls and interference push your ping from 15 ms up to 90 ms, with lag spikes in the final. What now?',
          choices: [{ label: 'Move the console into the same room as the router', to: 'move' }, { label: 'Keep going and hope for the best', to: 'hope' }] },
        move: { end: 'ok', text: 'Fewer walls means less interference: ping drops to about 20 ms. Better – but a cable would still win.' },
        hope: { end: 'bad', text: 'The lag spikes continue and two players drop out. Wi-Fi through walls is a poor choice when latency matters.' },
        hotspot: { end: 'bad', text: 'Mobile latency is medium–high and depends on coverage. Ping jumps around 60–120 ms, and the tournament uses up your data allowance.' },
      },
    },
    {
      id: 'packets', type: 'slide', title: 'Data travels in packets', note: 'N3',
      body: `<p>Data is split into small numbered pieces called [[packets]].</p>
        <p>Each packet has a [[header]] (source address, destination address, packet number) and a [[payload]] – a small piece of the message.</p>
        <p>[[Routers]] forward packets towards their destination. Packets can take different routes and arrive out of order; the receiver uses the packet numbers to put them back together.</p>
        <p class="muted">Small pieces mean only a lost piece needs resending – and many messages can share the network at once.</p>
        <figure class="diagram"><img src="assets/diagrams/packets-1-start.png" width="1200" height="470" alt="Diagram: the sender has packets 1 to 4 ready to send through routers A to D" loading="lazy"></figure>
        <figure class="diagram"><img src="assets/diagrams/packets-2-moving.png" width="1200" height="470" alt="Diagram: packets 1 to 4 moving through the network on different routes, packet 4 ahead of packet 1" loading="lazy"></figure>`,
    },
    {
      id: 'sim-journey', type: 'sim', sim: 'packets', title: 'Packet journey',
      intro: 'Type a short message and send it. Watch how it is split into packets, takes different routes and arrives out of order. Then tick "Busy router" and send again.',
    },
    {
      id: 'tcp', type: 'slide', title: 'When packets go missing: TCP', note: 'N4',
      body: `<ol class="steps">
          <li>The sender sends packets 1–4.</li>
          <li>A busy router drops packet 3.</li>
          <li>The receiver sends ACK 1, ACK 2 and ACK 4.</li>
          <li>No ACK for packet 3, so the sender resends it.</li></ol>
        <div class="cards3">
          <div><h3>[[TCP]]</h3><p>Transmission Control Protocol</p></div>
          <div><h3>[[ACK]]</h3><p>Acknowledgement – "got it!"</p></div>
          <div><h3>[[Resend]]</h3><p>No ACK = send it again.</p></div></div>
        <figure class="diagram"><img src="assets/diagrams/packets-3-dropped.png" width="1200" height="470" alt="Diagram: busy router D drops packet 3 while packets 1, 2 and 4 reach the receiver" loading="lazy"></figure>
        <figure class="diagram"><img src="assets/diagrams/packets-4-arrived.png" width="1200" height="470" alt="Diagram: the receiver has packets 1, 2 and 4, sends ACKs for them, and the sender resends packet 3" loading="lazy"></figure>`,
    },
    {
      id: 'order-tcp', type: 'order', title: 'Put it in order', group: 'Pairs', minutes: 3,
      instructions: 'Put the steps of sending a message with TCP in the right order.',
      items: ['The receiver sends ACK 1, ACK 2 and ACK 4', 'The sender splits the message into packets 1–4',
        'The sender resends packet 3', 'A busy router drops packet 3', 'The sender notices there is no ACK for packet 3'],
    },
    {
      id: 'qc-ack', type: 'quick', title: 'Quick check',
      question: 'The sender sends packets 1–5. A router drops packet 2. Which ACKs does the receiver send?',
      options: ['ACK 1, 2, 3, 4 and 5', 'ACK 1, 3, 4 and 5', 'ACK 2 only', 'No ACKs until every packet arrives'],
    },
    {
      id: 'pp-r1', type: 'game', game: 'packet-puzzle', title: 'Packet Puzzle Live – Round 1', group: 'On your own', minutes: 6,
      steps: ['Open the game – your alias is filled in for you. Everyone plays on their own device.',
        'Watch the network: packets take different routes and some get dropped.',
        'Click each packet that arrives, then click its numbered slot.',
        'When the network is quiet, send ACKs for the packets that arrived.',
        'Request a resend for the missing packets, then finish the message.'],
      watch: 'ACK a packet that never arrived and the sender will never resend it!',
      teacher: 'Start the game from this screen, then click Start Round 1 on the game dashboard.',
    },
    {
      id: 'rot13', type: 'sim', sim: 'caesar', shift: 13, fixed: true, title: 'ROT13 – a Caesar shift of 13',
      intro: 'You met the Caesar cipher in Lesson 3. ROT13 is a Caesar shift of 13. Because the alphabet has 26 letters, doing ROT13 twice gives back the original message.',
      task: { prompt: 'Decode this packet: CNPXRG' },
      teacher: 'No new teaching – a reminder before Round 2, where some packets arrive in ROT13.',
    },
    {
      id: 'pp-r2', type: 'game', game: 'packet-puzzle', title: 'Packet Puzzle Live – Rounds 2 and 3', group: 'On your own', minutes: 12,
      steps: ['Round 2, Part A: you are a router – which intercepted packets can you read?',
        'Round 2, Part B: rebuild your message. The red packets are in ROT13 – decode them with the table.',
        'Answer: would you send a credit card number in the readable packets?',
        'Round 3: send a short message to your partner. Choose whether to encrypt it with ROT13.'],
      watch: 'Every router a packet passes through could copy it. Plaintext = anyone on the path can read it.',
      teacher: 'Click Start Round 2, then Round 3, on the game dashboard. Use the Router view to show the class what a router sees.',
    },
    {
      id: 'spot-cafe', type: 'spot', title: 'Spot it: who can read it?', group: 'Pairs', minutes: 3,
      instructions: 'You send a message in plaintext from your laptop at a café to a website. Click every place where someone could read it on the way.',
      scene: 'cafe',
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
      teacher: 'The server is the intended receiver, so it is meant to read the message. Next lesson: HTTPS encrypts the whole path.',
    },
    {
      id: 'notes-check', type: 'notes', title: 'Notes check',
      instructions: 'Fill the blanks from your OneNote notes.',
      blanks: [
        { tag: 'N1', text: 'The ___ is the largest WAN.' },
        { tag: 'N2', text: '___ is the delay before data arrives, measured in milliseconds.' },
        { tag: 'N3', text: 'Each packet has a ___ (addresses and packet number) and a payload.' },
        { tag: 'N3', text: '___ forward packets towards their destination.' },
        { tag: 'N4', text: 'TCP makes the receiver send an ___ for each packet that arrives.' },
      ],
    },
    {
      id: 'exit', type: 'exit', title: 'Exit ticket',
      prompts: ['Name two things in a packet header.', 'Why does TCP need ACKs?', 'Which connection would you choose for online gaming at home, and why?'],
      teacher: 'Remind students: next lesson is Securing data in transit – HTTPS and XOR.',
    },
  ],
};
