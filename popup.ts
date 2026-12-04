/**
 * popup.ts
 * Main controller for Work Time Calculator popup UI
 */

import { parseInput, calculate } from "./utils/calculator.js";
import { renderResultHtml, renderEmptyHtml, buildResultText, buildResultSummary } from "./utils/result-view.js";
import { resolveInitialSource } from "./utils/initial-source.js";
import { debounce } from "./utils/debounce.js";
import { buildCaptureOptions, buildResultImageFileName, ICaptureOptions } from "./utils/share-result.js";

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

function saveInput(text: string) {
  chrome.storage.local.set({ [STORAGE_KEY_INPUT]: text });
}

function loadSavedInput(): Promise<string> {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEY_INPUT, (res) => {
      resolve((res[STORAGE_KEY_INPUT] as string) || "");
    });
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
      chrome.storage.local.remove(STORAGE_KEY_INPUT);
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
    return;
  }

  const result = calculate(validLines);
  lastResultText = buildResultText(result);
  resultCard.innerHTML = renderResultHtml(result, skippedCount, invalidLines);
  resultCard.classList.add("result-card--visible");
  resultSummary.textContent = buildResultSummary(result);
  // Save untrimmed so line numbers stay consistent after restore
  saveInput(textarea.value);
  if (!silent) showToast("Tính toán thành công ✓", "success");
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
    showToast("Đã sao chép kết quả ✓", "success");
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
      showToast("Đã sao chép ảnh kết quả ✓", "success");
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

// ── Clear ─────────────────────────────────────────────────────────────────────
function clearAll() {
  textarea.value = "";
  resultCard.innerHTML = "";
  resultCard.classList.remove("result-card--visible");
  resultSummary.textContent = "";
  setStatus("Đã xóa dữ liệu", "neutral");
  chrome.storage.local.remove(STORAGE_KEY_INPUT);
}

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  const clipText = await readClipboard();
  const saved = await loadSavedInput();
  const source = resolveInitialSource(clipText, saved);

  switch (source.kind) {
    case "clipboard":
      textarea.value = source.text;
      setStatus("Đã đọc dữ liệu từ clipboard ✓", "ok");
      runCalculation();
      return;
    case "saved":
      textarea.value = source.text;
      setStatus("Dữ liệu lần trước", "neutral");
      return;
    case "none":
      setStatus("Không có dữ liệu clipboard — vui lòng paste bên dưới", "warn");
      return;
  }
}

// ── Event listeners ───────────────────────────────────────────────────────────
btnCalc.addEventListener("click", () => runCalculation());

// Live calculation: wait until typing pauses so partial values are not reported as errors mid-word
const autoCalculate = debounce(() => runCalculation({ silent: true }), 300);
textarea.addEventListener("input", () => autoCalculate());
btnClear.addEventListener("click", clearAll);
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
