import { describe, it, expect } from "vitest";
import { resolveInitialSource } from "../utils/initial-source.js";

describe("resolveInitialSource", () => {
  it("prefers clipboard when it contains a valid HH:mm line", () => {
    expect(resolveInitialSource("08:30\n07:45", "99:99")).toEqual({
      kind: "clipboard",
      text: "08:30\n07:45",
    });
  });

  it("keeps the clipboard text untouched (no trimming in the returned value)", () => {
    expect(resolveInitialSource("  08:30  ", "")).toEqual({
      kind: "clipboard",
      text: "  08:30  ",
    });
  });

  it("accepts clipboard with at least one valid line among invalid ones", () => {
    expect(resolveInitialSource("abc\n08:30", "")).toEqual({
      kind: "clipboard",
      text: "abc\n08:30",
    });
  });

  it("falls back to saved input when clipboard has no valid line", () => {
    expect(resolveInitialSource("hello world", "08:00")).toEqual({
      kind: "saved",
      text: "08:00",
    });
  });

  it("falls back to saved input when clipboard only contains 00:00", () => {
    expect(resolveInitialSource("00:00", "08:00")).toEqual({
      kind: "saved",
      text: "08:00",
    });
  });

  it("falls back to saved input when clipboard is empty", () => {
    expect(resolveInitialSource("", "08:00")).toEqual({
      kind: "saved",
      text: "08:00",
    });
  });

  it("returns none when clipboard is blank and nothing is saved", () => {
    expect(resolveInitialSource("   \n  ", "")).toEqual({
      kind: "none",
      text: "",
    });
  });

  it("returns none when clipboard has no valid line and nothing is saved", () => {
    expect(resolveInitialSource("hello", "")).toEqual({
      kind: "none",
      text: "",
    });
  });
});
