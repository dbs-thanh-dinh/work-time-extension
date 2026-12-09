/**
 * undo-clear.ts
 * Decide what the Clear button can restore (pure, no DOM or storage)
 */

/**
 * Text that Undo should bring back after a Clear.
 * Clearing an empty box must not replace the text saved by the previous Clear,
 * otherwise a double-click would leave nothing to restore.
 */
export function resolveUndoText(previousUndo: string | null, currentText: string): string | null {
  if (currentText.trim() !== "") return currentText;
  return previousUndo;
}
