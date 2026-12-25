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
- In development, set `introClock.count`, `.play`, `.since`, `.lit` or `.game` in the browser console to
  jump to a moment.

## The possession (`play.ts`, `play.json`, `public/intro/play.glb`)

- The whole site is one scroll (`.roll` in `intro.tsx`): the play, the page about Aliasgar, the shot and
  the next play. `show(at)` turns a scroll position into a moment, forwards or backwards. After the tap
  nothing on the court moves unless someone scrolls. `PACE` in `play.ts` sets pixels per second of play.
- The play is one long baked take with everyone in it: a Hammer set (02 drives baseline, kicks to the near
  corner), the catch, the corner three in first person, the inbound, and 02 guarding the ball.
- `play.glb` has the movement, `play.json` the ball, the shooter's eyes, finger shapes and marks. They
  are made together, so replace both or neither. The camera is written by hand in `play.ts`.
- Movement is recorded basketball (CMU subjects 6, 9, 16, 102) matched to each route, with planted feet
  and hands placed on the ball.
- Hands and ball: arms are cleared of the ball when the play is baked, and `touch` in `fingers.ts` stops
  every finger at its surface live. The ball never passes through a hand; keep it that way.
- The catch is the moment people look at closest. Hands are up and open early, close as the ball lands
  (`catch`), give a little and hold it (`hold`). He keeps both hands on it until the shot. The ball's path
  must stay inside his reach, or the arms lock and the ball floats off the fingers.
- Handoff: he carries the ball up to his own eyes (`clock.close`, movement `bring_b2`) while its shadow closes to black. The
  path in `ball.tsx` and the one baked by `bring` must match. The
  court is pinned above the page and drops behind it only when both are completely black, so the swap is
  never seen. The page's ball then rolls in and lights the name. The end of the page is the reverse.
- In `src/components/about/`, any section can hold a `data-ball` place for the ball. Everything there is
  worked out from the scroll position too. The address changes to `/about` and back as it scrolls past.
- "Skip play", the lockers, "Back to court" and the browser's back button jump with a short blackout.
- The next sections should work the same way: a pass, black, a full page, black, then the
  play carries on, all on the same scroll.
- The About page is temporary. Dashed boxes mark where Aliasgar's own words go.
- Agreed: full pages, never small panels over the court. One "Back to court" button, top right.

## About the player

- Aliasgar is number 02, SAKARWALA, in dark royal blue, white and clay. His face, hair and skin tone
  are placeholders until he describes himself.
- Agreed: no plain web buttons and no loading bars; things look like they belong in the arena.
- Agreed: no job line under the name, no replay button.
- Agreed for later: sounds, scoreboard, time-of-day lighting, then shootaround mode.
