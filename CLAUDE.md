@AGENTS.md

# Personal portfolio

Aliasgar's portfolio for hiring managers. Basketball themed: the court is an interactive place,
and different spots on it lead to About me, Research, Experience, Projects, Contact and Resume.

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
  adding or renaming a section means a new render. Aliasgar had the Personal locker removed: About me covers it.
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

- The whole site is one scroll (`.roll` in `intro.tsx`): the play, the page about Aliasgar, the shot,
  the block, Research and Experience, then the fast break and the dunk. `show(at)` turns a scroll position into a moment, forwards or backwards. After the tap
  nothing on the court moves unless someone scrolls. `PACE` in `play.ts` sets pixels per second of play.
- The play is one long baked take with everyone in it: a Hammer set (02 drives baseline, kicks to the near
  corner), the catch, the corner three in first person, the inbound, 34 pulling up, the block, and
  02 scooping the loose ball, running the floor and dunking it through his own eyes. It stops at `LAST`,
  hanging on the ring, where Projects will take over.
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
- The address changes to `/about` and back as the scroll passes.
- "Skip play", the lockers, "Back to court" and the browser's back button jump with a short blackout.
- `HOLDS` in `play.ts` lists the moments where a page takes over. Each one goes black, shows the full page, and
  the play carries on, all on the same scroll. To add a page: a hold, an entry in `PAGES` and `PLACES` in
  `intro.tsx`, a route, and its locker in `lockers.tsx`.
- The block has to hit hard: both hands meet on the ball, everything nearly stops (`swat` to `leave`), light and sweat
  fly (`impact.tsx`), the camera is knocked about (`jolt`), and the ball comes straight at the lens and breaks it
  (`crack.tsx`). The lens lies on the floor, so that is the ball's first touch of the ground (`lens`). The ball's path was
  made for that exact spot (`floorcam` in `play.json`), so never move `FLOOR` by hand.
- Dribbling hands ride the ball up, push it down with the whole arm, snap the wrist and come back up to meet it. He
  noticed at once when they stayed still. 02 opens his hips and runs beside his man on defence. He must never spin round.
- The dunk: the camera comes up beside his right shoulder, then sideways into his head (`hisAt`), so it never passes
  through his body. His head is hidden only while the camera is inside it.
- Agreed: full pages, never small panels over the court. One "Back to court" button, top right.

## About the player

- Aliasgar is number 02, SAKARWALA, in dark royal blue, white and clay. His face, hair and skin tone
  are placeholders until he describes himself.
- Agreed: no plain web buttons and no loading bars; things look like they belong in the arena.
- Agreed: no job line under the name, no replay button.
- Agreed for later: sounds, scoreboard, time-of-day lighting, then shootaround mode.

## The About page (`src/components/about/`)

- One pinned screen that tells his story and plays itself. Everything is timed in seconds of story in `story.ts`:
  each line stays up for as long as it takes to read (`WORDS` a second), and pictures wait for their line (`cue`).
  Never time anything by hand. He tried 1:45 for the whole page (too fast), 3:20 (too slow) and 2:40 (a bit slow),
  so it sits at about 2:20. Each Kelowna photo must stop and hang still before the next. `PER` is how much scrolling a second takes. Scrolling moves the same clock, so every part must look right at any time in any order.
- The visitor always wins: scrolling down hurries it and it carries on after, scrolling up pauses it, and there is
  a Pause plate, Space, and Play. It stops at `HOLD` and leaves the shot to them.
- The words are one running text down the left (top on phones), like a song's lyrics. They are Aliasgar's own.
  Fix spelling and grammar only, keep his jokes, and never add facts he has not given.
- Pictures always go in the same place, and parts always change with the same plain fade. He finds extra
  transitions annoying. Photos are shown as normal photos, never stretched across the whole screen: most are about
  1250px wide and go blurry.
- `Layer` in `layer.tsx` is one part. Its paint function writes straight to the page, never to React state. Inside a
  layer use `visibility: inherit`, not `visible`, or it shows through when the layer is hidden.
- Opened from the quick menu the page stands alone (`alone`): no Back to court, no court before or after it, and
  a Quick menu plate instead. From the play it has Back to court and leads into the shot.
- With reduced motion nothing plays: each part shows its finished picture with its words below (`[data-still]`).
- Photos: originals go in `about-photos/`, which git ignores because phones save the location inside them.
  Site copies are in `public/about/`, cropped, converted to sRGB, with no hidden data.
- The friends photo in `newyork` is cropped above the knees at Aliasgar's request. Keep feet out of it.
- The chess finish is a real mate: Nf7 with the black king on h8, rook g8, pawns g7 and h7.
- The internship line belongs on the Contact page, which is not built yet.

## Research and Experience (`src/components/work/`)

- One page with two rooms and two addresses. Research is a dark film room: one long chalkboard in a projector's
  light, with real basketball sets drawn beside each project. Then the ball comes up through it, the view follows it
  to the roof, and Experience is bright and warm, with a felt banner for each job. No blue room here: that is About.
- `plan.ts` has all the words and works out all the timing from them. Everything in it is a placeholder until
  Aliasgar sends his own. Add or remove entries freely, and never invent any.
- Opened from their own lockers, each room stands alone, like About.
- `story/player.tsx` is the engine every self-playing page runs on (About too): one clock in seconds of story, the
  Pause plate, wheel, touch and keys, the ball, and the dark at both ends.
- Chalk is drawn live on one canvas (`chalk.ts`). The felt, the steel and the board are pictures in `public/work/`.
