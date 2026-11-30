# AGENTS.md

Hướng dẫn cho AI coding agent làm việc trong repo này. Giao tiếp với người dùng bằng **tiếng Việt**; comment trong code có thể giữ tiếng Anh.

## Nguyên tắc chung

### Trách nhiệm của Agent

- Agent chịu trách nhiệm **vừa triển khai vừa ghi tài liệu** dự án.
- Mục tiêu: luôn ghi lại các quyết định triển khai thành tài liệu tại `docs/notes/<YYYY-MM>.md` (danh mục nằm ở `docs/implementation-notes.md`). Nếu file/thư mục chưa có thì agent tự tạo theo mẫu bên dưới.
- Không bao giờ **âm thầm** đưa ra quyết định kiến trúc — mọi quyết định phải để lại dấu vết kiểm toán (audit trail).
- Với quyết định kiến trúc: hỏi người dùng (multiple choice, có lựa chọn Recommended) và gọi sub-agent `advisor` **trước** khi triển khai, rồi mới ghi note.

### Khi nào ghi note

- **Ghi** khi: quyết định kiến trúc, thay đổi hành vi tính toán hoặc định dạng đầu vào, thay đổi cấu hình/storage, đánh đổi kỹ thuật, hoặc lệch khỏi quy ước trong file này.
- **Không ghi** cho thay đổi nhỏ: sửa typo, chỉnh định dạng, bump version.

### Định dạng

- Mỗi tháng một file `docs/notes/<YYYY-MM>.md`; mỗi quyết định là một mục `## <YYYY-MM-DD> — <tiêu đề ngắn>` gồm: **Bối cảnh**, **Quyết định**, **Phương án đã cân nhắc**, **Lý do**, **Liên quan** (file/PR).
- `docs/implementation-notes.md` là danh mục: mỗi tháng một dòng link tới file note tương ứng. Tạo file tháng mới thì thêm dòng vào danh mục.
- File note commit cùng PR với thay đổi code (hoặc commit riêng dạng `docs: ...`).

### Tầm quan trọng của ghi tài liệu

Ghi tài liệu giúp minh bạch quá trình phát triển, review lại quyết định về sau, giúp thành viên mới hiểu lý do đằng sau mỗi quyết định, và tạo lịch sử kiểm toán (audit trail) hoàn chỉnh.

### Unit test bắt buộc cho mọi thay đổi logic

- **Mọi chỉnh sửa logic** (thêm, sửa hoặc xoá hành vi; sửa lỗi; đổi điều kiện, thứ tự hay xử lý lỗi) **phải có unit test bao phủ trước khi coi là xong và trước khi tạo PR**. Mục tiêu là hạn chế tối đa lỗi hồi quy.
- **Sửa lỗi:** viết test tái hiện lỗi (fail trên code cũ) rồi mới sửa; test phải pass sau khi sửa.
- **Thêm/đổi hành vi:** test phải bao phủ đường chính, các trường hợp biên (chuỗi rỗng, dòng sai định dạng, `00:00`, `24:00`, giá trị ngoài khoảng) và đường lỗi. Khi đổi hành vi đã có thì cập nhật test cũ cho khớp, không xoá test để cho pass.
- **Đặt logic ở nơi test được:** logic tính toán và parse phải nằm trong hàm thuần ở `utils/calculator.ts`, không phụ thuộc DOM hay `chrome.*`. Logic mới trong `popup.ts` (DOM, clipboard, storage) nên tách thành hàm thuần rồi test, thay vì để lẫn với thao tác giao diện.
- **Ngoại lệ phải nói rõ:** phần chỉ là giao diện (`popup.html`, `popup.css`, hiệu ứng, toast) hoặc tích hợp với `chrome.clipboard`/`chrome.storage` không test tự động được thì ghi rõ trong báo cáo và note lý do, kèm cách kiểm tra tay đã làm (ví dụ: tải extension qua `chrome://extensions`). Không bỏ qua âm thầm.
- Thay đổi không đổi logic (sửa typo, comment, định dạng, tài liệu, bump version) không bắt buộc thêm test.
