/**
 * Research and Experience: what they say, and when. Everything is in seconds of story, and every time is worked
 * out from how long the words take to read, so entries can be added, removed or rewritten freely.
 *
 * EVERYTHING BELOW IS A PLACEHOLDER until Aliasgar sends his own words. Never fill it in for him.
 */

export type Project = {
  title: string;
  /** What he wanted to find out, what he did, and what came of it. */
  said: readonly string[];
};
export type Job = { place: string; role: string; when: string; said: readonly string[] };

export const PROJECTS: readonly Project[] = [
  {
    title: "First research project",
    said: ["The question you set out to answer goes here.", "Then what you did about it, in a sentence or two, the way you would tell a friend.", "And what came out of it: a result, a paper or a link."],
  },
  {
    title: "Second research project",
    said: ["The question you set out to answer goes here.", "Then what you did about it, in a sentence or two, the way you would tell a friend.", "And what came out of it: a result, a paper or a link."],
  },
  {
    title: "Third research project",
    said: ["The question you set out to answer goes here.", "Then what you did about it, in a sentence or two, the way you would tell a friend.", "And what came out of it: a result, a paper or a link."],
  },
];

export const JOBS: readonly Job[] = [
  { place: "First place", role: "Your role", when: "Start to end", said: ["What you were there to do goes here, in one line.", "Then the thing you are proudest of from your time there, with a number if you have one."] },
  { place: "Second place", role: "Your role", when: "Start to end", said: ["What you were there to do goes here, in one line.", "Then the thing you are proudest of from your time there, with a number if you have one."] },
  { place: "Third place", role: "Your role", when: "Start to end", said: ["What you were there to do goes here, in one line.", "Then the thing you are proudest of from your time there, with a number if you have one."] },
];

/** The same reading pace as the About page. */
const WORDS = 4.8;
const BREATH = 0.7;
const read = (text: string) => BREATH + text.split(" ").length / WORDS;

/** The lamp comes on and the title is written. */
const TITLE = 5;
/** Moving to the next one. Its words start as it arrives. */
export const GLIDE = 2;

function lay<T extends { said: readonly string[] }>(items: readonly T[], from: number, head: (item: T) => string) {
  let clock = from;
  const laid = items.map((item) => {
    const at = clock;
    let t = at + GLIDE * 0.8 + read(head(item)) * 0.6;
    const cues = item.said.map((line) => {
      const cue = t;
      t += read(line);
      return cue;
    });
    clock = t + 0.6;
    return { ...item, at, cues, end: clock };
  });
  return { laid, end: clock };
}

const research = lay(PROJECTS, TITLE, (p) => p.title);
export const BOARD = research.laid;
/** The ball comes up through the film room, and the view goes with it to the roof. */
export const RISE = research.end;
export const CLIMB = 4;
const jobs = lay(JOBS, RISE + CLIMB + 2.6, (j) => `${j.place} ${j.role} ${j.when}`);
export const BANNERS = jobs.laid;

/** `from` and `hold` are where each half begins and stops when it stands on its own. */
export const RESEARCH = { from: 0, land: 3.2, hold: RISE };
export const EXPERIENCE = { from: RISE + CLIMB * 0.62, land: RISE + CLIMB + 0.6, hold: jobs.end };
export const HOLD = jobs.end;
export const TOTAL = HOLD + 4.4;
