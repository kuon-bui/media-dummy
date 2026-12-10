import * as XLSX from "xlsx";

export interface SheetInput {
  code: string;
  skus: string[];
  angles: string[];
}

const requests = ["Xoá nền, cân màu", "Làm mịn da, chỉnh dáng", "Xoá bụi, tăng độ nét", "Đổi nền trắng"];

// retouchSheet: bảng yêu cầu hậu kỳ, một dòng mỗi SKU × góc.
export function retouchSheet(input: SheetInput): Blob {
  const rows: (string | number)[][] = [["STT", "Mã dự án", "SKU", "Góc", "Yêu cầu"]];
  let i = 0;
  for (const sku of new Set(input.skus))
    for (const angle of new Set(input.angles)) {
      rows.push([i + 1, input.code, sku, angle, requests[i % requests.length]]);
      i++;
    }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Retouch");
  const data: ArrayBuffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
