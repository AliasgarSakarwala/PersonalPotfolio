# Aliasgar Sakarwala: portfolio

A basketball themed portfolio. The site opens on a dark arena: the players walk out to centre court,
the shot clock runs down, the referee tosses the ball, and the lights come on at the tip.

Scrolling is the play, forwards and backwards: number 02 drives and passes to you in the corner, the
ball closes to black and lights up the page about me, which plays by itself. Keep scrolling after it and
you take the three in first person, and the game goes on.

The opener, the quick menu and the about page are built. The other sections (research,
experience, projects, contact, resume and personal) are in progress.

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
- `public/intro/`: 3D models, movements and pictures
- `public/about/`: photos for the about page, with location data removed
- `scripts/install-skills.sh`: reinstalls the design skills Claude uses on this project

Without WebGL, visitors still get the name and the quick menu. With reduced motion turned on, the
countdown does not run.

Third-party work is listed in [CREDITS.md](CREDITS.md).
