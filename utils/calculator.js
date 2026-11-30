/**
 * calculator.ts
 * Core logic for Work Time Calculator Extension
 * Parses HH:mm time entries and calculates work day stats
 */
/** Standard working hours per day (fixed at 8h) */
export const HOURS_PER_DAY = 8;
/**
 * Parse raw text input, extract valid HH:mm lines.
 * Skips: empty lines, 00:00, invalid formats.
 */
export function parseInput(text) {
    const validLines = [];
    const invalidLines = [];
    let skippedCount = 0;
    text.split(/\r?\n/).forEach((rawLine, index) => {
        const line = rawLine.trim();
        // Blank lines are ignored, but still counted in the line number
        if (line.length === 0)
            return;
        if (!/^\d{1,2}:\d{2}$/.test(line)) {
            skippedCount++;
            invalidLines.push({ lineNumber: index + 1, text: line });
            return;
        }
        const [hStr, mStr] = line.split(":");
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        if (h < 0 || h > 23 || m < 0 || m > 59) {
            skippedCount++;
            invalidLines.push({ lineNumber: index + 1, text: line });
            return;
        }
        // 00:00 → skip entirely (not reported as invalid)
        if (h === 0 && m === 0) {
            skippedCount++;
            return;
        }
        validLines.push(line);
    });
    return { validLines, skippedCount, invalidLines };
}
/**
 * Calculate work stats from valid HH:mm lines.
 */
export function calculate(lines) {
    const workDays = lines.length;
    let totalMinutes = 0;
    for (const line of lines) {
        const [hStr, mStr] = line.split(":");
        totalMinutes += parseInt(hStr, 10) * 60 + parseInt(mStr, 10);
    }
    const requiredMinutes = workDays * HOURS_PER_DAY * 60;
    const diffMinutes = totalMinutes - requiredMinutes;
    const isOvertime = diffMinutes >= 0;
    return { workDays, totalMinutes, requiredMinutes, diffMinutes, isOvertime };
}
/**
 * Format total minutes into HH:mm string.
 */
export function formatMinutes(totalMinutes) {
    const abs = Math.abs(totalMinutes);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    const sign = totalMinutes < 0 ? "-" : "";
    return `${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
