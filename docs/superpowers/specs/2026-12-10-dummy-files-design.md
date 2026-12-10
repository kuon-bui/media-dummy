# media-task-dummy — trang tạo file dummy

## Mục đích

QA/dev tạo file dummy thật, đặt tên đúng quy tắc của media-task, để upload tay trên app và đi qua từng bước của dự án
(brief → tiền kỳ → shooting → chọn file → hậu kỳ → bàn giao). Trang độc lập, repo riêng, chạy hoàn toàn trên trình duyệt.

## Mục tiêu / không làm

- Có: nhập mã dự án, SKU, góc, STT, phiên bản; chọn bước và loại file; xem trước danh sách; tải từng file hoặc ZIP;
  tuỳ chọn thêm dung lượng mỗi file để test upload lớn.
- Không: đăng nhập, gọi API media-task, upload thẳng lên app, chọn dự án từ API.
- Thất bại dù chạy được: tên selected/final bị app từ chối; file không mở/xem trước được (ảnh, PDF, XLSX hỏng).

## Ràng buộc từ media-task

- Loại file (`internal/constants/attachment.go`): brief_ref, moodboard, concept, shot_list, lighting_plan,
  retouch_sheet, final_preview, other, raw, selected, final. Thư mục: 01_Brief, 02_Preproduction, 03_RAW, 04_Selected,
  05_Final.
- selected/final phải theo `internal/naming`: `[Mã]_[SKU]_[Góc]_[STT ≥2 chữ số]_v[phiên bản].[jpg|jpeg|png|webp|mp4]`,
  regex `^([A-Za-z0-9]+)_([A-Za-z0-9-]+)_([A-Za-z0-9-]+)_(\d{2,})_v(\d+)$`, mã phải khớp dự án.
- Tên không trùng trong cùng thư mục (final và final_preview chỉ kiểm trong chính kind, nên preview được trùng tên final).
- Tối đa 5 GiB/file.

## Các cách đã cân nhắc

- **A. Trang tĩnh, không gọi API** — đã chọn, tách repo riêng.
- B. Publish thành artifact claude.ai — không nằm trong repo.
- C. Trang đăng nhập, gọi API để chọn dự án và upload — cần CORS, auth, CMC; trùng một phần FE.

## Thiết kế

- Vite + React + TypeScript + Tailwind, pnpm (giống media-task-fe). Thư viện: `jszip`, `xlsx` (SheetJS), `jspdf`,
  `vitest` cho phần logic thuần.
- Theo bước, mặc định tick loại file tương ứng:
  - Brief/tiền kỳ: brief_ref (pdf), moodboard (jpg), concept (pdf), shot_list (pdf), lighting_plan (pdf).
  - Shooting: raw photo (.CR3), raw video (.MP4), selected.
  - Chọn file: retouch_sheet (.xlsx).
  - Hậu kỳ/bàn giao: final, final_preview.
- Tên: selected/final/final_preview dựng theo quy tắc cho mỗi SKU × góc × STT; loại khác tên tự do
  `<Mã>_<kind>_<nn>.<đuôi>`. Danh sách xem trước có kiểm tên bằng cùng regex, báo lỗi nếu mã/SKU/góc sai ký tự.
- Nội dung: ảnh vẽ canvas (in tên file, loại, SKU, góc); MP4 quay canvas bằng MediaRecorder (`video/mp4`, Chrome/Edge),
  không hỗ trợ thì báo; PDF bằng jspdf; XLSX bằng SheetJS (bảng SKU/góc/yêu cầu hậu kỳ); CR3 là header giả + byte ngẫu nhiên.
- "Dung lượng thêm" (MB) áp cho CR3 và ảnh jpg/png (byte thêm nối sau cuối file, trình xem ảnh bỏ qua); PDF, XLSX,
  MP4, webp giữ nguyên để không hỏng cấu trúc. (Quyết định của builder.)
- Tải về: từng file (link tải) hoặc một ZIP theo cấu trúc thư mục `01_Brief/...`.

## Để builder quyết

Bố cục chi tiết, màu sắc, kích thước ảnh (mặc định 1600×1200), thời lượng MP4 (mặc định 2 giây).
