"use client";

import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { Plate } from "./buttons";
import type { Place } from "./intro";

/** Left to right, in the order they hang in public/intro/lockers-*.webp. */
const LOCKERS = ["About me", "Research", "Experience", "Projects", "Contact", "Resume"];

/** The ones that open so far. */
const OPEN: Partial<Record<string, Place>> = { "About me": "about", Research: "research", Experience: "experience", Projects: "projects" };

/**
 * The quick menu: one locker per section. The nameplates are part of the picture, so each button
 * carries its name for screen readers.
 */
export function Lockers({ ref, onOpen }: { ref: RefObject<HTMLDialogElement | null>; onOpen: (to: Place) => void }) {
  const [lit, setLit] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const row = useRef<HTMLUListElement>(null);

  const light = (i: number) => (e: PointerEvent) => {
    if (e.pointerType !== "touch") setLit(i);
  };

  return (
    <dialog
      ref={ref}
      className="lockers"
      aria-label="Quick menu"
      onClose={() => {
        setLit(null);
        setPicked(null);
        row.current?.scrollTo(0, 0);
      }}
    >
      <ul ref={row} className="locker-row" data-picking={lit !== null || undefined} onPointerLeave={() => setLit(picked)}>
        {LOCKERS.map((name, i) => (
          <li key={name}>
            <button
              type="button"
              className="locker"
              data-lit={lit === i || undefined}
              style={{ "--i": i, "--at": `${(i / (LOCKERS.length - 1)) * 100}%` } as CSSProperties}
              onPointerEnter={light(i)}
              // Opening the menu focuses the first locker; only a keyboard should make that one stand out.
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLit(i)}
              onClick={() => {
                const to = OPEN[name];
                if (to) return onOpen(to);
                setLit(i);
                setPicked(i);
              }}
            >
              <span className="sr-only">{name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="locker-note" role="status">
        {picked === null ? "" : `${LOCKERS[picked]} is still being built.`}
      </p>
      <Plate name="Close menu" className="locker-close" onClick={() => ref.current?.close()} />
    </dialog>
  );
}
