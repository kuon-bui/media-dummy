import type { PlannedFile } from "../plan";
import { imageFile } from "./image";
import { pdfFile } from "./pdf";
import { MB, padBlob, rawFile } from "./raw";
import { videoFile } from "./video";
import { retouchSheet } from "./xlsx";

export { canRecordMp4, Mp4UnsupportedError } from "./video";
export { MAX_PAD_MB } from "./raw";

export interface GenContext {
  code: string;
  skus: string[];
  angles: string[];
  // padMB: dung lượng thêm mỗi file, chỉ áp cho CR3 và ảnh jpg/jpeg/png (loại khác giữ nguyên để không hỏng cấu trúc).
  padMB: number;
  width: number;
  height: number;
  videoSeconds: number;
}

export async function generate(f: PlannedFile, ctx: GenContext): Promise<Blob> {
  const pad = Math.max(0, ctx.padMB) * MB;
  switch (f.ext.toLowerCase()) {
    case "cr3":
      return rawFile(pad);
    case "jpg":
    case "jpeg":
    case "png":
      return padBlob(await imageFile(f, ctx.code, ctx.width, ctx.height), pad);
    case "webp":
      return imageFile(f, ctx.code, ctx.width, ctx.height);
    case "mp4":
      return videoFile(f, ctx.code, ctx.width, ctx.height, ctx.videoSeconds);
    case "pdf":
      return pdfFile(f, ctx.code);
    case "xlsx":
      return retouchSheet(ctx);
  }
  throw new Error(`không biết tạo file đuôi ${f.ext}`);
}
