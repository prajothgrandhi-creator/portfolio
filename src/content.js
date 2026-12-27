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
    summary: "Cake, sorted. Pick one, add a message and track it all the way home.",
    detail: "I built this online cake shop front to back: the pages, the server, accounts, cart, checkout, delivery times and order tracking. It's a demo, so sadly, no real cakes.",
    stack: ['React', 'Node.js', 'Express', 'MongoDB'], url: 'https://oven-to-home.vercel.app',
  },
  {
    id: 'rocket', title: 'FindIt', year: '',
    summary: 'Lost something on campus? Post it, search for it, get it back.',
    detail: 'A lost and found site for my campus. Spotted your item? Send a private claim. The reports in this demo are made up.',
    stack: ['Next.js', 'TypeScript', 'MySQL', 'MongoDB'], url: 'https://findit-lost-found-demo.vercel.app',
  },
  {
    id: 'observatory', title: 'SyncAI', year: '',
    summary: 'A calendar you can chat with. Tell it your plans in plain words.',
    detail: 'The AI assistant checks your day and always asks before it adds anything. Your Google Calendar can join in too.',
    stack: ['React', 'Node.js', 'Express', 'Python', 'LangGraph', 'MongoDB'], url: 'https://syncai-scheduler.vercel.app',
  },
];

// The eight stops around the planet, in driving order.
// `id` picks the 3D landmark; `text` is what appears in the sky.
export const stops = [
  { id: 'home', label: 'Home', text: `Hi, I'm ${me.name}. This planet is my portfolio.` },
  { id: 'school', label: 'School', text: 'Studying Computer Science and Engineering at PES University, 2024–2028. Curious since day one.' },
  { id: 'workshop', label: 'Workshop', text: "Work in progress: me. Now learning DSA in Java, backend development and Generative AI." },
  { id: 'arcade', label: 'Project 1', project: 0 },
  { id: 'rocket', label: 'Project 2', project: 1 },
  { id: 'observatory', label: 'Project 3', project: 2 },
  { id: 'camp', label: 'Off the clock', text: "My other keyboard is a badminton racket. When I'm not playing, I'm dancing or working out." },
  { id: 'mailbox', label: 'Contact', text: "You've seen my world. Now tell me about yours.", contact: true },
];
