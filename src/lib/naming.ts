// Quy tắc đặt tên file bàn giao, cùng regex với media-task internal/naming/naming.go.
// Tên: [Mã dự án]_[SKU]_[Góc/Scene]_[STT]_v[phiên bản].[đuôi], vd PRJ012_SKU345_45deg_01_v2.jpg.

const extRe = /\.(jpg|jpeg|png|webp|mp4)$/i;
const fileNameRe = /^([A-Za-z0-9]+)_([A-Za-z0-9-]+)_([A-Za-z0-9-]+)_(\d{2,})_v(\d+)$/;
const tokenRe = /^[A-Za-z0-9-]+$/;
const codeRe = /^[A-Za-z0-9]+$/;

export function fileName(code: string, sku: string, angle: string, seq: number, version: number, ext: string): string {
  const e = ext.replace(/^\./, "").toLowerCase();
  return `${code}_${sku}_${angle}_${String(seq).padStart(2, "0")}_v${version}.${e}`;
}

// validateFileName trả null khi hợp lệ, không thì câu báo lỗi giống media-task.
export function validateFileName(name: string, code: string): string | null {
  const ext = extRe.exec(name);
  if (!ext) return "đuôi file phải là jpg, jpeg, png, webp hoặc mp4";
  const m = fileNameRe.exec(name.slice(0, ext.index));
  if (!m) return "tên file phải có dạng [Mã dự án]_[SKU]_[Góc/Scene]_[STT 2 chữ số]_v[phiên bản]";
  if (m[1] !== code) return `mã dự án trong tên file không khớp: ${m[1]}, cần ${code}`;
  return null;
}

// validToken: SKU / góc chụp chỉ gồm chữ không dấu, số và "-".
export function validToken(s: string): boolean {
  return tokenRe.test(s);
}

// validCode: mã dự án chỉ gồm chữ không dấu và số (vd PRJ012).
export function validCode(s: string): boolean {
  return codeRe.test(s);
}

export function parseList(s: string): string[] {
  const out: string[] = [];
  for (const part of s.split(/[,\n]/)) {
    const t = part.trim();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}
