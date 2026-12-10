// Loại file và thư mục con theo media-task (internal/constants/attachment.go).

export type Kind =
  | "brief_ref"
  | "moodboard"
  | "concept"
  | "shot_list"
  | "lighting_plan"
  | "retouch_sheet"
  | "final_preview"
  | "other"
  | "raw"
  | "selected"
  | "final";

export type Folder = "01_Brief" | "02_Preproduction" | "03_RAW" | "04_Selected" | "05_Final";

// Biến thể là thứ người dùng tick: raw tách hai biến thể (ảnh .CR3 của photographer, video .MP4 của videographer).
export type VariantId = Exclude<Kind, "raw"> | "raw_photo" | "raw_video";

// ext "image" nghĩa là dùng đuôi ảnh người dùng chọn (jpg/png/webp/mp4).
export type Ext = "image" | "jpg" | "pdf" | "xlsx" | "CR3" | "MP4";

export interface VariantDef {
  id: VariantId;
  kind: Kind;
  label: string;
  folder: Folder;
  ext: Ext;
  // named: tên phải theo quy tắc của đội Design ([Mã]_[SKU]_[Góc]_[STT]_v[phiên bản]).
  named: boolean;
}

export const VARIANTS: VariantDef[] = [
  { id: "brief_ref", kind: "brief_ref", label: "Tài liệu brief", folder: "01_Brief", ext: "pdf", named: false },
  { id: "other", kind: "other", label: "Khác", folder: "01_Brief", ext: "pdf", named: false },
  { id: "moodboard", kind: "moodboard", label: "Moodboard", folder: "02_Preproduction", ext: "jpg", named: false },
  { id: "concept", kind: "concept", label: "Concept", folder: "02_Preproduction", ext: "pdf", named: false },
  { id: "shot_list", kind: "shot_list", label: "Shot list", folder: "02_Preproduction", ext: "pdf", named: false },
  { id: "lighting_plan", kind: "lighting_plan", label: "Lighting plan", folder: "02_Preproduction", ext: "pdf", named: false },
  { id: "raw_photo", kind: "raw", label: "RAW ảnh (.CR3)", folder: "03_RAW", ext: "CR3", named: false },
  { id: "raw_video", kind: "raw", label: "RAW video (.MP4)", folder: "03_RAW", ext: "MP4", named: false },
  { id: "selected", kind: "selected", label: "Selected", folder: "04_Selected", ext: "image", named: true },
  { id: "retouch_sheet", kind: "retouch_sheet", label: "Bảng yêu cầu hậu kỳ", folder: "04_Selected", ext: "xlsx", named: false },
  { id: "final", kind: "final", label: "Final", folder: "05_Final", ext: "image", named: true },
  { id: "final_preview", kind: "final_preview", label: "Final preview", folder: "05_Final", ext: "image", named: true },
];

export function variant(id: VariantId): VariantDef {
  const v = VARIANTS.find((v) => v.id === id);
  if (!v) throw new Error(`variant không tồn tại: ${id}`);
  return v;
}

export interface Step {
  id: string;
  label: string;
  hint: string;
  variants: VariantId[];
}

// Các bước của luồng dự án và file thường cần ở bước đó.
export const STEPS: Step[] = [
  {
    id: "brief",
    label: "Brief / tiền kỳ",
    hint: "Tài liệu brief, moodboard, concept, shot list, lighting plan",
    variants: ["brief_ref", "moodboard", "concept", "shot_list", "lighting_plan"],
  },
  { id: "shooting", label: "Shooting", hint: "Task chụp/quay nộp RAW; chọn file Selected", variants: ["raw_photo", "raw_video", "selected"] },
  { id: "selected", label: "Chọn file", hint: "Bảng yêu cầu hậu kỳ (bước files_selected)", variants: ["retouch_sheet"] },
  { id: "final", label: "Hậu kỳ / bàn giao", hint: "File Final và bản preview", variants: ["final", "final_preview"] },
];

export type ImageExt = "jpg" | "jpeg" | "png" | "webp" | "mp4";
export const IMAGE_EXTS: ImageExt[] = ["jpg", "jpeg", "png", "webp", "mp4"];
