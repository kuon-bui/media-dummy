# media-task-dummy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang web tĩnh tạo file dummy đặt tên đúng quy tắc media-task, tải từng file hoặc ZIP.

**Architecture:** Logic thuần (đặt tên, lập danh sách file) tách khỏi phần sinh nội dung (canvas, jspdf, SheetJS,
MediaRecorder) và UI React. Logic thuần có test vitest; phần sinh nội dung chạy trên trình duyệt, kiểm bằng tay.

**Tech Stack:** Vite, React 19, TypeScript, Tailwind v4 (`@tailwindcss/vite`), pnpm, vitest, jszip, xlsx, jspdf.

**Spec:** `docs/superpowers/specs/2026-12-10-dummy-files-design.md`

## Global Constraints

- Regex tên: `^([A-Za-z0-9]+)_([A-Za-z0-9-]+)_([A-Za-z0-9-]+)_(\d{2,})_v(\d+)$` + đuôi `(?i)\.(jpg|jpeg|png|webp|mp4)$`.
- Kind → thư mục: brief_ref/other → 01_Brief; moodboard/concept/shot_list/lighting_plan → 02_Preproduction;
  raw → 03_RAW; selected/retouch_sheet → 04_Selected; final/final_preview → 05_Final.
- Tối đa 5 GiB/file (padding giới hạn theo đó).
- Không gọi mạng lúc chạy.

## Review Focus

- SKU/góc lặp trong danh sách nhập (`SKU001, SKU001`) → bỏ trùng, không sinh hai file cùng tên.
- SKU/góc có dấu, khoảng trắng, `_` → báo lỗi ngay trên trường, không sinh file app sẽ từ chối.
- final và final_preview cùng tên → trong ZIP nằm ở thư mục kind riêng (`05_Final/final/`, `05_Final/final_preview/`), không đè nhau.
- STT 1–9 → `01`…`09`; STT ≥ 100 → `100` (không cắt).
- Trình duyệt không ghi được `video/mp4` → báo rõ, bỏ qua file MP4, vẫn tạo các file khác.

---

### Task 1: Scaffold + logic đặt tên và lập danh sách

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/index.css`, `.gitignore`, `README.md`
- Create: `src/lib/kinds.ts`, `src/lib/naming.ts`, `src/lib/plan.ts`
- Test: `src/lib/naming.test.ts`, `src/lib/plan.test.ts`

**Interfaces — Produces:**
- `kinds.ts`: `type Kind`, `KINDS: KindDef[]` (`{ kind, label, folder, ext, named: boolean }`; raw có hai biến thể
  `raw_photo` ext `CR3`, `raw_video` ext `MP4`, cả hai `kind: "raw"`), `STEPS: { id, label, variants: VariantId[] }[]`.
- `naming.ts`: `fileName(code, sku, angle, seq, version, ext): string`, `validateFileName(name, code): string | null`
  (null = hợp lệ), `validToken(s): boolean` (`[A-Za-z0-9-]+`), `parseList(s): string[]` (tách `,`/xuống dòng, trim, bỏ rỗng, bỏ trùng).
- `plan.ts`: `type PlanInput = { code, skus: string[], angles: string[], seqFrom, seqTo, version, imageExt, variants: VariantId[], count }`,
  `type PlannedFile = { variant, kind, folder, name, ext, path /* folder/kind/name */, sku?, angle? }`,
  `planFiles(input): PlannedFile[]`. Loại named (selected, final, final_preview): SKU × góc × STT; ảnh dùng `imageExt`.
  Loại khác: `count` file `${code}_${kind}_${nn}.${ext}` (raw_video tên `${code}_raw_video_${nn}.MP4`).

- [ ] **Step 1:** test `fileName("PRJ012","SKU345","45deg",2,2,".JPG") === "PRJ012_SKU345_45deg_02_v2.jpg"`; `validateFileName` trả lỗi cho mã khác, đuôi `.gif`, STT `1`; `parseList("a, b\na,,")` → `["a","b"]`.
- [ ] **Step 2:** test `planFiles` — 2 SKU × 2 góc × STT 1–2 selected → 8 file, path bắt đầu `04_Selected/selected/`; final + final_preview cùng tên khác path; SKU lặp không sinh trùng; raw_photo count 3 → `PRJ012_raw_photo_01.CR3`… trong `03_RAW/raw/`.
- [ ] **Step 3:** chạy `pnpm vitest run` → FAIL; cài đặt; chạy lại → PASS; `pnpm tsc --noEmit` sạch.
- [ ] **Step 4:** commit `feat: scaffold và logic đặt tên file`.

### Task 2: Sinh nội dung file

**Files:** Create `src/lib/generate/{image,video,pdf,xlsx,raw,index}.ts`; Test `src/lib/generate/raw.test.ts`, `xlsx.test.ts`

**Interfaces:**
- Consumes: `PlannedFile`, `PlanInput`.
- Produces: `generate(f: PlannedFile, opts: { padMB: number, width, height, videoSeconds }): Promise<Blob>`;
  `canRecordMp4(): boolean`; `padBlob(b: Blob, bytes: number): Blob`.
- Ảnh: `OffscreenCanvas`/canvas 1600×1200, nền màu theo kind, in tên file/kind/SKU/góc; jpg/png được pad, webp không.
- MP4: canvas + `MediaRecorder` mime `video/mp4`, 2 giây; `canRecordMp4()` false thì `generate` ném `Mp4UnsupportedError`.
- PDF: jspdf, một trang mô tả. XLSX: SheetJS, sheet "Retouch" cột SKU | Góc | Yêu cầu. CR3: 16 byte header `"DUMMY-CR3"` + 64 KiB ngẫu nhiên + pad.

- [ ] **Step 1:** test `raw` blob size = 16 + 65536 + padMB·2^20 với padMB=1; test xlsx đọc lại bằng `XLSX.read` có sheet "Retouch".
- [ ] **Step 2:** FAIL → cài đặt → PASS.
- [ ] **Step 3:** commit `feat: sinh nội dung file dummy`.

### Task 3: UI + tải về

**Files:** Create `src/App.tsx`, `src/lib/download.ts`

**Interfaces:** Consumes `planFiles`, `generate`, `validToken`, `STEPS`. Produces `downloadBlob(b, name)`, `buildZip(items: {path, blob}[]): Promise<Blob>`.

- Form như spec; chọn bước tick sẵn biến thể của bước; trường SKU/góc lỗi thì hiện chữ đỏ và khoá nút tải.
- Bảng xem trước: tên, kind, thư mục, kết quả `validateFileName` cho loại named.
- Nút "Tải ZIP" (`media-task-dummy_<code>.zip`) và "Tải" từng dòng; hiện tiến độ; MP4 không hỗ trợ thì cảnh báo và bỏ qua.

- [ ] **Step 1:** `pnpm build` sạch; `pnpm dev`, mở trang bằng Playwright: tạo ZIP selected 2×2×2 + raw + retouch_sheet, kiểm tên trong ZIP và mở ảnh/xlsx.
- [ ] **Step 2:** commit `feat: giao diện tạo và tải file dummy`.
