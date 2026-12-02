/**
 * result-view.ts
 * Pure HTML builders for the result card (no DOM access, testable)
 */

import { ICalcResult, IInvalidLine, formatMinutes } from "./calculator.js";

/** Max invalid lines listed in the card; the rest are summarized */
const MAX_SHOWN_INVALID_LINES = 10;
/** Max characters of a line's text shown in the card */
const MAX_INVALID_TEXT_LENGTH = 40;

/**
 * Escape text for safe insertion into HTML.
 * `&` must be replaced first so it does not double-escape the others.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Render the list of invalid lines, or an empty string when there are none */
export function renderInvalidLinesHtml(invalidLines: IInvalidLine[]): string {
  if (invalidLines.length === 0) return "";

  const shown = invalidLines.slice(0, MAX_SHOWN_INVALID_LINES);
  const hiddenCount = invalidLines.length - shown.length;

  const items = shown.map(({ lineNumber, text }) => {
    const shortText = text.length > MAX_INVALID_TEXT_LENGTH
      ? text.slice(0, MAX_INVALID_TEXT_LENGTH) + "…"
      : text;
    return `<li>Dòng ${lineNumber}: <code>${escapeHtml(shortText)}</code></li>`;
  });

  if (hiddenCount > 0) {
    items.push(`<li class="result-invalid__more">và ${hiddenCount} dòng khác</li>`);
  }

  return `<ul class="result-invalid">${items.join("")}</ul>`;
}

interface IDiffDisplay {
  label: string;
  value: string;
  cssClass: string;
}

/** Shared by the card and the copied text so both always show the same difference */
function getDiffDisplay(result: ICalcResult): IDiffDisplay {
  // Exact match: neither surplus nor shortfall, so no Dư/Thiếu label
  if (result.diffMinutes === 0) {
    return { label: "Đúng giờ", value: "00:00", cssClass: "diff--neutral" };
  }

  const sign = result.isOvertime ? "+" : "-";
  return {
    label: result.isOvertime ? "Dư" : "Thiếu",
    value: `${sign}${formatMinutes(Math.abs(result.diffMinutes))}`,
    cssClass: result.isOvertime ? "diff--over" : "diff--under",
  };
}

/** Plain-text summary for the copy button (no HTML) */
export function buildResultText(result: ICalcResult): string {
  const diff = getDiffDisplay(result);
  return [
    `Ngày công: ${result.workDays}`,
    `Tổng giờ: ${formatMinutes(result.totalMinutes)}`,
    `Giờ chuẩn: ${formatMinutes(result.requiredMinutes)}`,
    `${diff.label}: ${diff.value}`,
  ].join("\n");
}

/** Render the result grid shown after a successful calculation */
export function renderResultHtml(
  result: ICalcResult,
  skippedCount: number,
  invalidLines: IInvalidLine[] = [],
): string {
  const totalFormatted    = formatMinutes(result.totalMinutes);
  const requiredFormatted = formatMinutes(result.requiredMinutes);
  const diff              = getDiffDisplay(result);

  return `
    <div class="result-grid">
      <div class="result-item">
        <span class="result-item__label">Ngày công</span>
        <span class="result-item__value">${result.workDays}</span>
      </div>
      <div class="result-item">
        <span class="result-item__label">Tổng giờ</span>
        <span class="result-item__value">${totalFormatted}</span>
      </div>
      <div class="result-item">
        <span class="result-item__label">Giờ chuẩn</span>
        <span class="result-item__value result-item__value--muted">${requiredFormatted}</span>
      </div>
      <div class="result-item result-item--highlight ${diff.cssClass}">
        <span class="result-item__label">${diff.label}</span>
        <span class="result-item__value">${diff.value}</span>
      </div>
    </div>
    ${skippedCount > 0 ? `<p class="result-skipped">Đã bỏ qua ${skippedCount} dòng (không hợp lệ hoặc 00:00)</p>` : ""}
    ${renderInvalidLinesHtml(invalidLines)}
    <button type="button" class="result-copy">📄 Sao chép kết quả</button>
  `;
}

/** Render the message shown when no valid HH:mm line is found */
export function renderEmptyHtml(invalidLines: IInvalidLine[] = []): string {
  return `
      <div class="result-empty">
        <span class="result-empty__icon">⚠️</span>
        <p>Không tìm thấy dữ liệu hợp lệ.</p>
        <p class="result-empty__hint">Định dạng cần là HH:mm (ví dụ: 08:30)</p>
        ${renderInvalidLinesHtml(invalidLines)}
      </div>`;
}
