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
  the court plays by itself, by moving the scroll at `PACE` pixels a second (real time). The visitor always wins: any
  scroll, swipe or arrow key stops it, and it carries on 5 seconds later (`WAIT`). Space stops it until asked. He had the
  Pause button removed everywhere: scrolling already does that job. The buttons fade while it plays and come back with the pointer or a tap. With reduced motion only scrolling moves it.
  The buttons and the hint must not flash up when it reaches the end: it only counts as stopped once the picture has caught up.
- The play is one long baked take with everyone in it: a Hammer set (02 drives baseline, kicks to the near
  corner), the catch, the corner three in first person, the inbound, 34 pulling up, the block, and
  02 scooping the loose ball, running the floor and dunking it through his own eyes. Projects opens on the ring, at
  `FREEZE`. It stops at `LAST`, where Contact will take over.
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
  through his body. His head is hidden only while the camera is inside it. The flight is baked at 120 frames a second
  (`fine` and `own` in `play.json`) because it is slowed down, and he pushes off over a fifth of a second. It looked jerky
  at 30. He then asked for it smoother still: every turn of the head takes its time (up to the ring from well before
  take-off, down after the slam at an even speed until `LAST`), the slow motion eases in and out, and nothing shakes the camera.
  Close to the ring the view holds an angle instead of following the ring. Both hands stay on the ball to the slam.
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
- The visitor always wins: scrolling down hurries it and it carries on right after, scrolling up gives them 5 seconds,
  and Space stops and starts it. At `HOLD` it lingers 5 seconds, then carries on into the court by itself. Standing
  alone, it ends there.
- The running text moves for longer when it has further to go (`times` in `about.tsx`), so it never jumps. Chess and
  LEGO are one block of text each; a name in {braces} cues a picture in the middle of a block.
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
- Contact, his idea: after Projects he walks off to the locker room, someone in the stands asks for a signature, and what
  he signs is all his contact details. It closes the site, so Projects has to lead into it. Not designed yet.
- The internship line belongs on the Contact page, which is not built yet.

## Research and Experience (`src/components/work/`)

- One page with two parts and two addresses. Aliasgar does not want either related to basketball. Research is a
  real research paper (`paper.tsx`), set in STIX Two Text, with line numbers like a draft in review, a highlighter that
  picks out key phrases, and two live figures. Experience is the résumé under it (`cv.tsx`): the same print, a blue pen
  instead of the highlighter, and a live figure for every role. The technical roles are on the front. Then the page is
  lifted over the top like a clipboard sheet, and the roles that surprise recruiters are on the back (`FRONT`).
- Figure 1 marks one answer over and over; Figure 2 draws many possible futures. Both are made up and say so in their
  captions. Keep it that way until he has results to show. The client data behind the robo-advisor is confidential.
- `plan.ts` has all the words and works out all the timing from them. Words between asterisks get the highlighter or the pen.
  The research words are agreed with him. No supervisors' names, no conference name and no paper title.
- Experience is a brief, light overview for anyone, not a list of what he did: he said that would make it a resume again.
  No photos there and no Oeson internship, both his call. The students' union part is backed by the union's own minutes
  (suo.ca): on the board 2024-2025, chair of the Oversight Committee, budget, regulations, clubs, mental health, food
  security. The hospital plan, ballot and agenda are made up and say so. Never show other people's names.
- Opened from their own lockers, each part stands alone, like About.
- `story/player.tsx` is the engine every self-playing page runs on (About too): one clock in seconds of story, the
  wheel, touch and keys, the ball, and the dark at both ends.

## Projects (`src/components/projects/`)

- Agreed with him: at the top of the dunk a camera flash stops time. The first view is the instant photo it took, then
  its frame opens and the view flies through the frozen arena, one project after another ("The starting five"), then
  the bench ("The rest are on the bench", to his GitHub), and a second flash starts time again.
- Its colours are its own, because he asked for ones not seen before on the site. It was jade first and he did not like green.
  Now it is a sunset: plum shadows, coral bodies, peach light, butter yellow on top. They are in `look.ts` and `projects.css`.
  `carveStone` in `frozen.tsx` turns light into them, switched by adding 10 to the exposure. Anything with
  `toneMapped={false}` keeps its real colours (the pictures and the confetti).
- He hangs on the ring for about two seconds in slow motion before the flash (`HANG` in `play.ts`), his request.
  The camera stays back (`hang`) while his body swings under the ring, so both hands stay in view. He looks down only after the flash.
- From the quick menu every page begins on its first finished screen (`FIRST`, `first`, `PHOTO.written`): scrolling back must
  never show a white or black one.
- It is a page like the others (`Player`), but see-through: the arena behind it is the court's own, flown by `clock.tour`.
  So it swaps with the court behind white, not black.
- All pages are in the document at once. Whatever is `position: fixed` in one (blackout, flash, ball, plate) covers every other, so
  it only exists while its page has `data-shown`. After any change here, look at every page, opened directly, from the menu
  and by scrolling. Checking the address is not enough: a white screen once passed that.
- Every project should end up with a short film of the real thing instead of a drawing. NYC EngAgent is first, cut from his own
  five-minute recording: about 54 seconds, no sound, 60 frames a second. Files go in `public/projects` as `.mp4`, `.webm` and
  a first picture as `.webp`, 1280x800. He turned down three cuts (too fast, too short, "jumping all over the place"), so a film is one
  continuous shot: hard cuts are out, waiting is sped up instead of cut, joins sit where both sides look the same, cards slide,
  pages melt, a mouse-wheel scroll is rebuilt as a glide, and the camera only makes a few slow moves. Keep clicks and typing
  under twice real speed, and anything to read at real speed.
- The Luka Agent (his own project, an AI version of Luka Dončić) is second, about 45 seconds. A chat needs a different kind of
  film: the header and the typing box stay docked, and the conversation scrolls between them, with replies that write
  themselves out. No camera moves at all. Its words must always say that it is AI and not the real person. It took the place of
  the robo-advisor, which already has its own story on the Research page.
- `film.ts` plays them on their own time, not on the scroll. A film starts once the view has arrived, and autoplay never moves
  on before it has ended (`until`), then stays on its last picture for `FILM.stay` (six seconds, three felt rushed to him), so end on something worth resting on. It does not loop, or it would look cut
  off. They stop with Space and when the view leaves.
- The words for a project only say what it is, casually and with a bit of fun, with nothing technical. What it took goes in
  `skills`: bars like the ratings on a player card, his idea, with the strong skills employers ask for. Only list what he
  really worked on in that project (for EngAgent: the evaluation runs, the red-team cases and the fix that came out of
  them, and switching keys and models when one fails). The levels started as a guess, so they are his to change.
- `plan.ts` has the words and works out the timing. `tour.ts` has the places and the flight. `screens.ts` draws the five
  pictures. All three are in the same order. No boxes round the words. On tall screens the picture is on top.
- The five projects were picked from his notes and are waiting for his yes. Only say what is true of them, leave the
  professor's name out, and no link to anything private. The robo-advisor's client data is confidential.
- Still to come with Contact: the kid whose instant camera made the flash, who asks for the photo to be signed. The people
  on the bench are simple shapes for now.
- Without 3D or motion, the five pictures are on the page itself.
