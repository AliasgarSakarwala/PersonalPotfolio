/**
 * Research and Experience: what they say, and when. Everything is in seconds of story, and every time is worked
 * out from how long the words take to read, so entries can be added, removed or rewritten freely.
 *
 * Research is in Aliasgar's own words, agreed with him. JOBS IS STILL A PLACEHOLDER: never fill it in for him.
 */

/** Words between two asterisks are picked out with a highlighter. */
export const ABSTRACT = "I love doing research, and I’m grateful to do it in computer science, where *new things never stop coming out* and there’s always another area to explore.";

export type Study = { title: string; said: readonly string[]; figure: string };
export type Job = { place: string; role: string; when: string; said: readonly string[] };

export const STUDIES: readonly Study[] = [
  {
    title: "Can you trust AI to grade an exam?",
    said: [
      "Right now, I’m looking at how LLMs hold up in education. We’re testing *how accurate and robust* they are at grading real answers from students.",
      "Most studies check if an AI agrees with a human grader. We want to go further. Does it give the same answer the same grade every time? Can it be *consistently wrong*? And could that decide whether a student passes or fails?",
      "AI is making its way into almost every field, and grading is a sensitive one. So we want to get ahead of it and find out how well LLMs do the job and, most importantly, *how safe it is* to let them.",
      "The hope is to finish the research and start writing the draft by February 2027.",
    ],
    figure: "One answer, graded again and again. Made-up marks to show the idea, not results.",
  },
  {
    title: "Will you have enough to retire?",
    said: [
      "This started as my honours thesis at UBC. A robo-advisor usually matches your investments to how much risk you can take. I wanted it to care about something else too: *whether you’d actually have enough to retire.*",
      "So I built one that learns from real client data, recommends investments, then plays out *many possible futures* to see how your retirement could turn out.",
      "It turns out the two don’t always agree. A lot of the time, what looked right on risk *wasn’t what helped the retirement.*",
      "I wrote a paper on it, and it got rejected from a conference. That’s fine, it’s part of life. It’ll only make me learn more and *write an even better one,* so I’m back on it in February 2027.",
    ],
    figure: "One portfolio, many possible futures. Drawn to show the idea, not real data.",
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
/** How long some words take, in seconds. */
export const reading = (words: number) => words / WORDS;
const read = (text: string) => BREATH + text.split(" ").length / WORDS;

/** The light comes up on the title, then the abstract. */
export const OPENING = 1.5;
const TITLE = OPENING + read(ABSTRACT) + 0.8;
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

const research = lay(STUDIES, TITLE, (p) => p.title);
export const PAPER = research.laid;
/** The view goes up off the top of the paper, all the way to the roof. */
export const RISE = research.end;
export const CLIMB = 4;
const jobs = lay(JOBS, RISE + CLIMB + 2.6, (j) => `${j.place} ${j.role} ${j.when}`);
export const BANNERS = jobs.laid;

/** `from` and `hold` are where each half begins and stops when it stands on its own. */
export const RESEARCH = { from: 0, land: 1.4, hold: RISE };
export const EXPERIENCE = { from: RISE + CLIMB * 0.62, land: RISE + CLIMB + 0.6, hold: jobs.end };
export const HOLD = jobs.end;
export const TOTAL = HOLD + 4.4;
