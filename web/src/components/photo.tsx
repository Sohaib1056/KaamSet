"use client";

import { useState, type ComponentProps } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";

/**
 * A photo (always `fill`). If the file can't be loaded, `fallbackSrc` shows instead (a category
 * picture for a service), or else a plain person icon, never a broken image with its alt text.
 */
export function Photo({ fallbackSrc, ...props }: ComponentProps<typeof Image> & { fallbackSrc?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed && fallbackSrc) {
    // eslint-disable-next-line jsx-a11y/alt-text -- alt comes in with the props
    return <Image {...props} src={fallbackSrc} />;
  }
  if (failed) {
    return (
      <span role="img" aria-label={props.alt} className="absolute inset-0 grid place-items-center bg-mint text-primary/60">
        <UserRound className="size-1/2 max-h-16 max-w-16" />
      </span>
    );
  }
  // eslint-disable-next-line jsx-a11y/alt-text -- alt comes in with the props
  return <Image {...props} onError={() => setFailed(true)} />;
}
