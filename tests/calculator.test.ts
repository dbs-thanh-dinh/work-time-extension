import { describe, it, expect } from "vitest";
import { parseInput, calculate, formatMinutes, HOURS_PER_DAY } from "../utils/calculator.js";

describe("HOURS_PER_DAY", () => {
  it("is fixed at 8 hours per day", () => {
    expect(HOURS_PER_DAY).toBe(8);
  });
});

describe("parseInput", () => {
  it("returns all valid HH:mm lines in order with no skips", () => {
    expect(parseInput("08:30\n07:45\n08:20")).toEqual({
      validLines: ["08:30", "07:45", "08:20"],
      skippedCount: 0,
    });
  });

  it("trims surrounding whitespace and accepts CRLF line endings", () => {
    expect(parseInput("  08:30  \r\n07:45\r\n")).toEqual({
      validLines: ["08:30", "07:45"],
      skippedCount: 0,
    });
  });

  it("ignores empty lines without counting them as skipped", () => {
    expect(parseInput("08:30\n\n\n07:45")).toEqual({
      validLines: ["08:30", "07:45"],
      skippedCount: 0,
    });
  });

  it("returns nothing for empty input", () => {
    expect(parseInput("")).toEqual({ validLines: [], skippedCount: 0 });
  });

  it("skips every malformed line and counts them", () => {
    const input = [
      "08:30",   // valid
      "abc",     // not a time
      "8.5",     // decimal, not supported yet
      "08-30",   // wrong separator
      "8:5",     // minutes need 2 digits
      "123:00",  // hour has too many digits
      "-1:00",   // negative
      "08:30 17:00", // two values on one line
    ].join("\n");

    expect(parseInput(input)).toEqual({
      validLines: ["08:30"],
      skippedCount: 7,
    });
  });

  it("does not split tab-separated values (Excel multi-column paste)", () => {
    expect(parseInput("08:30\t17:00")).toEqual({
      validLines: [],
      skippedCount: 1,
    });
  });

  it("accepts a single-digit hour", () => {
    expect(parseInput("0:30\n00:30")).toEqual({
      validLines: ["0:30", "00:30"],
      skippedCount: 0,
    });
  });

  it("accepts 23:59 as the upper boundary", () => {
    expect(parseInput("23:59").validLines).toEqual(["23:59"]);
  });

  it("rejects hours above 23 and minutes above 59", () => {
    expect(parseInput("24:00\n08:60")).toEqual({
      validLines: [],
      skippedCount: 2,
    });
  });

  it("skips 00:00 entirely (treated as a day off)", () => {
    expect(parseInput("00:00\n08:00")).toEqual({
      validLines: ["08:00"],
      skippedCount: 1,
    });
  });
});

describe("calculate", () => {
  it("returns zero difference when total exactly equals required hours", () => {
    expect(calculate(["08:00", "08:00", "08:00"])).toEqual({
      workDays: 3,
      totalMinutes: 1440,
      requiredMinutes: 1440,
      diffMinutes: 0,
      isOvertime: true,
    });
  });

  it("reports overtime when total exceeds required hours", () => {
    // 08:39 + 07:46 + 08:20 = 1485 min, required = 3 * 480 = 1440
    expect(calculate(["08:39", "07:46", "08:20"])).toEqual({
      workDays: 3,
      totalMinutes: 1485,
      requiredMinutes: 1440,
      diffMinutes: 45,
      isOvertime: true,
    });
  });

  it("reports shortfall when total is below required hours", () => {
    expect(calculate(["07:00"])).toEqual({
      workDays: 1,
      totalMinutes: 420,
      requiredMinutes: 480,
      diffMinutes: -60,
      isOvertime: false,
    });
  });

  it("matches the example in README (5 days = 40:37, +00:37)", () => {
    const result = calculate(["08:00", "08:00", "08:00", "08:00", "08:37"]);
    expect(result.workDays).toBe(5);
    expect(formatMinutes(result.totalMinutes)).toBe("40:37");
    expect(formatMinutes(result.requiredMinutes)).toBe("40:00");
    expect(result.diffMinutes).toBe(37);
    expect(result.isOvertime).toBe(true);
  });

  it("returns all zeros and overtime=true for an empty list", () => {
    expect(calculate([])).toEqual({
      workDays: 0,
      totalMinutes: 0,
      requiredMinutes: 0,
      diffMinutes: 0,
      isOvertime: true,
    });
  });
});

describe("formatMinutes", () => {
  it.each([
    [0, "00:00"],
    [59, "00:59"],
    [60, "01:00"],
    [2437, "40:37"],
    [6000, "100:00"],
    [-60, "-01:00"],
    [-37, "-00:37"],
  ])("formats %i as %s", (input, expected) => {
    expect(formatMinutes(input)).toBe(expected);
  });
});

describe("end-to-end: parseInput -> calculate -> formatMinutes", () => {
  it("handles a raw Excel-like paste with one bad line", () => {
    const { validLines, skippedCount } = parseInput("08:39\n07:46\nxyz\n08:20");
    const result = calculate(validLines);

    expect(skippedCount).toBe(1);
    expect(result.workDays).toBe(3);
    expect(formatMinutes(result.totalMinutes)).toBe("24:45");
    expect(formatMinutes(Math.abs(result.diffMinutes))).toBe("00:45");
  });
});
