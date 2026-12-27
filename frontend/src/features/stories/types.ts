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
}

export interface StoryPayload {
  title: string;
  text: string;
  language: Lang;
}
