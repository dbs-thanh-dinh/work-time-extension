import { describe, it, expect } from "vitest";
import { calculate, parseInput } from "../utils/calculator.js";
import {
  buildResultStatus,
  buildResultSummary,
  buildResultText,
  escapeHtml,
  renderInvalidLinesHtml,
  renderResultHtml,
  renderEmptyHtml,
} from "../utils/result-view.js";

describe("buildResultText", () => {
  it("builds a plain-text summary matching the card labels (overtime)", () => {
    const text = buildResultText(
      calculate(["08:00", "08:00", "08:00", "08:00", "08:37"]),
    );

    expect(text).toBe(
      "Ngày công: 5\nTổng giờ: 40:37\nGiờ chuẩn: 40:00\nDư: +00:37",
    );
  });

  it("uses the Thiếu label with a minus sign for shortfall", () => {
    const text = buildResultText(calculate(["07:00"]));

    expect(text).toBe(
      "Ngày công: 1\nTổng giờ: 07:00\nGiờ chuẩn: 08:00\nThiếu: -01:00",
    );
  });

  it("uses the neutral label and ±00:00 when the total exactly matches", () => {
    const text = buildResultText(calculate(["08:00"]));

    expect(text).toBe(
      "Ngày công: 1\nTổng giờ: 08:00\nGiờ chuẩn: 08:00\nĐúng giờ: ±00:00",
    );
  });

  it("contains no HTML", () => {
    expect(buildResultText(calculate(["08:00"]))).not.toMatch(/[<>]/);
  });
});

describe("buildResultSummary", () => {
  it("speaks the Dư label, signed difference and work days (overtime)", () => {
    expect(
      buildResultSummary(calculate(["08:00", "08:00", "08:00", "08:00", "08:37"])),
    ).toBe("Dư +00:37, 5 ngày công");
  });

  it("speaks the Thiếu label with a minus sign for shortfall", () => {
    expect(buildResultSummary(calculate(["07:00"]))).toBe("Thiếu -01:00, 1 ngày công");
  });

  it("speaks the neutral label and ±00:00 when the total exactly matches", () => {
    expect(buildResultSummary(calculate(["08:00"]))).toBe("Đúng giờ ±00:00, 1 ngày công");
  });

  it("contains no HTML", () => {
    expect(buildResultSummary(calculate(["08:00"]))).not.toMatch(/[<>]/);
  });
});

describe("buildResultStatus", () => {
  it("names the work days so the status line agrees with the card", () => {
    expect(buildResultStatus(calculate(["08:00", "08:30"]))).toBe("Đã tính: 2 ngày công");
  });

  it("uses the same wording for a single day", () => {
    expect(buildResultStatus(calculate(["07:00"]))).toBe("Đã tính: 1 ngày công");
  });

  it("contains no HTML", () => {
    expect(buildResultStatus(calculate(["08:00"]))).not.toMatch(/[<>]/);
  });
});

describe("escapeHtml", () => {
  it("escapes all HTML special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });

  it("escapes & first so existing entities are not decoded twice", () => {
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
  });

  it("leaves plain text unchanged", () => {
    expect(escapeHtml("08:30")).toBe("08:30");
  });
});

describe("renderInvalidLinesHtml", () => {
  it("returns an empty string when there are no invalid lines", () => {
    expect(renderInvalidLinesHtml([])).toBe("");
  });

  it("lists each invalid line with its line number", () => {
    const html = renderInvalidLinesHtml([
      { lineNumber: 3, text: "8.5" },
      { lineNumber: 7, text: "abc" },
    ]);

    expect(html).toContain('<ul class="result-invalid">');
    expect(html).toContain("<li>Dòng 3: <code>8.5</code></li>");
    expect(html).toContain("<li>Dòng 7: <code>abc</code></li>");
  });

  it("escapes HTML in user-provided text so it cannot inject markup", () => {
    const html = renderInvalidLinesHtml([
      { lineNumber: 1, text: "<img src=x onerror=alert(1)>" },
    ]);

    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("truncates very long text so the card does not break", () => {
    const longText = "a".repeat(60);
    const html = renderInvalidLinesHtml([{ lineNumber: 1, text: longText }]);

    expect(html).toContain("a".repeat(40) + "…");
    expect(html).not.toContain("a".repeat(41));
  });

  it("shows at most 10 lines and a summary of the rest", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      lineNumber: i + 1,
      text: `bad${i + 1}`,
    }));
    const html = renderInvalidLinesHtml(many);

    expect(html).toContain("Dòng 10: <code>bad10</code>");
    expect(html).not.toContain("Dòng 11");
    expect(html).toContain("và 2 dòng khác");
  });

  it("does not show the summary when there are 10 or fewer lines", () => {
    const ten = Array.from({ length: 10 }, (_, i) => ({
      lineNumber: i + 1,
      text: "bad",
    }));

    expect(renderInvalidLinesHtml(ten)).not.toContain("dòng khác");
  });
});

describe("renderResultHtml", () => {
  it("shows work days, totals and overtime label/class", () => {
    const html = renderResultHtml(
      calculate(["08:00", "08:00", "08:00", "08:00", "08:37"]),
      0,
    );

    expect(html).toContain('result-item__value">5</span>');
    expect(html).toContain('result-item__value">40:37</span>');
    expect(html).toContain('result-item__value result-item__value--muted">40:00</span>');
    expect(html).toContain("diff--over");
    expect(html).toContain(">Dư</span>");
    expect(html).toContain('result-hero__value">+00:37</span>');
    expect(html).not.toContain("diff--under");
  });

  it("shows shortfall label/class with a minus sign", () => {
    const html = renderResultHtml(calculate(["07:00"]), 0);

    expect(html).toContain("diff--under");
    expect(html).toContain(">Thiếu</span>");
    expect(html).toContain('result-hero__value">-01:00</span>');
    expect(html).not.toContain("diff--over");
  });

  it("shows zero difference as ±00:00 with a neutral label (no Dư/Thiếu)", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain('result-hero__value">±00:00</span>');
    expect(html).toContain(">Đúng giờ</span>");
    expect(html).toContain("diff--neutral");
    expect(html).not.toContain("diff--over");
    expect(html).not.toContain("diff--under");
    expect(html).not.toContain(">Dư</span>");
    expect(html).not.toContain(">Thiếu</span>");
  });

  it("shows the rest-day notice when 00:00 lines were skipped", () => {
    const html = renderResultHtml(calculate(["08:00"]), 2);

    expect(html).toContain("Đã bỏ qua 2 dòng ngày nghỉ (00:00)");
  });

  it("does not show the skipped notice when nothing was skipped", () => {
    expect(renderResultHtml(calculate(["08:00"]), 0)).not.toContain("result-skipped");
  });

  it("counts invalid lines only once: they are listed, not repeated in the skipped notice", () => {
    // Real parser output: 2 invalid lines and 1 rest day, skippedCount = 3
    const { validLines, skippedCount, invalidLines } = parseInput("08:00\n8.5\n00:00\nabc");
    const html = renderResultHtml(calculate(validLines), skippedCount, invalidLines);

    expect(html).toContain("Đã bỏ qua 1 dòng ngày nghỉ (00:00)");
    expect(html).not.toContain("Đã bỏ qua 3");
    expect(html).toContain("Dòng 2: <code>8.5</code>");
    expect(html).toContain("Dòng 4: <code>abc</code>");
  });

  it("shows no skipped notice when every skipped line was invalid", () => {
    const { validLines, skippedCount, invalidLines } = parseInput("08:00\n8.5");
    const html = renderResultHtml(calculate(validLines), skippedCount, invalidLines);

    expect(html).not.toContain("result-skipped");
    expect(html).toContain("Dòng 2: <code>8.5</code>");
  });

  it("lists invalid lines below the result when provided", () => {
    const html = renderResultHtml(calculate(["08:00"]), 1, [
      { lineNumber: 2, text: "8.5" },
    ]);

    expect(html).toContain("Dòng 2: <code>8.5</code>");
  });

  it("renders a copy button inside the result card", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain('class="result-action result-copy"');
  });

  it("renders a share-image button next to the copy button", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain('class="result-action result-share"');
    expect(html).toContain('aria-label="Chia sẻ ảnh kết quả"');
    expect(html.indexOf('class="result-action result-copy"')).toBeLessThan(
      html.indexOf('class="result-action result-share"'),
    );
  });

  it("groups both header buttons in one actions container", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);
    const actionsAt = html.indexOf('class="result-head__actions"');

    expect(actionsAt).toBeGreaterThan(-1);
    expect(actionsAt).toBeLessThan(html.indexOf('class="result-action result-copy"'));
    expect(actionsAt).toBeLessThan(html.indexOf('class="result-action result-share"'));
  });

  it("does not render an invalid-lines list when none are provided", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).not.toContain("result-invalid");
  });

  it("puts the Dư/Thiếu hero on the same element as its diff class", () => {
    const over = renderResultHtml(calculate(["08:00", "08:30"]), 0);
    const under = renderResultHtml(calculate(["07:00"]), 0);

    expect(over).toMatch(/<div class="result-hero diff--over">/);
    expect(under).toMatch(/<div class="result-hero diff--under">/);
  });

  it("renders the hero with the neutral class when the difference is zero", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toMatch(/<div class="result-hero diff--neutral">/);
  });

  it("renders exactly three supporting figures, with no duplicate diff item", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);
    const items = html.match(/class="result-item"/g) ?? [];

    expect(items).toHaveLength(3);
    expect(html).not.toContain("result-item--highlight");
  });

  it("places the copy button in the header, before the hero and grid", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);
    const copyAt = html.indexOf('class="result-action result-copy"');
    const heroAt = html.indexOf('class="result-hero');
    const gridAt = html.indexOf('class="result-grid"');

    expect(copyAt).toBeGreaterThan(-1);
    expect(copyAt).toBeLessThan(heroAt);
    expect(heroAt).toBeLessThan(gridAt);
  });

  it("gives the copy button an accessible name, since it has no visible text", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain('aria-label="Sao chép kết quả"');
  });

  it("uses inline SVG instead of emoji for the copy button", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain("<svg");
    expect(html).not.toContain("📄");
  });
});

describe("renderEmptyHtml", () => {
  it("shows the invalid-data message and expected format hint", () => {
    const html = renderEmptyHtml();

    expect(html).toContain("result-empty");
    expect(html).toContain("Không tìm thấy dữ liệu hợp lệ.");
    expect(html).toContain("Định dạng cần là HH:mm (ví dụ: 08:30)");
  });

  it("lists the invalid lines that caused the empty result", () => {
    const html = renderEmptyHtml([{ lineNumber: 1, text: "abc" }]);

    expect(html).toContain("result-empty");
    expect(html).toContain("Dòng 1: <code>abc</code>");
  });
});
