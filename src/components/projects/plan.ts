/**
 * Projects: what it says, and when, in seconds of story. Every time is worked out from how long the words take to
 * read, so projects can be added, swapped or reworded freely. There is one place in the arena for each (`tour.ts`)
 * and one drawing (`screens.ts`), in the same order.
 *
 * Only say what is true of a project. Leave `link` out when the code is private.
 */

export type Project = { name: string; line: string; said: readonly string[]; built: string; link?: { say: string; to: string } };

export const TITLE = "The starting five";
/** Small, after it, so nobody has to guess what is coming. */
export const MEANING = "(projects)";
export const PROJECTS: readonly Project[] = [
  {
    name: "NYC EngAgent",
    line: "Find something good to do in New York, just by chatting.",
    said: [
      "Tell it what you’re into and when you’re free, and it looks through community events across all five boroughs.",
      "It knows the weather and how long the trip takes, and nothing goes in your calendar until you say so.",
    ],
    built: "Team project at Columbia. Python, Gemini, ONNX, SQLite",
    link: { say: "See the code", to: "https://github.com/AliasgarSakarwala/community-engagent" },
  },
  {
    name: "Robo-advisor, minus the forms",
    line: "Planning your retirement by talking about your life.",
    said: [
      "You tell it about yourself in plain English, and an LLM turns that into what my robo-advisor needs to know.",
      "It runs on public data, because the real clients’ data stays private.",
    ],
    built: "Applied Machine Learning at Columbia. Python, Gemini",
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
  const leave = t + 1.3;
  clock = leave;
  return { ...p, at, leave, name$: name, line$: line, cues, built$: built };
});
export const SIT = { at: clock + FLY, leave: clock + FLY + 4.6 };
export const HOLD = SIT.at + 2.6;
/** Back to where the photo was taken from, and time starts again. */
export const TOTAL = SIT.leave + FLY + 0.5;
export const LAND = 1.3;
