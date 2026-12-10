import { type Folder, type ImageExt, type Kind, type VariantId, variant } from "./kinds";
import { fileName } from "./naming";

export interface PlanInput {
  code: string;
  skus: string[];
  angles: string[];
  seqFrom: number;
  seqTo: number;
  version: number;
  imageExt: ImageExt;
  variants: VariantId[];
  // count: số file mỗi loại không theo quy tắc đặt tên (brief, raw, retouch_sheet…).
  count: number;
}

export interface PlannedFile {
  variant: VariantId;
  kind: Kind;
  folder: Folder;
  name: string;
  ext: string;
  // path trong ZIP: thư mục con/kind/tên, để final và final_preview cùng tên không đè nhau.
  path: string;
  sku?: string;
  angle?: string;
  seq?: number;
}

export function planFiles(input: PlanInput): PlannedFile[] {
  const skus = [...new Set(input.skus)];
  const angles = [...new Set(input.angles)];
  const out: PlannedFile[] = [];
  for (const id of input.variants) {
    const v = variant(id);
    const push = (f: Omit<PlannedFile, "variant" | "kind" | "folder" | "path">) =>
      out.push({ ...f, variant: id, kind: v.kind, folder: v.folder, path: `${v.folder}/${v.kind}/${f.name}` });
    if (v.named) {
      for (const sku of skus)
        for (const angle of angles)
          for (let seq = input.seqFrom; seq <= input.seqTo; seq++) {
            const name = fileName(input.code, sku, angle, seq, input.version, input.imageExt);
            push({ name, ext: input.imageExt, sku, angle, seq });
          }
      continue;
    }
    for (let i = 1; i <= input.count; i++) {
      const name = `${input.code}_${id}_${String(i).padStart(2, "0")}.${v.ext}`;
      push({ name, ext: v.ext, seq: i });
    }
  }
  return out;
}
