import { jsPDF } from "jspdf";
import type { PlannedFile } from "../plan";
import { lines } from "./label";

// Font mặc định của jsPDF không có chữ tiếng Việt có dấu, nên PDF dùng chữ không dấu.
function ascii(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^\x20-\x7e]/g, "-");
}

export function pdfFile(f: PlannedFile, code: string): Blob {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFontSize(20);
  doc.text(ascii(f.name), 20, 30);
  doc.setFontSize(12);
  lines(f, code)
    .slice(1)
    .forEach((t, i) => doc.text(ascii(t), 20, 45 + i * 8));
  doc.text(ascii(`Tao luc: ${new Date().toISOString()}`), 20, 45 + 5 * 8);
  return doc.output("blob");
}
