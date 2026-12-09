# Work Time Calculator — Chrome Extension

> Tính nhanh ngày công và tổng giờ làm việc từ dữ liệu copy từ Excel.

![Screenshot](screenshot.png)

---

## Tính năng

- ✅ Tự đọc clipboard khi mở popup
- ✅ Tự động tính toán khi bạn nhập hoặc dán dữ liệu (chờ 300ms sau khi ngừng gõ)
- ✅ Dán thủ công nếu clipboard trống
- ✅ Nút "Xóa" có "Hoàn tác" trong 5 giây
- ✅ Hiển thị Dư/Thiếu/Đúng giờ nổi bật ở đầu thẻ, kèm ngày công, tổng giờ và giờ chuẩn (8h/ngày)
- ✅ Lưu dữ liệu lần cuối
- ✅ Dark mode tự động theo Chrome theme
- ✅ Ctrl+Enter để tính lại ngay (không cần chờ)
- ✅ Nút "Sao chép kết quả" để dán vào email/báo cáo
- ✅ Nút "Chia sẻ ảnh kết quả": chụp thẻ kết quả thành ảnh PNG, ghi vào clipboard (nếu trình duyệt từ chối thì tải file `ket-qua-YYYY-MM-DD.png`)
- ✅ Báo số thứ tự các dòng không hợp lệ (hiển thị tối đa 10 dòng, phần còn lại gộp thành "và N dòng khác")
- ✅ Hỗ trợ trình đọc màn hình: tóm tắt kết quả được đọc sau mỗi lần tính

## Định dạng dữ liệu

Mỗi dòng một giá trị `HH:mm`:

```
08:39
07:46
08:20
```

- Dòng trống → bỏ qua, không tính vào số bỏ qua, nhưng vẫn được tính vào số thứ tự dòng
- Dòng không hợp lệ (sai định dạng, hoặc giờ > 23, phút > 59) → bỏ qua và báo số thứ tự dòng trong thẻ kết quả, ví dụ `Dòng 3: 8.5`
- `00:00` → bỏ qua hoàn toàn (xem bên dưới)

### Về `00:00`

`00:00` được coi là **ngày nghỉ** (nghỉ phép, nghỉ lễ) nên không tính vào số ngày công. Dòng này **không** được báo là dòng lỗi, nhưng vẫn được đếm trong thông báo "Đã bỏ qua N dòng ngày nghỉ (00:00)". Dòng không hợp lệ không được đếm trong thông báo này vì đã liệt kê riêng bên dưới. Thông báo này chỉ hiện khi có ít nhất một dòng hợp lệ.

Hiện chưa có tùy chọn để tính `00:00` là ngày công.

### Về nhãn Dư/Thiếu

- Tổng giờ lớn hơn giờ chuẩn → **Dư** (ví dụ `Dư +00:37`)
- Tổng giờ nhỏ hơn giờ chuẩn → **Thiếu** (ví dụ `Thiếu -01:19`)
- Tổng giờ bằng đúng giờ chuẩn → **Đúng giờ** (`±00:00`, không tô màu xanh/đỏ)

---

## Cài đặt (local)

1. Cài dependency và build TypeScript (xem mục [Build TypeScript](#build-typescript)). Chrome chỉ đọc file `.js` đã build.
2. Mở `chrome://extensions`
3. Bật **Developer mode** (góc trên phải)
4. Nhấn **Load unpacked**
5. Chọn thư mục `work-time-extension`

Sau khi sửa code `.ts`, build lại rồi nhấn nút reload của extension trong `chrome://extensions`.

---

## Build TypeScript

```bash
npm install
npm run build
```

Để watch (tự build khi lưu file):

```bash
npm run watch
```

## Kiểm tra mã nguồn

```bash
npm test             # build rồi chạy unit test (vitest)
npm run lint         # ESLint
npm run typecheck    # kiểm tra kiểu với tsconfig.test.json
npm run clean        # xóa các file .js đã build
```

---

## Cấu trúc project

```
work-time-extension/
├── manifest.json          # Manifest V3
├── popup.html             # UI popup
├── popup.ts / .js         # Controller (DOM, clipboard, storage)
├── popup.css              # Styles (dark mode included)
├── vendor/
│   ├── html-to-image.js   # html-to-image v1.11.13 (MIT), chụp thẻ kết quả thành ảnh
│   └── html-to-image.LICENSE
├── utils/
│   ├── calculator.ts      # Logic parse & tính toán (hàm thuần)
│   ├── result-view.ts     # Tạo HTML và văn bản sao chép của thẻ kết quả (hàm thuần)
│   ├── share-result.ts    # Tên file ảnh, tùy chọn chụp ảnh (hàm thuần)
│   ├── initial-source.ts  # Chọn nguồn dữ liệu khi mở popup
│   ├── debounce.ts        # Trì hoãn tính toán khi đang gõ (hàm thuần)
│   └── *.js               # Compiled
├── tests/                 # Unit test (vitest)
├── docs/
│   ├── implementation-notes.md  # Danh mục ghi chú triển khai theo tháng
│   ├── improvement-plan.md      # Kế hoạch cải tiến
│   └── notes/                   # Ghi chú quyết định, mỗi tháng một file
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── AGENTS.md              # Hướng dẫn cho AI coding agent
├── tsconfig.json          # Build
├── tsconfig.test.json     # Typecheck
├── eslint.config.mjs
├── package.json
└── README.md
```

---

## Ví dụ kết quả

Thẻ kết quả hiển thị theo thứ tự: tiêu đề và hai nút (sao chép, chia sẻ ảnh), Dư/Thiếu, rồi ba số liệu.

```
Kết quả                          [sao chép] [ảnh]
Dư
+00:37
Ngày công   Tổng giờ    Giờ chuẩn
5           40:37       40:00
```

Khi bấm nút sao chép, văn bản đưa vào clipboard là:

```
Ngày công: 5
Tổng giờ: 40:37
Giờ chuẩn: 40:00
Dư: +00:37
```

---

*Made for personal use*
