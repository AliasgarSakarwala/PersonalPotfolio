"use client";

import Image from "next/image";
import { useContext } from "react";
import { AwakeContext } from "../story/stage";

/** A photo from public/about. They all start loading once the page is up, so none pops in on the way past. */
export function Photo({ name, alt, sizes, ...rest }: { name: string; alt: string; sizes: string; "data-over"?: string }) {
  const awake = useContext(AwakeContext);
  return <Image src={`/about/${name}.webp`} alt={alt} fill sizes={sizes} quality={90} loading={awake ? "eager" : "lazy"} {...rest} />;
}
