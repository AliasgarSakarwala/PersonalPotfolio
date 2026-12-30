/**
 * Projects: what it says, and when, in seconds of story. Every time is worked out from how long the words take to
 * read, so projects can be added, swapped or reworded freely. There is one place in the arena for each (`tour.ts`)
 * and one drawing (`screens.ts`), in the same order, until there is a film of the real thing to show instead.
 * The words only say what it is, as if to a friend. Anything technical belongs in `skills`.
 *
 * Only say what is true of a project. Leave `link` out when the code is private.
 */

export type Project = {
  name: string;
  line: string;
  said: readonly string[];
  /** Small, last. */
  built?: string;
  /** What it took, strongest first, out of `FULL`. */
  skills?: readonly { name: string; level: number }[];
  /** Its files are in `public/projects`, and it is this many seconds long. */
  film?: { name: string; long: number; shows: string };
  link?: { say: string; to: string };
};
export const FULL = 10;

export const TITLE = "The starting five";
/** Small, after it, so nobody has to guess what is coming. */
export const MEANING = "(projects)";
export const PROJECTS: readonly Project[] = [
  {
    name: "NYC EngAgent",
    line: "Free this weekend? New York could use you.",
    said: ["Tell it what you care about and when you’re free, and it digs up real things to do around the city, like handing out meals or cleaning up a park. Pick one and it lands in your calendar, so now you actually have to go."],
    skills: [
      { name: "Python", level: 9 },
      { name: "AI evaluation", level: 9 },
      { name: "AI security", level: 8 },
      { name: "Backend", level: 8 },
    ],
    film: { name: "engagent", long: 53.6, shows: "Someone picks what they care about, where and when, and their subway station. They ask for things to do this week, add one to their calendar, see what else is on that day, and open the event’s own page." },
    link: { say: "See the code", to: "https://github.com/AliasgarSakarwala/community-engagent" },
  },
  {
    name: "The Luka Agent",
    line: "My favourite player won’t text me back, so I built one who does.",
    said: ["Ask about his 73-point night or how to fix your own game, and he answers like he just walked off the court. He sticks to things that really happened, and when you say bye, so does he. It’s AI, so the real Luka is still ignoring me."],
    skills: [
      { name: "Full-stack", level: 9 },
      { name: "RAG", level: 9 },
      { name: "NLP", level: 8 },
      { name: "React", level: 8 },
    ],
    film: { name: "luka", long: 44.9, shows: "Someone chats with an AI Luka Dončić. He says who he is, looks back on his 73-point game against Atlanta, gives tips on getting better, then says goodbye and the chat closes." },
    link: { say: "See the code", to: "https://github.com/AliasgarSakarwala/The-Luka-agent" },
  },
  {
    name: "Polls for any app",
    line: "A voting service that other apps can plug into.",
    said: ["My team built the service. I made sure it holds up: the API tests, the coverage and the code checks.", "Not the flashy part, but somebody has to play defence."],
    built: "Advanced Software Engineering at Columbia. Java, Postman, JaCoCo",
  },
  {
    name: "A home for a research lab",
    line: "A website for a lab at UBC, built as a favour.",
    said: ["Its research areas are little clusters you can explore, sitting on a floor that looks 3D.", "It isn’t. It’s just a lot of maths and an SVG."],
    built: "Astro, D3",
  },
  {
    name: "This website",
    line: "You’ve been inside this one the whole time.",
    said: ["Every player moves with real motion capture, and your scroll runs the game clock.", "I called the plays, and AI was my teammate."],
    built: "Next.js, Three.js, Blender",
  },
];
export const BENCH = { line: "The rest are on the bench", link: { say: "See them on GitHub", to: "https://github.com/AliasgarSakarwala" } };

/** The same reading pace as the other pages. */
const read = (text: string) => 0.7 + text.split(" ").length / 4.8;

/** The flash fades, and what is left is the photo it took. Then its frame opens and we are inside it. */
export const PHOTO = { title: 1.2, written: 2.7, open: 5, gone: 7 };
/** Flying from one place to the next. */
export const FLY = 4;
/** How long before the view arrives a drawing starts. */
export const EARLY = 1.5;
/** A film starts this long after the view arrives, and stays on its last picture this long before the view moves on. */
export const FILM = { wait: 0.5, stay: 6 };

let clock = PHOTO.open;
/** `leave` is when the view starts moving on. The next `at` is when it has arrived. */
export const STOPS = PROJECTS.map((p) => {
  const at = clock + FLY;
  let t = at - 0.7;
  const name = t;
  t += read(p.name) * 0.55;
  const line = t;
  t += read(p.line);
  const cues = p.said.map((s) => {
    const cue = t;
    t += read(s);
    return cue;
  });
  const built = t - 0.4;
  const skills = built + 0.5;
  if (p.skills) t = skills + 2.4;
  // Never before its film is over. If the film runs late, `Player` waits for it.
  const leave = Math.max(t + 1.3, p.film ? at + FILM.wait + p.film.long + FILM.stay : 0);
  clock = leave;
  return { ...p, at, leave, name$: name, line$: line, cues, built$: built, skills$: skills };
});
export const SIT = { at: clock + FLY, leave: clock + FLY + 4.6 };
export const HOLD = SIT.at + 2.6;
/** Back to where the photo was taken from, and time starts again. */
export const TOTAL = SIT.leave + FLY + 0.5;
export const LAND = 1.3;
