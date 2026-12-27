// Everything personal lives in this file. Change the text here and both pages update.
// Anything in [square brackets] is a placeholder waiting for the real thing.

export const me = {
  name: 'Krishna Prajoth',
  role: 'Aspiring Software Engineer, Frontend and Backend Developer',
  intro: "I'm a Computer Science student who loves building software that solves real-world problems, from frontend and backend development to emerging AI.",
  about: "I'm studying Computer Science and Engineering at PES University. I enjoy frontend and backend development, data structures and algorithms, and exploring emerging AI. I'm constantly learning and building projects.",
  email: '', // add a public email here and its button appears at the mailbox
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/prajoth-grandhi-1967b2380/' },
    { label: 'GitHub', url: 'https://github.com/prajothgrandhi-creator' },
  ],
  skills: ['Frontend development', 'Backend development', 'Data structures and algorithms in Java', 'Generative AI'],
};

export const projects = [
  {
    id: 'arcade', title: 'Oven to Home', year: '',
    summary: "An online cake shop. Pick a cake, add a message, choose a delivery time, then track your order.",
    detail: "I built the shop pages and the server behind them, with accounts, a cart, checkout and order tracking. It's a demo, so no real cakes are delivered.",
    stack: ['React', 'Node.js', 'Express', 'MongoDB'], url: 'https://oven-to-home.vercel.app',
  },
  {
    id: 'rocket', title: 'FindIt', year: '',
    summary: 'A lost and found site for my campus. Report something you lost or found, and search the reports.',
    detail: 'When you spot your item, you send a private claim to get it back. The reports in this demo are made up.',
    stack: ['Next.js', 'TypeScript', 'MySQL', 'MongoDB'], url: 'https://findit-lost-found-demo.vercel.app',
  },
  {
    id: 'observatory', title: 'SyncAI', year: '',
    summary: 'A calendar with an AI assistant. Tell it what you need in plain words.',
    detail: 'It checks your day and asks before it adds anything. You can also connect your Google Calendar.',
    stack: ['React', 'Node.js', 'Express', 'Python', 'LangGraph', 'MongoDB'], url: 'https://syncai-scheduler.vercel.app',
  },
];

// The eight stops around the planet, in driving order.
// `id` picks the 3D landmark; `text` is what appears in the sky.
export const stops = [
  { id: 'home', label: 'Home', text: `Hi, I'm ${me.name}. Welcome to my planet.` },
  { id: 'school', label: 'School', text: 'I study Computer Science and Engineering at PES University, 2024–2028.' },
  { id: 'workshop', label: 'Workshop', text: "Right now I'm learning DSA in Java, backend development and Generative AI." },
  { id: 'arcade', label: 'Project 1', project: 0 },
  { id: 'rocket', label: 'Project 2', project: 1 },
  { id: 'observatory', label: 'Project 3', project: 2 },
  { id: 'camp', label: 'Off the clock', text: 'Away from the screen, I am usually dancing, playing badminton or working out. I also love cultural events, exploring new technology and building creative projects.' },
  { id: 'mailbox', label: 'Contact', text: 'You made it all the way round. Say hello?', contact: true },
];
