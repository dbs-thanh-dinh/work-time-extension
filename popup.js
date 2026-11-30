/**
 * popup.ts
 * Main controller for Work Time Calculator popup UI
 */
import { parseInput, calculate } from "./utils/calculator.js";
import { renderResultHtml, renderEmptyHtml } from "./utils/result-view.js";
import { resolveInitialSource } from "./utils/initial-source.js";
// ── DOM refs ──────────────────────────────────────────────────────────────────
const statusBanner = document.getElementById("status-banner");
const statusText = document.getElementById("status-text");
const textarea = document.getElementById("data-input");
const btnCalc = document.getElementById("btn-calc");
const btnClear = document.getElementById("btn-clear");
const btnPaste = document.getElementById("btn-paste");
const resultCard = document.getElementById("result-card");
const toastEl = document.getElementById("toast");
// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = "info") {
    toastEl.textContent = msg;
    toastEl.className = `toast toast--${type} toast--show`;
    if (toastTimer)
        clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.classList.remove("toast--show");
    }, 2200);
}
// ── Status banner ─────────────────────────────────────────────────────────────
function setStatus(msg, type) {
    statusText.textContent = msg;
    statusBanner.className = `status-banner status-banner--${type}`;
}
// ── Storage helpers ───────────────────────────────────────────────────────────
const STORAGE_KEY_INPUT = "wtc_last_input";
function saveInput(text) {
    chrome.storage.local.set({ [STORAGE_KEY_INPUT]: text });
}
function loadSavedInput() {
    return new Promise((resolve) => {
        chrome.storage.local.get(STORAGE_KEY_INPUT, (res) => {
            resolve(res[STORAGE_KEY_INPUT] || "");
        });
    });
}
// ── Calculate & render ────────────────────────────────────────────────────────
function runCalculation() {
    const raw = textarea.value.trim();
    if (!raw) {
        showToast("Chưa có dữ liệu để tính!", "error");
        return;
    }
    // Parse the untrimmed text so reported line numbers match the textarea
    const { validLines, skippedCount, invalidLines } = parseInput(textarea.value);
    if (validLines.length === 0) {
        resultCard.innerHTML = renderEmptyHtml(invalidLines);
        resultCard.classList.add("result-card--visible");
        return;
    }
    const result = calculate(validLines);
    resultCard.innerHTML = renderResultHtml(result, skippedCount, invalidLines);
    resultCard.classList.add("result-card--visible");
    // Save untrimmed so line numbers stay consistent after restore
    saveInput(textarea.value);
    showToast("Tính toán thành công ✓", "success");
}
// ── Clipboard ─────────────────────────────────────────────────────────────────
async function readClipboard() {
    try {
        return await navigator.clipboard.readText();
    }
    catch {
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
    setStatus("Đã dán từ clipboard", "ok");
    showToast("Đã dán từ clipboard", "info");
    autoCalcIfValid(text);
}
function autoCalcIfValid(text) {
    const { validLines } = parseInput(text);
    if (validLines.length > 0) {
        runCalculation();
    }
}
// ── Clear ─────────────────────────────────────────────────────────────────────
function clearAll() {
    textarea.value = "";
    resultCard.innerHTML = "";
    resultCard.classList.remove("result-card--visible");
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
            showToast("Đã đọc clipboard", "info");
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
btnCalc.addEventListener("click", runCalculation);
btnClear.addEventListener("click", clearAll);
btnPaste.addEventListener("click", pasteFromClipboard);
textarea.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        runCalculation();
    }
});
// ── Boot ──────────────────────────────────────────────────────────────────────
init();
