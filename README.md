# Aliasgar Sakarwala: portfolio

A basketball themed portfolio. The site opens on a dark arena: the players walk out to centre court,
the shot clock runs down, the referee tosses the ball, and the lights come on at the tip.

The whole site plays by itself, and scrolling takes over, forwards and backwards: number 02 drives and passes to you in the corner, the
ball closes to black and lights up the page about me, which plays by itself. Keep scrolling after it and
you take the three in first person. On the next play number 02 blocks a shot, the ball breaks the
camera, and it opens Research and then Experience. After those he runs the floor and dunks it, through his eyes,
and a camera flash freezes the arena for a flight through five projects.

The opener, the quick menu and the about page are built. Research is a living research
paper, and Experience is a living résumé under it. Projects are inside the frozen arena. Contact and the resume download are in progress.

## Run it

Needs Node 22 (see `.nvmrc`).

```sh
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Local site that updates as you edit |
| `npm run build` | Production build |
| `npm start` | Serves the production build |
| `npm run lint` | Code check |

## Built with

Next.js, React, TypeScript, Tailwind CSS, Three.js with React Three Fiber, and GSAP.

## Where things are

- `src/app/`: the page, global styles and tab icon
- `src/components/intro/`: the opener, the play, quick menu and buttons
- `src/components/about/`: the page about me
- `src/components/work/`: Research and Experience. All their words are in `plan.ts`
- `src/components/projects/`: the frozen arena and the five projects. Their words are in `plan.ts`
- `src/components/story/`: what makes the full pages play by themselves
- `public/intro/`: 3D models, movements and pictures
- `public/about/`: photos for the about page, with location data removed
- `scripts/install-skills.sh`: reinstalls the design skills Claude uses on this project

Without WebGL, visitors still get the name and the quick menu. With reduced motion turned on, the
countdown does not run.

Third-party work is listed in [CREDITS.md](CREDITS.md).
