import type { Metadata } from "next";
import { Intro } from "@/components/intro/intro";

export const metadata: Metadata = {
  title: "Experience of Aliasgar Sakarwala",
  description: "Where Aliasgar Sakarwala has worked, and what he did there.",
};

export default function ExperienceRoute() {
  return <Intro open="experience" />;
}
