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
    // "±00:00" keeps exact-match apart from 00:00, which means a rest day
    return { label: "Đúng giờ", value: "±00:00", cssClass: "diff--neutral" };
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

/** Inline SVG icons: emoji render differently across OS, so they are not used here */
const ICON_COPY = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const ICON_IMAGE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
const ICON_WARNING = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;

/** Status-banner text after a successful calculation, so it matches the card instead of a stale message */
export function buildResultStatus(result: ICalcResult): string {
  return `Đã tính: ${result.workDays} ngày công`;
}

/** Short spoken summary for the screen-reader live region, e.g. "Dư +00:37, 5 ngày công" */
export function buildResultSummary(result: ICalcResult): string {
  const diff = getDiffDisplay(result);
  return `${diff.label} ${diff.value}, ${result.workDays} ngày công`;
}

/**
 * Render the result card: header with copy and share-image buttons, the Dư/Thiếu hero,
 * then the three supporting figures. The card itself is not a live region;
 * the summary from buildResultSummary is announced separately.
 *
 * skippedCount is parseInput's total: rest days (00:00) plus invalid lines.
 * Invalid lines are listed below, so only the rest-day share is shown as a notice.
 */
export function renderResultHtml(
  result: ICalcResult,
  skippedCount: number,
  invalidLines: IInvalidLine[] = [],
): string {
  const totalFormatted    = formatMinutes(result.totalMinutes);
  const requiredFormatted = formatMinutes(result.requiredMinutes);
  const diff              = getDiffDisplay(result);
  // skippedCount also includes the invalid lines, which are already listed below
  const restDayCount      = Math.max(0, skippedCount - invalidLines.length);

  return `
    <div class="result-head">
      <span class="result-head__title">Kết quả</span>
      <div class="result-head__actions">
        <button type="button" class="result-action result-copy" aria-label="Sao chép kết quả" title="Sao chép kết quả">${ICON_COPY}</button>
        <button type="button" class="result-action result-share" aria-label="Chia sẻ ảnh kết quả" title="Chia sẻ ảnh kết quả">${ICON_IMAGE}</button>
      </div>
    </div>
    <div class="result-hero ${diff.cssClass}">
      <span class="result-hero__label">${diff.label}</span>
      <span class="result-hero__value">${diff.value}</span>
    </div>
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
    </div>
    ${restDayCount > 0 ? `<p class="result-skipped">Đã bỏ qua ${restDayCount} dòng ngày nghỉ (00:00)</p>` : ""}
    ${renderInvalidLinesHtml(invalidLines)}
  `;
}

/** Render the message shown when no valid HH:mm line is found */
export function renderEmptyHtml(invalidLines: IInvalidLine[] = []): string {
  return `
      <div class="result-empty">
        <span class="result-empty__icon">${ICON_WARNING}</span>
        <p>Không tìm thấy dữ liệu hợp lệ.</p>
        <p class="result-empty__hint">Định dạng cần là HH:mm (ví dụ: 08:30)</p>
        ${renderInvalidLinesHtml(invalidLines)}
      </div>`;
}
