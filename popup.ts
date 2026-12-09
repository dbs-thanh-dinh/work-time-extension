/**
 * popup.ts
 * Main controller for Work Time Calculator popup UI
 */

import { parseInput, calculate } from "./utils/calculator.js";
import { renderResultHtml, renderEmptyHtml, buildResultText, buildResultSummary, buildResultStatus } from "./utils/result-view.js";
import { resolveInitialSource } from "./utils/initial-source.js";
import { debounce } from "./utils/debounce.js";
import { buildCaptureOptions, buildResultImageFileName, ICaptureOptions } from "./utils/share-result.js";
import { resolveUndoText } from "./utils/undo-clear.js";
import { withTimeout } from "./utils/with-timeout.js";

/** Shape of the html-to-image global loaded from vendor/html-to-image.js */
interface IHtmlToImage {
  toBlob(node: HTMLElement, options: ICaptureOptions): Promise<Blob | null>;
}

interface IWindowWithHtmlToImage extends Window {
  htmlToImage?: IHtmlToImage;
}

// ── DOM refs ──────────────────────────────────────────────────────────────────
const statusBanner = document.getElementById("status-banner") as HTMLDivElement;
const statusText   = document.getElementById("status-text")   as HTMLSpanElement;
const textarea     = document.getElementById("data-input")     as HTMLTextAreaElement;
const btnCalc      = document.getElementById("btn-calc")       as HTMLButtonElement;
const btnClear     = document.getElementById("btn-clear")      as HTMLButtonElement;
const btnPaste     = document.getElementById("btn-paste")      as HTMLButtonElement;
const btnUndo      = document.getElementById("btn-undo")       as HTMLButtonElement;
const resultCard   = document.getElementById("result-card")    as HTMLDivElement;
const resultSummary = document.getElementById("result-summary") as HTMLParagraphElement;
const toastEl      = document.getElementById("toast")          as HTMLDivElement;

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(msg: string, type: "info" | "success" | "error" = "info") {
  toastEl.textContent = msg;
  toastEl.className = `toast toast--${type} toast--show`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("toast--show");
  }, 2200);
}

// ── Status banner ─────────────────────────────────────────────────────────────
function setStatus(msg: string, type: "ok" | "warn" | "neutral") {
  statusText.textContent = msg;
  statusBanner.className = `status-banner status-banner--${type}`;
}

// ── Storage helpers ───────────────────────────────────────────────────────────
const STORAGE_KEY_INPUT = "wtc_last_input";

// Storage can be unavailable (e.g. outside the extension runtime): failures must not block the popup
function saveInput(text: string) {
  try {
    chrome.storage.local.set({ [STORAGE_KEY_INPUT]: text });
  } catch {
    // Not saved: the text stays in the textarea for this session only
  }
}

function removeSavedInput() {
  try {
    chrome.storage.local.remove(STORAGE_KEY_INPUT);
  } catch {
    // Nothing to remove when storage is unavailable
  }
}

function loadSavedInput(): Promise<string> {
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(STORAGE_KEY_INPUT, (res) => {
        // res can be undefined when the call failed (chrome.runtime.lastError)
        resolve((res?.[STORAGE_KEY_INPUT] as string) || "");
      });
    } catch {
      resolve("");
    }
  });
}

// ── Calculate & render ────────────────────────────────────────────────────────
/** Plain-text summary of the last successful result, used by the copy button */
let lastResultText = "";

/**
 * silent: used by live calculation while typing. No toasts, and empty input
 * just clears the card instead of complaining.
 */
function runCalculation(options: { silent?: boolean } = {}) {
  const { silent = false } = options;
  const raw = textarea.value.trim();
  if (!raw) {
    if (silent) {
      resultCard.innerHTML = "";
      resultCard.classList.remove("result-card--visible");
      resultSummary.textContent = "";
      // Cleared by hand: drop the saved copy too, so it is not restored on next open
      removeSavedInput();
      setStatus("Chưa có dữ liệu", "neutral");
    } else {
      showToast("Chưa có dữ liệu để tính!", "error");
    }
    return;
  }

  // Parse the untrimmed text so reported line numbers match the textarea
  const { validLines, skippedCount, invalidLines } = parseInput(textarea.value);

  if (validLines.length === 0) {
    resultCard.innerHTML = renderEmptyHtml(invalidLines);
    resultCard.classList.add("result-card--visible");
    resultSummary.textContent = "";
    // Without this the banner would keep an earlier "Đã tính" next to the error card
    setStatus("Không có dòng hợp lệ, xem chi tiết bên dưới", "warn");
    return;
  }

  const result = calculate(validLines);
  lastResultText = buildResultText(result);
  resultCard.innerHTML = renderResultHtml(result, skippedCount, invalidLines);
  resultCard.classList.add("result-card--visible");
  resultSummary.textContent = buildResultSummary(result);
  setStatus(buildResultStatus(result), "ok");
  // Save untrimmed so line numbers stay consistent after restore
  saveInput(textarea.value);
  if (!silent) showToast("Tính toán thành công", "success");
}

// ── Clipboard ─────────────────────────────────────────────────────────────────
async function readClipboard(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return "";
  }
}

async function pasteFromClipboard() {
  const text = await readClipboard();
  if (!text.trim()) {
    showToast("Clipboard đang trống", "error");
    return;
  }
  textarea.value = text;
  hideUndo();
  // Status banner is already a live region; a toast with the same text would be read twice
  setStatus("Đã dán từ clipboard", "ok");
  autoCalcIfValid(text);
}

function autoCalcIfValid(text: string) {
  const { validLines } = parseInput(text);
  if (validLines.length > 0) {
    runCalculation();
  } else {
    // Show the invalid-line report instead of leaving a stale card on screen
    runCalculation({ silent: true });
  }
}

// ── Copy result ───────────────────────────────────────────────────────────────
async function copyResult() {
  if (!lastResultText) return;
  try {
    await navigator.clipboard.writeText(lastResultText);
    showToast("Đã sao chép kết quả", "success");
  } catch {
    showToast("Không sao chép được", "error");
  }
}

// ── Share result as image ─────────────────────────────────────────────────────
/** Starts the capture; the returned promise is handed to the clipboard before it resolves */
function captureResultBlob(): Promise<Blob> {
  const htmlToImage = (window as IWindowWithHtmlToImage).htmlToImage;
  if (!htmlToImage) return Promise.reject(new Error("html-to-image chưa được tải"));

  // Use the card's own background so dark mode is captured correctly
  const backgroundColor = getComputedStyle(resultCard).backgroundColor;
  const options = buildCaptureOptions(window.devicePixelRatio || 1, backgroundColor);
  return htmlToImage.toBlob(resultCard, options).then((blob) => {
    if (!blob) throw new Error("Không tạo được ảnh");
    return blob;
  });
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Revoke after the download has been handed to the browser
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let isSharing = false;

async function shareResultImage() {
  if (!lastResultText || isSharing) return;
  isSharing = true;
  // Move focus to the result card so the captured area is the one announced
  resultCard.focus();

  try {
    // Pass the capture promise straight into ClipboardItem, inside the click gesture.
    // Font embedding can take a while, and awaiting it first could lose user activation.
    const blobPromise = captureResultBlob();
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
      showToast("Đã sao chép ảnh kết quả", "success");
    } catch {
      // Clipboard write failed: if the capture itself failed, report that instead
      let blob: Blob;
      try {
        blob = await blobPromise;
      } catch {
        showToast("Không chụp được ảnh kết quả", "error");
        return;
      }
      // Clipboard refuses images: save the file instead of losing the capture
      downloadBlob(blob, buildResultImageFileName(new Date()));
      showToast("Không ghi được clipboard, đã tải file ảnh", "info");
    }
  } finally {
    isSharing = false;
  }
}

// ── Clear & undo ──────────────────────────────────────────────────────────────
/** Text removed by the last Clear, kept so it can be restored; null when there is nothing to undo */
let undoText: string | null = null;
let undoTimer: ReturnType<typeof setTimeout> | null = null;
/** How long the undo button stays available after Clear */
const UNDO_WINDOW_MS = 5000;

function hideUndo() {
  if (undoTimer) clearTimeout(undoTimer);
  undoTimer = null;
  undoText = null;
  btnUndo.hidden = true;
}

function showUndo() {
  if (undoTimer) clearTimeout(undoTimer);
  btnUndo.hidden = false;
  undoTimer = setTimeout(expireUndo, UNDO_WINDOW_MS);
}

/** Hide after the window, but keep the button while keyboard focus is on it */
function expireUndo() {
  if (document.activeElement === btnUndo) {
    undoTimer = setTimeout(expireUndo, UNDO_WINDOW_MS);
    return;
  }
  hideUndo();
}

function clearAll() {
  undoText = resolveUndoText(undoText, textarea.value);
  textarea.value = "";
  resultCard.innerHTML = "";
  resultCard.classList.remove("result-card--visible");
  resultSummary.textContent = "";
  setStatus("Đã xóa dữ liệu", "neutral");
  if (undoText === null) {
    hideUndo();
  } else {
    showUndo();
  }
  removeSavedInput();
}

function undoClear() {
  if (undoText === null) return;
  const restored = undoText;
  // Focus the textarea first: hiding the button while it has focus would drop focus to <body>
  textarea.focus();
  hideUndo();
  textarea.value = restored;
  setStatus("Đã khôi phục dữ liệu", "ok");
  // Saved even when it has no valid line, so the text survives the next open
  saveInput(restored);
  runCalculation({ silent: true });
}

// ── Init ──────────────────────────────────────────────────────────────────────
/** Longest wait for the clipboard before opening without it (the read can stay pending) */
const CLIPBOARD_TIMEOUT_MS = 1500;

async function init() {
  try {
    const clipText = await withTimeout(readClipboard(), CLIPBOARD_TIMEOUT_MS, "");
    const saved = await loadSavedInput();
    const source = resolveInitialSource(clipText, saved);

    switch (source.kind) {
      case "clipboard":
        textarea.value = source.text;
        setStatus("Đã đọc dữ liệu từ clipboard", "ok");
        runCalculation();
        return;
      case "saved":
        textarea.value = source.text;
        setStatus("Dữ liệu lần trước", "neutral");
        return;
      case "none":
        setStatus("Không có dữ liệu clipboard — vui lòng dán bên dưới", "warn");
        return;
    }
  } catch {
    // Storage or clipboard unavailable: say so instead of leaving "Đang khởi động…" on screen
    setStatus("Không đọc được dữ liệu khi mở, vui lòng dán bên dưới", "warn");
  }
}

// ── Event listeners ───────────────────────────────────────────────────────────
btnCalc.addEventListener("click", () => runCalculation());

// Live calculation: wait until typing pauses so partial values are not reported as errors mid-word
const autoCalculate = debounce(() => runCalculation({ silent: true }), 300);
textarea.addEventListener("input", () => {
  // Typing after a Clear means the old text is no longer the right thing to restore
  hideUndo();
  autoCalculate();
});
btnClear.addEventListener("click", clearAll);
btnUndo.addEventListener("click", undoClear);
btnPaste.addEventListener("click", pasteFromClipboard);

// The card's content is re-rendered on every calculation, so listen on the container
resultCard.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  if (e.target.closest(".result-copy")) {
    copyResult();
  } else if (e.target.closest(".result-share")) {
    shareResultImage();
  }
});

textarea.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    runCalculation();
  }
});

// ── Boot ──────────────────────────────────────────────────────────────────────
init();
