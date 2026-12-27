import type { Lang } from "@/lib/i18n/dictionaries";

import type { Story } from "./types";

/** What the forest tells: a title and one paragraph per breath of the narrator. */
export interface Tale {
  id: string;
  title: string;
  paragraphs: readonly string[];
}

/** Paragraphs are separated by blank lines (or, failing that, by line breaks). */
export function paragraphsOf(text: string): string[] {
  const blocks = text.split(/\n\s*\n/);
  const parts = blocks.length > 1 ? blocks : text.split("\n");
  return parts.map((part) => part.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}

/** The tale in a language, or null while that language has no translation yet. */
export function taleOf(story: Story, lang: Lang): Tale | null {
  const entry = story.translations[lang];
  const paragraphs = paragraphsOf(entry.text);
  if (!entry.title.trim() || paragraphs.length === 0) return null;
  return { id: `mine-${story.id}`, title: entry.title, paragraphs };
}
