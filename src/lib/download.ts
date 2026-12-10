import JSZip from "jszip";

export function downloadBlob(b: Blob, name: string) {
  const url = URL.createObjectURL(b);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// buildZip gom file theo path; không nén (ảnh/video đã nén sẵn, nén lại chỉ tốn thời gian).
export function buildZip(items: { path: string; blob: Blob }[]): Promise<Blob> {
  const zip = new JSZip();
  for (const it of items) zip.file(it.path, it.blob);
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}
