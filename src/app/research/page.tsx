import type { Metadata } from "next";
import { Intro } from "@/components/intro/intro";

export const metadata: Metadata = {
  title: "Research by Aliasgar Sakarwala",
  description: "Research by Aliasgar Sakarwala, a computer science master's student at Columbia.",
};

export default function ResearchRoute() {
  return <Intro open="research" />;
}
