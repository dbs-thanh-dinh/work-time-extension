import { describe, it, expect } from "vitest";
import { calculate } from "../utils/calculator.js";
import { renderResultHtml, renderEmptyHtml } from "../utils/result-view.js";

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
    expect(html).toContain('result-item__value">+00:37</span>');
    expect(html).not.toContain("diff--under");
  });

  it("shows shortfall label/class with a minus sign", () => {
    const html = renderResultHtml(calculate(["07:00"]), 0);

    expect(html).toContain("diff--under");
    expect(html).toContain(">Thiếu</span>");
    expect(html).toContain('result-item__value">-01:00</span>');
    expect(html).not.toContain("diff--over");
  });

  it("shows zero difference as overtime (current behavior, see improvement-plan 1.6)", () => {
    const html = renderResultHtml(calculate(["08:00"]), 0);

    expect(html).toContain("diff--over");
    expect(html).toContain('result-item__value">+00:00</span>');
  });

  it("shows the skipped-lines notice only when skippedCount > 0", () => {
    const withSkipped = renderResultHtml(calculate(["08:00"]), 2);
    const withoutSkipped = renderResultHtml(calculate(["08:00"]), 0);

    expect(withSkipped).toContain("Đã bỏ qua 2 dòng không hợp lệ");
    expect(withoutSkipped).not.toContain("result-skipped");
  });
});

describe("renderEmptyHtml", () => {
  it("shows the invalid-data message and expected format hint", () => {
    const html = renderEmptyHtml();

    expect(html).toContain("result-empty");
    expect(html).toContain("Không tìm thấy dữ liệu hợp lệ.");
    expect(html).toContain("Định dạng cần là HH:mm (ví dụ: 08:30)");
  });
});
