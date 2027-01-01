import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TalePicker } from "./TalePicker";

const tale = { id: "mine-1", title: "A coruja", lang: "pt" as const, paragraphs: ["Era uma vez."] };

describe("TalePicker", () => {
  it("offers the tale of the day and the reader's own, and tells which one was chosen", () => {
    const onPick = vi.fn();
    render(<TalePicker tales={[tale]} onPick={onPick} onClose={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: /A coruja/ }));
    expect(onPick).toHaveBeenLastCalledWith(tale);
    fireEvent.click(screen.getByRole("button", { name: /história do dia/i }));
    expect(onPick).toHaveBeenLastCalledWith(null);
  });

  it("closes with Esc", () => {
    const onClose = vi.fn();
    render(<TalePicker tales={[tale]} onPick={() => undefined} onClose={onClose} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
