/**
 * His story, in his words, and when each part of it happens. Everything on the page is timed in seconds of
 * story, forwards or backwards. The page plays itself, and scrolling moves the same clock by hand.
 *
 * Nothing here is timed by hand: a line stays up for as long as it takes to read, and the pictures take
 * their cues from the lines. To make the whole page calmer or quicker, change WORDS.
 */

/** Words read in a second, unhurried, with an eye on the pictures too. */
const WORDS = 4.8;
/** Time to notice that the line has changed. */
const BREATH = 0.7;
/** Jumps to the page arrive here, with the name lit and the first words up. */
export const LAND = 6.2;
/** The first screen when it is opened from the quick menu: his name is up, and nothing dark is left to scroll back to. */
export const FIRST = 5.4;
/** The name, and who he is, take this long. */
const OPENING = 13.2;

type Told = "dubai" | "ubc" | "lake" | "leaving" | "newyork" | "chess" | "sports" | "lego";
export type Part = "hello" | Told | "end";
type Cue = "gaming" | "origin" | "maths" | "nature" | "fishing" | "people" | "behold" | "amazing" | "diversity" | "hustlers" | "masters" | "challenge" | "hoops" | "fact";

/**
 * One running text. `cue` names a line that a picture waits for, a name in {braces} does the same for a moment
 * inside a line, and `least` keeps a line up for its pictures.
 */
const TEXT: { part: Told; cue?: Cue; least?: number; text: string }[] = [
  { part: "dubai", text: "My childhood was spent entirely in Dubai." },
  { part: "dubai", text: "As a kid I used to love maths. It was the only subject I got good grades in without studying." },
  { part: "dubai", cue: "gaming", text: "Then, like every average teenager, I was heavily into gaming," },
  { part: "dubai", text: "which dragged me into the world of tech, where I started gaining an interest in coding." },
  { part: "dubai", cue: "origin", text: "This was my origin story, which eventually led me to take up Computer Science heading into my undergrad." },
  { part: "ubc", text: "I did my major in Computer Science and decided to do an Honours in my last year." },
  { part: "ubc", cue: "maths", text: "The maths stuck with me since high school, so I did a minor in Mathematics and Statistics, all of this at UBC." },
  { part: "lake", text: "My time in Kelowna was splendid, and I grew a lot as an individual." },
  { part: "lake", text: "My hobbies, interests and myself were shaped a lot by my 4 years there." },
  { part: "lake", cue: "nature", least: 3.1, text: "I started to love nature," },
  { part: "lake", least: 3.1, text: "a vast difference from the bustling life in Dubai," },
  { part: "lake", cue: "fishing", least: 3.7, text: "I picked up a keen interest in fishing," },
  { part: "lake", cue: "people", least: 5.6, text: "and I realized I love spending time" },
  { part: "lake", least: 5.6, text: "with the people I love the most." },
  { part: "leaving", text: "Leaving Kelowna was very hard, and there isn’t a week that goes by without me remembering it." },
  { part: "newyork", text: "My goal since I was 18 was cracking an Ivy League." },
  { part: "newyork", text: "I knew my grades and extracurriculars weren’t it to get in for my undergrad," },
  { part: "newyork", text: "but I promised myself to do my best during UBC so that I would make it." },
  { part: "newyork", cue: "behold", least: 3.8, text: "And yet, behold." },
  { part: "newyork", cue: "amazing", text: "NYC has been amazing. The best part about it is the diversity:" },
  { part: "newyork", cue: "diversity", text: "interacting with people who were raised in different backgrounds, and learning more about their culture." },
  { part: "newyork", cue: "hustlers", text: "As they say, NYC has the densest population of hustlers, and I was not far from one," },
  { part: "newyork", text: "so this city and its magnificent people keep pushing me to do better." },
  { part: "newyork", cue: "masters", text: "I’m currently doing my master’s in Computer Science, specializing in machine learning, in the Fu Foundation School of Engineering at Columbia." },
  { part: "chess", least: 6.6, text: "I recently picked up chess and I am severely addicted to it. {challenge}Always down for a challenge." },
  { part: "sports", least: 7, text: "But apart from that, I am an active person and love playing all kinds of sports:" },
  { part: "sports", cue: "hoops", least: 4.7, text: "and basketball, ESPECIALLY" },
  {
    part: "lego",
    text: "I also love building LEGO. Here is the latest piece I built. {fact}Fun fact about me: whenever I travel from North America to Dubai to visit my family, I always build a LEGO set on the flight to kill time. It also doubles as the perfect souvenir gift.",
  },
];

const count = (text: string) => text.split(/\s+/).filter(Boolean).length;
const cues: Partial<Record<Cue, { at: number; part: Told }>> = {};
let clock = OPENING;
export const LINES = TEXT.map(({ text: written, ...line }) => {
  const at = clock;
  if (line.cue) cues[line.cue] = { at, part: line.part };
  // A cue in the middle of a line comes up when the reader gets to it.
  const mark = /\{(\w+)\}/.exec(written);
  if (mark) cues[mark[1] as Cue] = { at: at + BREATH + count(written.slice(0, mark.index)) / WORDS, part: line.part };
  const text = written.replace(/\{\w+\}/g, "");
  const words = count(text);
  // After a long line there is further to go to the next one, so there is a moment before it moves.
  clock += Math.max(line.least ?? 0, BREATH + words / WORDS + Math.max(0, words - 18) * 0.12);
  return { ...line, text, at, long: words > 32 };
});
const LAST = clock;

/** It stops here and leaves the shot to the visitor. */
export const HOLD = LAST + 4.6;
export const TOTAL = LAST + 12.5;

const begins = (part: Told) => LINES.find((l) => l.part === part)!.at;
const ends = (part: Told) => LINES.find((l, i) => l.part !== part && LINES[i - 1]?.part === part)?.at ?? LAST;
const told = (part: Told) => [begins(part), ends(part)] as const;
export const PARTS: Record<Part, readonly [number, number]> = {
  hello: [0, OPENING],
  dubai: told("dubai"),
  ubc: told("ubc"),
  lake: told("lake"),
  leaving: told("leaving"),
  newyork: told("newyork"),
  chess: told("chess"),
  sports: told("sports"),
  lego: told("lego"),
  end: [LAST, TOTAL],
};

/** When a line comes up, in seconds since its own part began. */
export function cue(name: Cue) {
  const { at, part } = cues[name]!;
  return at - PARTS[part][0];
}
