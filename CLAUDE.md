@AGENTS.md

# Personal portfolio

Aliasgar's portfolio for hiring managers. Basketball themed: the court is an interactive place,
and different spots on it lead to pages such as personal and projects.

## Ground rules

- Resume, GitHub and top projects stay one click from the first screen.
- Every page has its own URL and works by keyboard, on phones and with reduced motion.
- Never invent facts, numbers or projects. Ask Aliasgar.
- No team logos, league marks or real players.

## Which skill does what

Load only the one that fits the task. When they disagree, the order below wins.

1. `design-taste-frontend`: overall art direction. `taste-copywriting`: the words.
2. `3dviz-pro-max`: court, ball, hoop, lighting and camera.
3. `emil-design-eng`, `animate`, `choreograph`, `gestures`: interface motion.
   `review-animations` and `animation-performance`: checking it.
4. `ui-ux-pro-max`: lookups for UX, accessibility and Next.js patterns.
5. `/web-interface-guidelines <file>`: review of each finished page.
6. Strix skills: security check of this site only, before launch. Needs Docker and a paid model key,
   so ask first.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS 4, React Three Fiber, drei, GSAP.

## The opener (`src/components/intro/`)

- `timeline.ts` holds every beat: countdown, walk-up, crouch, toss, letters going dark, tap, freeze.
- `intro.tsx` is the page: buttons, timer, loading picture. `scene.tsx` is the clock and camera.
- `sign.tsx` is the bulb sign (letters in `public/intro/sign.glb`, bulb positions in `sign.json`).
  `sign-wide.webp` and `sign-tall.webp` are pictures of it for the loading moment. If the sign or the
  countdown camera changes, those pictures must be captured again.
- `lockers.tsx` is the quick menu. The nameplates are part of the picture `lockers-on/off.webp`, so
  adding or renaming a section means a new render.
- `buttons.tsx` holds every button: the Tip off board (shot clock drawn live, bulbs light with the same
  count) and the walnut nameplates. Their lettering is part of `public/intro/btn-*.webp`, so new wording
  means a new render. New buttons should use the same materials.
- `fingers.ts` poses every hand live; the recorded movements have no fingers. Each player has their own
  crouch (`down_*` and `stance_*` in `moves.glb`) and hand poses, so no two match.
- `arena.tsx`, `players.tsx`, `ball.tsx` draw the rest. `ballAt` must match the referee's hands in
  the `refToss` movement and number 02's reach in `jumpA`.
- In development, set `introClock.count`, `.play`, `.since` or `.lit` in the browser console to jump
  to a moment.
- Aliasgar is number 02, SAKARWALA, in dark royal blue, white and clay. His face, hair and skin tone
  are placeholders until he describes himself.
- Agreed: no plain web buttons and no loading bars; things look like they belong in the arena.
- Agreed: no job line under the name, no replay button.
- Agreed for later: sounds, scoreboard, time-of-day lighting, then shootaround mode.
