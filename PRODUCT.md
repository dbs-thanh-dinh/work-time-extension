# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Nhân viên tự tính ngày công và tổng giờ làm việc của mình từ bảng chấm công copy từ Excel. Dùng trên máy tính có Chrome, trong lúc đang xem bảng chấm công hoặc khi cần báo cáo số liệu. Dự án được làm cho mục đích cá nhân của người phát triển.

## Product Purpose

Tính nhanh ngày công, tổng giờ làm việc và mức Dư/Thiếu so với giờ chuẩn (8h/ngày) từ dữ liệu `HH:mm` theo từng dòng. Thành công là người dùng thấy ngay kết quả sau khi mở popup, không phải nhập tay hay mở công cụ bảng tính.

## Positioning

Đọc trực tiếp clipboard khi mở popup, nên người dùng chỉ cần copy cột giờ từ Excel. Tính toán chạy hoàn toàn trên máy người dùng: không có server, không tài khoản, dữ liệu chỉ lưu cục bộ qua `chrome.storage`.

## Operating Context

- Tải extension dạng unpacked qua `chrome://extensions` (Developer mode), không qua Chrome Web Store.
- Đầu vào là chuỗi nhiều dòng `HH:mm` copy từ Excel; dòng trống được bỏ qua, dòng sai định dạng được báo theo số thứ tự.
- Kết quả được dùng để dán vào email/báo cáo (nút sao chép văn bản) hoặc gửi dưới dạng ảnh PNG (nút chia sẻ ảnh).

## Capabilities and Constraints

- Chức năng: tự đọc clipboard, tính tự động khi gõ/dán (debounce 300ms), Ctrl+Enter để tính ngay, lưu dữ liệu lần cuối, sao chép kết quả, chụp thẻ kết quả thành ảnh.
- Quyền: `clipboardRead`, `storage` (Manifest V3).
- Ràng buộc kỹ thuật: logic tính toán và parse nằm trong hàm thuần ở `utils/`, không phụ thuộc DOM hay `chrome.*`; build bằng TypeScript (`tsc`), Chrome chỉ đọc file `.js` đã build.
- Thuật ngữ cố định: "Dư", "Thiếu", "Đúng giờ", "Ngày công", "Tổng giờ", "Giờ chuẩn".
- Quyết định còn mở: không có. Hành vi `00:00` = ngày nghỉ được giữ cố định; chưa có tùy chọn tính `00:00` là ngày công.

## Brand Commitments

- Tên hiển thị: "Work Time Calculator".
- Ngôn ngữ giao diện và tài liệu: tiếng Việt.
- Có dark mode tự động theo theme của Chrome.

## Evidence on Hand

- `screenshot.png` ở gốc project: ảnh chụp giao diện hiện tại.
- Ví dụ kết quả và định dạng dữ liệu trong `README.md`.
- Không có số liệu người dùng, lượt tải, đánh giá hay case study nào. Không được bịa các thông tin này.

## Product Principles

- Kết quả phải đọc được trong một cái nhìn: Dư/Thiếu đứng đầu thẻ, số liệu phụ đặt sau.
- Nhập liệu tối thiểu: clipboard là nguồn mặc định, người dùng chỉ dán tay khi clipboard trống.
- Dữ liệu ở lại trên máy người dùng; không gửi đi đâu.
- Lỗi nhập được báo rõ theo số dòng, không im lặng bỏ qua.

## Accessibility & Inclusion

- Hỗ trợ trình đọc màn hình: tóm tắt kết quả được đọc sau mỗi lần tính (theo README).
