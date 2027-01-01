import type { Lang } from "@/lib/i18n/dictionaries";

export interface StoryText {
  title: string;
  text: string;
}

/** A tale written by the reader, kept in the three languages of the site (an empty text is not translated yet). */
export interface Story {
  id: number;
  original_lang: Lang;
  translations: Record<Lang, StoryText>;
  missing: Lang[];
  complete: boolean;
  created_at: string;
  /** Why the story was not fully translated: no API key on the server, or a failed call. Null when it was. */
  translation_error?: "no_key" | "failed" | null;
}

export interface StoryPayload {
  title: string;
  text: string;
  language: Lang;
}
