"use client";

import { PostDifficulty } from "@/components/blog/post-difficulty";
import { PostReadingTime } from "@/components/blog/post-reading-time";
import { PostSaveButton } from "@/components/blog/post-save-button";
import { cn } from "@/lib/utils";
import type { Blog, Draft } from "@/types/db.types";
import { formatTime } from "@/utils/formatTime";
import Image from "next/image";

type Props =
  | Omit<Blog, "content" | "description">
  | Omit<Draft, "content" | "description">;

const imagePlaceholder: React.CSSProperties = {
  backgroundImage: `
      repeating-linear-gradient(180deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 60px),
      repeating-linear-gradient(90deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 60px),
      linear-gradient(#000000, #000000)`,
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
};

export function ArticleCover({
  banner_image,
  level,
  published_at,
  title,
  id,
  isDraft,
}: Props & { isDraft: boolean }) {
  return (
    <header
      className={cn(
        "md:h-auto md:min-h-80 h-auto w-full",
        "overflow-hidden relative md:p-12 p-6 mb-8",
        "flex items-center-safe justify-center",
      )}
      tabIndex={-1}
    >
      <h1 className="font-bold tracking-tighter max-w-2xl text-shadow-2xs z-50 text-4xl md:text-5xl my-16 text-foreground">
        {title}
      </h1>
      {published_at && (
        <time className="font-secondary text-xs absolute bottom-4 right-4 z-50">
          {formatTime(published_at)}
        </time>
      )}
      {banner_image ? (
        <Image
          alt={title}
          src={banner_image}
          loading="lazy"
          fill
          className="absolute inset-0 object-cover md:object-center size-full -z-10 "
        />
      ) : (
        <div
          className="absolute inset-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none scale-90"
          style={imagePlaceholder}
        />
      )}
      <PostReadingTime />
      <PostSaveButton contentId={id} isDraft={isDraft} className="z-50" />
      <PostDifficulty
        level={level}
        clasName="z-50 text-xs top-4 right-4 absolute"
      />
      <div className="bg-linear-to-b from-transparent dark:to-80% to-background size-full object-contain absolute inset-0" />
    </header>
  );
}
