/**
 * share-result.ts
 * Pure helpers for exporting the result card as an image (no DOM access, testable)
 */

/** Class shared by the header buttons (copy, share) that must not appear in the image */
export const RESULT_ACTION_CLASS = "result-action";

/** Minimal shape of a DOM node's classList, so the filter can be tested without a DOM */
export interface IClassListLike {
  contains(token: string): boolean;
}

/** Options passed to html-to-image; only the fields this project uses */
export interface ICaptureOptions {
  pixelRatio: number;
  backgroundColor: string;
  filter: (node: { classList?: IClassListLike }) => boolean;
  /** Applied to the captured root: hides the focus ring that programmatic focus may show */
  style: { outline: string };
}

/** Filename for the exported PNG, e.g. "ket-qua-2026-12-04.png" (local date) */
export function buildResultImageFileName(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `ket-qua-${yyyy}-${mm}-${dd}.png`;
}

/** Header buttons are controls, not part of the result, so they are left out of the image */
export function isIncludedInImage(node: { classList?: IClassListLike }): boolean {
  return !node.classList?.contains(RESULT_ACTION_CLASS);
}

/** Build html-to-image options; pixelRatio keeps text sharp on HiDPI screens */
export function buildCaptureOptions(pixelRatio: number, backgroundColor: string): ICaptureOptions {
  return {
    pixelRatio,
    backgroundColor,
    filter: isIncludedInImage,
    style: { outline: "none" },
  };
}
