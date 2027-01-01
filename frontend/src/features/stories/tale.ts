import type { Lang } from "@/lib/i18n/dictionaries";

import type { Story } from "./types";

/** What the forest shows: a title and one paragraph per breath, in the language it was written in. */
export interface Tale {
  id: string;
  title: string;
  lang: Lang;
  paragraphs: readonly string[];
}

/** Paragraphs are separated by blank lines (or, failing that, by line breaks). */
export function paragraphsOf(text: string): string[] {
  const blocks = text.split(/\n\s*\n/);
  const parts = blocks.length > 1 ? blocks : text.split("\n");
  return parts.map((part) => part.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}

/** The tale of a story, or null when it has nothing to show. */
export function taleOf(story: Story): Tale | null {
  const paragraphs = paragraphsOf(story.text);
  if (!story.title.trim() || paragraphs.length === 0) return null;
  return { id: `mine-${story.id}`, title: story.title, lang: story.language, paragraphs };
}
