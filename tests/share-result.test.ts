import { describe, it, expect } from "vitest";
import {
  buildCaptureOptions,
  buildResultImageFileName,
  isIncludedInImage,
  IClassListLike,
} from "../utils/share-result.js";

/** Fake node: only the classList is needed by the filter */
function nodeWithClasses(...classes: string[]) {
  const classList: IClassListLike = { contains: (token) => classes.includes(token) };
  return { classList };
}

describe("buildResultImageFileName", () => {
  it("uses the local date in ket-qua-YYYY-MM-DD.png format", () => {
    expect(buildResultImageFileName(new Date(2026, 11, 4))).toBe("ket-qua-2026-12-04.png");
  });

  it("zero-pads single-digit months and days", () => {
    expect(buildResultImageFileName(new Date(2026, 0, 9))).toBe("ket-qua-2026-01-09.png");
  });

  it("uses the local calendar day near midnight", () => {
    expect(buildResultImageFileName(new Date(2026, 11, 4, 23, 59))).toBe("ket-qua-2026-12-04.png");
    expect(buildResultImageFileName(new Date(2026, 11, 5, 0, 1))).toBe("ket-qua-2026-12-05.png");
  });

  it("keeps the full year for dates at the year boundary", () => {
    expect(buildResultImageFileName(new Date(2027, 0, 1))).toBe("ket-qua-2027-01-01.png");
  });
});

describe("isIncludedInImage", () => {
  it("excludes header action buttons from the capture", () => {
    expect(isIncludedInImage(nodeWithClasses("result-action", "result-copy"))).toBe(false);
    expect(isIncludedInImage(nodeWithClasses("result-action", "result-share"))).toBe(false);
  });

  it("keeps the result content in the capture", () => {
    expect(isIncludedInImage(nodeWithClasses("result-hero", "diff--over"))).toBe(true);
    expect(isIncludedInImage(nodeWithClasses("result-grid"))).toBe(true);
  });

  it("keeps nodes without a classList (text nodes) in the capture", () => {
    expect(isIncludedInImage({})).toBe(true);
  });
});

describe("buildCaptureOptions", () => {
  it("passes pixel ratio and background color through", () => {
    const options = buildCaptureOptions(2, "rgb(255, 255, 255)");

    expect(options.pixelRatio).toBe(2);
    expect(options.backgroundColor).toBe("rgb(255, 255, 255)");
  });

  it("uses the action-button filter", () => {
    const options = buildCaptureOptions(1, "#fff");

    expect(options.filter(nodeWithClasses("result-action"))).toBe(false);
    expect(options.filter(nodeWithClasses("result-grid"))).toBe(true);
  });

  it("removes the outline from the captured root so focus rings stay out of the image", () => {
    expect(buildCaptureOptions(1, "#fff").style).toEqual({ outline: "none" });
  });
});
