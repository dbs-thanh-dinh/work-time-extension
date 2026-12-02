# Work Time Calculator — Chrome Extension

> Tính nhanh ngày công và tổng giờ làm việc từ dữ liệu copy từ Excel.

![Screenshot](screenshot.png)

---

## Tính năng

- ✅ Tự đọc clipboard khi mở popup
- ✅ Tự động tính toán nếu dữ liệu hợp lệ
- ✅ Paste thủ công nếu clipboard trống
- ✅ Hiển thị: ngày công, tổng giờ, giờ chuẩn (8h/ngày), dư/thiếu
- ✅ Lưu dữ liệu lần cuối
- ✅ Dark mode tự động theo Chrome theme
- ✅ Ctrl+Enter để tính nhanh
- ✅ Nút "Sao chép kết quả" để dán vào email/báo cáo
- ✅ Báo số thứ tự các dòng không hợp lệ (hiển thị tối đa 10 dòng, phần còn lại gộp thành "và N dòng khác")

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

`00:00` được coi là **ngày nghỉ** (nghỉ phép, nghỉ lễ) nên không tính vào số ngày công. Dòng này **không** được báo là dòng lỗi, nhưng vẫn được đếm trong thông báo "Đã bỏ qua N dòng (không hợp lệ hoặc 00:00)". Thông báo này chỉ hiện khi có ít nhất một dòng hợp lệ.

Hiện chưa có tùy chọn để tính `00:00` là ngày công.

---

## Cài đặt (local)

1. Mở `chrome://extensions`
2. Bật **Developer mode** (góc trên phải)
3. Nhấn **Load unpacked**
4. Chọn thư mục `work-time-extension`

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
├── manifest.json       # Manifest V3
├── popup.html          # UI popup
├── popup.ts / .js      # Controller
├── popup.css           # Styles (dark mode included)
├── utils/
│   ├── calculator.ts       # Logic parse & tính toán (hàm thuần)
│   ├── result-view.ts      # Tạo HTML thẻ kết quả (hàm thuần)
│   ├── initial-source.ts   # Chọn nguồn dữ liệu khi mở popup
│   └── *.js                # Compiled
├── tests/                  # Unit test (vitest)
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── tsconfig.json           # Build
├── tsconfig.test.json      # Typecheck
├── eslint.config.mjs
├── package.json
└── README.md
```

---

## Ví dụ kết quả

```
Ngày công:  5
Tổng giờ:   40:37
Giờ chuẩn:  40:00
Dư:        +00:37
```

---

*Made for personal use*
