# media-task-dummy

Trang web tĩnh tạo file dummy để upload tay khi test luồng của [media-task](https://github.com/chillgroup/media-task):
brief → tiền kỳ → shooting → chọn file → hậu kỳ → bàn giao. Mọi thứ chạy trên trình duyệt, không gọi API, không gửi file đi đâu.

## Chạy

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # dist/ — host tĩnh ở đâu cũng được (base "./", mở thẳng qua static server)
pnpm test
```

## Tạo được gì

| Bước | Loại (kind) | Tên / đuôi | Thư mục |
|---|---|---|---|
| Brief / tiền kỳ | brief_ref, other, moodboard, concept, shot_list, lighting_plan | `PRJ012_<kind>_01.pdf` (moodboard `.jpg`) | 01_Brief, 02_Preproduction |
| Shooting | raw (ảnh / video) | `PRJ012_raw_photo_01.CR3`, `PRJ012_raw_video_01.MP4` | 03_RAW |
| Shooting / chọn file | selected | `PRJ012_SKU001_front_01_v1.jpg` | 04_Selected |
| Chọn file | retouch_sheet | `PRJ012_retouch_sheet_01.xlsx` | 04_Selected |
| Hậu kỳ / bàn giao | final, final_preview | như selected | 05_Final |

- selected / final / final_preview đặt tên theo quy tắc của media-task (`internal/naming`):
  `[Mã dự án]_[SKU]_[Góc]_[STT ≥ 2 chữ số]_v[phiên bản].[jpg|jpeg|png|webp|mp4]`. Đổi quy tắc bên đó thì sửa
  `src/lib/naming.ts` theo.
- Ảnh vẽ bằng canvas, in tên file / loại / SKU / góc để nhìn xem trước là biết file nào. MP4 quay canvas bằng
  MediaRecorder (Chrome/Edge bản mới; trình duyệt khác bỏ qua file MP4). PDF dùng chữ không dấu (font mặc định của jsPDF).
  CR3 là file giả (header `DUMMY-CR3` + byte ngẫu nhiên).
- "Dung lượng thêm" nối byte 0 vào cuối CR3 / jpg / png để test upload file lớn; ảnh vẫn mở được.
- ZIP xếp theo `<thư mục>/<kind>/<tên>`, nên final và final_preview cùng tên không đè nhau.
