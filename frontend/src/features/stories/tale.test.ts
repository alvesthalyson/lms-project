import { describe, expect, it } from "vitest";

import { paragraphsOf, taleOf } from "./tale";
import type { Story } from "./types";

const story = (over: Partial<Story> = {}): Story => ({
  id: 7,
  original_lang: "pt",
  translations: {
    pt: { title: "A coruja", text: "Primeira parte.\n\nSegunda parte,\nna mesma frase." },
    en: { title: "The owl", text: "First part.\n\nSecond part." },
    ja: { title: "", text: "" },
  },
  missing: ["ja"],
  complete: false,
  created_at: "2026-12-27T00:00:00Z",
  ...over,
});

describe("paragraphsOf", () => {
  it("splits on blank lines and joins soft line breaks", () => {
    expect(paragraphsOf("Um.\n\nDois,\ncontinua.\n\n\n  Três.  ")).toEqual(["Um.", "Dois, continua.", "Três."]);
  });

  it("falls back to single line breaks when there are no blank lines", () => {
    expect(paragraphsOf("Um.\nDois.")).toEqual(["Um.", "Dois."]);
  });

  it("is empty for a blank text", () => {
    expect(paragraphsOf("  \n ")).toEqual([]);
  });
});

describe("taleOf", () => {
  it("tells the story in the language asked", () => {
    expect(taleOf(story(), "pt")).toEqual({ id: "mine-7", title: "A coruja", paragraphs: ["Primeira parte.", "Segunda parte, na mesma frase."] });
    expect(taleOf(story(), "en")?.title).toBe("The owl");
  });

  it("has no tale in a language that is not translated yet", () => {
    expect(taleOf(story(), "ja")).toBeNull();
  });
});
