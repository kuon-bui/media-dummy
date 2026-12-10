import type { PlannedFile } from "../plan";

// Màu nền theo kind để nhìn xem trước là biết loại file.
const colors: Record<string, string> = {
  brief_ref: "#475569",
  other: "#64748b",
  moodboard: "#a855f7",
  concept: "#6366f1",
  shot_list: "#0ea5e9",
  lighting_plan: "#f59e0b",
  raw: "#78716c",
  selected: "#16a34a",
  retouch_sheet: "#0d9488",
  final: "#dc2626",
  final_preview: "#ea580c",
};

export function colorOf(f: PlannedFile): string {
  return colors[f.kind] ?? "#334155";
}

// lines: các dòng chữ in lên ảnh / video / PDF.
export function lines(f: PlannedFile, code: string): string[] {
  const out = [f.name, `Loại: ${f.kind}  ·  Thư mục: ${f.folder}`, `Dự án: ${code}`];
  if (f.sku) out.push(`SKU: ${f.sku}  ·  Góc: ${f.angle}  ·  STT: ${String(f.seq).padStart(2, "0")}`);
  out.push("FILE DUMMY — media-task");
  return out;
}

// drawCard vẽ nền màu và các dòng chữ lên canvas; có progress thì vẽ thêm thanh chạy (cho video).
export function drawCard(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, text: string[], progress?: number) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(4, w / 200);
  ctx.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const big = Math.round(w / 26);
  const small = Math.round(w / 48);
  text.forEach((t, i) => {
    ctx.font = `${i === 0 ? "bold " : ""}${i === 0 ? big : small}px system-ui, sans-serif`;
    ctx.fillText(t, w / 2, h * 0.36 + (i === 0 ? 0 : big + (i - 1) * small * 1.7), w * 0.88);
  });
  if (progress !== undefined) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(w * 0.08, h * 0.86, w * 0.84 * progress, h * 0.02);
  }
}
