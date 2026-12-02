# Kế hoạch cải tiến — Work Time Calculator

> Tài liệu ghi lại kết quả phân tích dự án và các đề xuất cải tiến UI/UX, tính năng.
> Trạng thái: **đang triển khai** (Giai đoạn 1 và 2 phần lớn đã xong; Giai đoạn 3, 4 chưa làm).

---

## 1. Tổng quan dự án

Chrome Extension (Manifest V3) tính ngày công và tổng giờ làm việc từ dữ liệu `HH:mm` copy từ Excel.

| File | Vai trò |
|------|---------|
| `popup.html` | Giao diện popup |
| `popup.ts` / `popup.js` | Controller: DOM, clipboard, storage |
| `utils/calculator.ts` / `.js` | Logic thuần: parse, tính toán, format |
| `utils/result-view.ts` / `.js` | Tạo HTML thẻ kết quả (hàm thuần) |
| `utils/initial-source.ts` / `.js` | Chọn nguồn dữ liệu khi mở popup (hàm thuần) |
| `tests/` | Unit test (vitest) |
| `popup.css` | Style, có dark mode theo hệ thống |

Đã có unit test (vitest) và lint (ESLint). Chưa có CI.

---

## 2. Vấn đề đã phát hiện

### 2.1. Lỗi kỹ thuật

- ✅ (đã sửa, mục 1.1) **[BUG] Font không tải.** `@import url(...)` (Google Fonts) trong `popup.css` nằm sau `:root` và `@media`. CSS chỉ chấp nhận `@import` ở đầu file, nên trình duyệt bỏ qua. Giao diện luôn rơi về `Segoe UI`.
- ✅ (đã sửa: 52 test, ESLint, typecheck) **Thiếu test.** `package.json` chỉ có script `build`. `CLAUDE.md` yêu cầu lint + test + typecheck trước khi tạo PR nhưng hiện chưa thể thực hiện.
- ✅ (đã sửa, mục 1.4) **Script `clean` không chạy trên Windows** (`rm -f` không có trong cmd/PowerShell).

### 2.2. Vi phạm quy ước đặt tên (`CLAUDE.md`)

- ✅ (đã sửa, mục 1.5) Interface phải có tiền tố `I`: `ParseResult` → `IParseResult`, `CalcResult` → `ICalcResult`, `InitialSource` → `IInitialSource`.

### 2.3. Trải nghiệm người dùng

- ✅ (đã sửa, mục 2.1) Khi có dòng sai định dạng, chỉ hiện "Đã bỏ qua N dòng", không chỉ ra dòng nào.
- ✅ (một phần, mục 2.5) Dòng `00:00` bị bỏ hẳn khỏi số ngày công (ngày nghỉ/nghỉ phép). Đã có ghi chú trong UI và README; chưa có tùy chọn.
- ✅ (đã sửa, mục 1.6) Dòng dư bằng 0 hiển thị `+00:00 Dư`.

### 2.4. Accessibility

- ✅ (đã sửa, mục 2.3) Nút icon (📋, 🗑) chỉ có `title`, thiếu `aria-label`.
- ✅ (đã sửa, mục 2.3) Vùng kết quả và toast thiếu `aria-live`, screen reader không đọc được kết quả.

### 2.5. Cấu hình cứng

- 8h/ngày hard-code trong `HOURS_PER_DAY`. Nhiều công ty dùng 7.5h, 8.5h hoặc có ngày lễ.

---

## 3. Kế hoạch cải tiến

### Giai đoạn 1 — Sửa lỗi và nền tảng (rủi ro thấp)

- [x] **1.1** Sửa `@import` font: chuyển lên đầu `popup.css`, hoặc dùng `<link rel="preconnect">` + `<link>` trong `popup.html`.
- [x] **1.2** Thêm test cho `utils/calculator.ts` (parse, calculate, formatMinutes, biên `00:00`, `24:00`, dòng rỗng).
- [x] **1.3** Thêm ESLint + script `lint`, `typecheck`, `test`. Đảm bảo khớp quy trình trong `CLAUDE.md`.
- [x] **1.4** Đổi `clean` sang script cross-platform (ví dụ `rimraf` hoặc `node -e`).
- [x] **1.5** Đổi tên interface theo quy ước `I` prefix.
- [x] **1.6** Sửa hiển thị dư = 0: hiện `00:00` với nhãn trung tính "Đúng giờ" (xem `docs/notes/2026-12.md`).

### Giai đoạn 2 — Cải thiện UX

- [x] **2.1** Báo lỗi theo dòng: "Dòng 3: `8:7x`" trong thẻ kết quả (không tô đỏ textarea, đã quyết định). Cần kiểm tra tay.
- [x] **2.2** Tính toán theo thời gian thực khi gõ/paste (debounce 300ms). Giữ nút "Tính toán" và Ctrl+Enter làm dự phòng (xem `docs/notes/2026-12.md`). Cần kiểm tra tay.
- [x] **2.3** Thêm `aria-label` cho nút icon, `aria-live="polite"` cho kết quả và toast. (Cần kiểm tra tay với screen reader.)
- [x] **2.4** Nút "Sao chép kết quả" để dán vào email/báo cáo. Nội dung lấy từ `buildResultText`. Đã kiểm tra tay trong Chrome: nội dung đúng, không cần quyền `clipboardWrite` (xem `docs/notes/2026-12.md`).
- [x] **2.5** Làm rõ quy tắc `00:00`: thêm ghi chú trong UI và README. (Chưa làm: tùy chọn "tính 00:00 là ngày công".)

### Giai đoạn 3 — Tính năng

- [ ] **3.1** Cấu hình giờ/ngày (7.5h, 8h, 8.5h…) trong màn hình Settings, lưu `chrome.storage.sync`.
- [ ] **3.2** Nhận nhiều định dạng đầu vào:
  - Thập phân: `8.5`
  - Ký hiệu giờ-phút: `8h30`
  - Cặp giờ vào/ra: `08:30 17:45`, trừ nghỉ trưa (cấu hình được, mặc định 1h)
- [ ] **3.3** Dữ liệu có ngày: nhận `01/11 08:30` hoặc hai cột ngày + giờ từ Excel. Hiển thị bảng từng ngày, phát hiện ngày thiếu trong tháng.
- [ ] **3.4** Dự báo: "Cần thêm 3h12 trong 2 ngày còn lại để đủ giờ chuẩn", hoặc "Nếu làm 8h/ngày, bạn sẽ dư X".
- [ ] **3.5** Danh sách ngày có thể xem, sửa, xóa từng dòng trước khi tính.

### Giai đoạn 4 — Mở rộng (ưu tiên thấp)

- [ ] **4.1** Lịch sử theo tháng, xuất CSV.
- [ ] **4.2** Badge trên icon extension hiện số dư/thiếu hiện tại.
- [ ] **4.3** Song ngữ Việt/Anh.
- [ ] **4.4** Tách trạng thái UI khỏi `popup.ts` (hiện đang trộn DOM, storage, clipboard trong một file).

---

## 4. Thứ tự khuyến nghị

1. **Giai đoạn 1** trước: rủi ro thấp, và test ở 1.2–1.3 sẽ giúp kiểm chứng các bước sau.
2. **Giai đoạn 2**, ưu tiên 2.1 và 2.3.
3. **Giai đoạn 3**, ưu tiên 3.1 và 3.2 (dùng chung logic parse với 1.2).
4. Giai đoạn 4 làm khi có nhu cầu thực tế.

---

## 5. Ghi chú

- Mỗi tính năng nên là một commit riêng theo Conventional Commits (`feat:`, `fix:`, `chore:`…).
- Không push trực tiếp lên `main`; tạo nhánh riêng cho từng giai đoạn.
- Cập nhật `README.md` khi thay đổi định dạng đầu vào hoặc hành vi `00:00`.
