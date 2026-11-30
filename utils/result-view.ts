/**
 * result-view.ts
 * Pure HTML builders for the result card (no DOM access, testable)
 */

import { ICalcResult, formatMinutes } from "./calculator.js";

/** Render the result grid shown after a successful calculation */
export function renderResultHtml(result: ICalcResult, skippedCount: number): string {
  const totalFormatted    = formatMinutes(result.totalMinutes);
  const requiredFormatted = formatMinutes(result.requiredMinutes);
  const diffFormatted     = formatMinutes(Math.abs(result.diffMinutes));
  const diffSign          = result.isOvertime ? "+" : "-";
  const diffLabel         = result.isOvertime ? "Dư" : "Thiếu";
  const diffClass         = result.isOvertime ? "diff--over" : "diff--under";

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
      <div class="result-item result-item--highlight ${diffClass}">
        <span class="result-item__label">${diffLabel}</span>
        <span class="result-item__value">${diffSign}${diffFormatted}</span>
      </div>
    </div>
    ${skippedCount > 0 ? `<p class="result-skipped">Đã bỏ qua ${skippedCount} dòng không hợp lệ</p>` : ""}
  `;
}

/** Render the message shown when no valid HH:mm line is found */
export function renderEmptyHtml(): string {
  return `
      <div class="result-empty">
        <span class="result-empty__icon">⚠️</span>
        <p>Không tìm thấy dữ liệu hợp lệ.</p>
        <p class="result-empty__hint">Định dạng cần là HH:mm (ví dụ: 08:30)</p>
      </div>`;
}
