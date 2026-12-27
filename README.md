# Krishna Prajoth | Portfolio

**Live: [krishna-prajoth.vercel.app](https://krishna-prajoth.vercel.app)**

My personal portfolio: a single page drawn live with Three.js and custom shaders, plus a separate [3D world](https://krishna-prajoth.vercel.app/world.html) you can drive around in a small van.

![Landing page](docs/home.jpg)

## What's inside

- **Four looks:** Cream café (the first one you see), Crimson fog, Ember and Deep space. The new colour spreads from the button you press, and the site remembers your choice.
- **One continuous scene:** drifting fog, light on the portrait, a slowly turning moon for my education, balls you can push around for my tech stack, and a door that opens onto the 3D world.
- **Works without 3D:** if a browser can't start WebGL, visitors get ready-made pictures of the same scenes, and everything else still works.
- **Fits every screen:** checked from 320 px phones to 1920 px screens.
- **Contact form** through Web3Forms.

![The three dark looks](docs/colours.jpg)

## Built with

JavaScript, [Three.js](https://threejs.org), GLSL shaders, [Lenis](https://github.com/darkroomengineering/lenis) for smooth scrolling, and [Vite](https://vite.dev). No UI framework. Hosted on Vercel.

## Run it

```bash
npm install
npm run dev
```

`npm run build` makes the finished site in `dist/`.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `src/landing.js`, `src/landing.css` | The portfolio page and its main scene |
| `src/theme.js` | The four looks |
| `src/balls.js`, `src/door.js`, `src/contact.js` | Tech stack, door and contact section |
| `src/still.js`, `src/world-still.js` | What visitors see when 3D isn't available |
| `world.html`, `src/world.js`, `src/planet.js` | The 3D world ([also on its own here](https://github.com/prajothgrandhi-creator/3d-portfolio)) |
| `src/content.js` | The words and links in the 3D world |

## Projects shown

- [SyncAI](https://github.com/prajothgrandhi-creator/syncai) ([live](https://syncai-scheduler.vercel.app))
- [FindIt](https://github.com/prajothgrandhi-creator/FindIt) ([live](https://findit-lost-found-demo.vercel.app))
- [Oven to Home](https://github.com/prajothgrandhi-creator/oven-to-home) ([live](https://oven-to-home.vercel.app))
