import { describe, expect, it } from "vitest";

import { paragraphsOf, taleOf } from "./tale";
import type { Story } from "./types";

const story = (over: Partial<Story> = {}): Story => ({
  id: 7,
  title: "A coruja",
  text: "Primeira parte.\n\nSegunda parte,\nna mesma frase.",
  language: "pt",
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
  it("keeps the language the story was written in", () => {
    expect(taleOf(story())).toEqual({ id: "mine-7", title: "A coruja", lang: "pt", paragraphs: ["Primeira parte.", "Segunda parte, na mesma frase."] });
    expect(taleOf(story({ language: "ja", title: "ふくろう", text: "むかしむかし。" }))?.lang).toBe("ja");
  });

  it("has no tale for an empty text", () => {
    expect(taleOf(story({ text: " " }))).toBeNull();
  });
});
