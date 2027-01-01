import type { Lang } from "@/lib/i18n/dictionaries";

/** A tale written by the reader; it stays in the language it was written in. */
export interface Story {
  id: number;
  title: string;
  text: string;
  language: Lang;
  created_at: string;
}

export interface StoryPayload {
  title: string;
  text: string;
  language: Lang;
}
