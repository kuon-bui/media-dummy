import type { PlannedFile } from "../plan";
import { colorOf, drawCard, lines } from "./label";

const mimes: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export function imageMime(ext: string): string {
  return mimes[ext.toLowerCase()] ?? "image/jpeg";
}

export async function imageFile(f: PlannedFile, code: string, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  drawCard(canvas.getContext("2d")!, width, height, colorOf(f), lines(f, code));
  const mime = imageMime(f.ext);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, mime, 0.9));
  if (!blob || blob.type !== mime) throw new Error(`trình duyệt không xuất được ${mime}`);
  return blob;
}
