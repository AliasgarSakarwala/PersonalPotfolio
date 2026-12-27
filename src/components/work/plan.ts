/**
 * Research and Experience: what they say, and when. Everything is in seconds of story, and every time is worked
 * out from how long the words take to read, so entries can be added, removed or rewritten freely.
 *
 * All of it is Aliasgar's own story, in his own words with the grammar fixed. Never add facts for him.
 */

/** Words between two asterisks are picked out: with a highlighter in Research, with a pen in Experience. */
export const ABSTRACT = "I love doing research, and I’m grateful to do it in computer science, where *new things never stop coming out* and there’s always another area to explore.";

export type Study = { title: string; said: readonly string[]; figure: string };
export type Job = { place: string; role: string; when?: string; said: readonly string[]; figure: string };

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

export const SUMMARY = "Some of it is what you’d expect from a computer science student. *Some of it isn’t.*";

/** The first `FRONT` are on the front of the résumé, the rest on the back. Every place needs a figure in `cv.tsx`. */
export const FRONT = 2;
export const JOBS: readonly Job[] = [
  {
    place: "UBC",
    role: "Research assistant",
    when: "Summer 2026",
    said: [
      "Right after graduation, I stayed on at UBC as a research assistant to *keep my robo-advisor research going.*",
      "That meant a lot of *trying things, breaking them, and trying again.*",
      "Then I wrote it all up as a paper, which meant squeezing a whole thesis into *eight pages.* A lot of good sentences didn’t make it.",
    ],
    figure: "The research piling up, then becoming a paper. Page counts not to scale, except the eight.",
  },
  {
    place: "Interior Health",
    role: "Software engineering intern",
    when: "Summer 2025",
    said: [
      "The summer before that, I did something completely different.",
      "A small team of us, all students, built a much-needed *mobile wayfinding app* for the emergency hospital in Kelowna.",
      "Because if there’s one place you don’t want to be walking in circles, *it’s a hospital.*",
    ],
    figure: "Finding Emergency, without the app in red and with it in blue. A made-up hospital, not the real one.",
  },
  {
    place: "UBC Students’ Union",
    role: "Director at Large",
    when: "2024 to 2025",
    said: [
      "What surprises most recruiters is *what I’ve done outside of tech.*",
      "I ran for Director at Large of the students’ union, and sat on the *2024–2025 board of directors.*",
      "The board runs the union. We signed off on the budget, set the rules, approved student clubs, and pushed for things like *mental health services and food security.*",
      "I also chaired the Oversight Committee, which *keeps the president and vice-presidents accountable.* So yes, I checked their homework.",
    ],
    figure: "A made-up ballot and agenda, with everyone else’s name blacked out.",
  },
  {
    place: "lululemon",
    role: "Educator",
    said: [
      "I also worked at lululemon as an educator, and I learned *a lot more than how to fold.*",
      "Be on time. Be really kind to everyone around you. And communication is *literally king.*",
      "Most of all, be there for your co-workers. They’re the people you spend most of your time with, and *they’ll be there for you too.*",
    ],
    figure: "How to fold a T-shirt.",
  },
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
/** The paper runs out, and the résumé comes up after it. */
export const NEXT = research.end;
export const ARRIVE = NEXT + GLIDE + 0.2;
export const SUMMED = ARRIVE + 0.5;
const jobs = lay(JOBS, SUMMED + read(SUMMARY) + 0.8, (j) => `${j.place} ${j.role} ${j.when ?? ""}`);
export const ROLES = jobs.laid;
/** The last thing it says on the way back to the court. Left out when the page stands alone. */
export const ONWARD = "Anyway, there’s still a loose ball to get to.";
const END = jobs.end + 1;

/** `first` and `hold` are where each half begins and stops when it stands on its own: lit from its first screen. */
export const RESEARCH = { from: 0, first: 1.6, land: 1.4, hold: NEXT };
export const EXPERIENCE = { from: ARRIVE, first: ARRIVE + 1.3, land: ARRIVE + 0.4, hold: END };
export const HOLD = END + 1.6;
export const TOTAL = HOLD + 4.4;
