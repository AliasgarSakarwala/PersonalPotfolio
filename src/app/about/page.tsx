import type { Metadata } from "next";
import { Intro } from "@/components/intro/intro";

export const metadata: Metadata = {
  title: "About Aliasgar Sakarwala",
  description: "Aliasgar Sakarwala is a computer science master's student at Columbia, looking for a software engineering internship for summer 2027.",
};

export default function AboutRoute() {
  return <Intro open="about" />;
}
