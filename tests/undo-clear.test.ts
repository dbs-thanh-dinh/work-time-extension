import { describe, it, expect } from "vitest";
import { resolveUndoText } from "../utils/undo-clear.js";

describe("resolveUndoText", () => {
  it("keeps the current text when there is something to lose", () => {
    expect(resolveUndoText(null, "08:30\n07:45")).toBe("08:30\n07:45");
  });

  it("keeps the previous undo text when clearing an already empty box", () => {
    // Second Clear (or double-click) must not overwrite the text the user can still restore
    expect(resolveUndoText("08:30\n07:45", "")).toBe("08:30\n07:45");
  });

  it("treats whitespace-only text as empty", () => {
    expect(resolveUndoText("08:30", "   \n  ")).toBe("08:30");
  });

  it("returns null when there is nothing to restore", () => {
    expect(resolveUndoText(null, "")).toBeNull();
  });
});
