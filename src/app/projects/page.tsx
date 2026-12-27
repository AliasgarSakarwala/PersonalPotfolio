import type { Metadata } from "next";
import { Intro } from "@/components/intro/intro";

export const metadata: Metadata = {
  title: "Projects by Aliasgar Sakarwala",
  description: "Five projects by Aliasgar Sakarwala, found inside a basketball arena frozen mid-dunk.",
};

export default function ProjectsRoute() {
  return <Intro open="projects" />;
}
