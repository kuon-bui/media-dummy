export const MB = 1 << 20;

// MAX_PAD: giới hạn padding (media-task nhận tối đa 5 GiB/file; trình duyệt giữ cả file trong RAM nên chặn thấp hơn).
export const MAX_PAD_MB = 2048;

const zeroChunk = new Uint8Array(MB);

// padBlob nối thêm bytes byte 0 sau cuối b (trình xem ảnh bỏ qua dữ liệu sau điểm kết thúc ảnh).
export function padBlob(b: Blob, bytes: number): Blob {
  if (bytes <= 0) return b;
  const parts: BlobPart[] = [b];
  for (let left = bytes; left > 0; left -= MB) parts.push(left >= MB ? zeroChunk : zeroChunk.subarray(0, left));
  return new Blob(parts, { type: b.type });
}

// rawFile: file RAW giả (.CR3): header "DUMMY-CR3" 16 byte, 64 KiB ngẫu nhiên để mỗi file khác nhau, rồi padding.
export function rawFile(padBytes: number): Blob {
  const header = new Uint8Array(16);
  header.set(new TextEncoder().encode("DUMMY-CR3"));
  const body = new Uint8Array(65536);
  crypto.getRandomValues(body);
  return padBlob(new Blob([header, body], { type: "image/x-canon-cr3" }), padBytes);
}
