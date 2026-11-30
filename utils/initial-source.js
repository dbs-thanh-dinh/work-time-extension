/**
 * initial-source.ts
 * Decides which text the popup shows on open (clipboard > last saved > none)
 */
import { parseInput } from "./calculator.js";
/**
 * Clipboard wins only if it contains at least one valid HH:mm line.
 * Otherwise fall back to the last saved input, or nothing.
 */
export function resolveInitialSource(clipText, savedText) {
    if (clipText.trim() && parseInput(clipText).validLines.length > 0) {
        return { kind: "clipboard", text: clipText };
    }
    if (savedText) {
        return { kind: "saved", text: savedText };
    }
    return { kind: "none", text: "" };
}
