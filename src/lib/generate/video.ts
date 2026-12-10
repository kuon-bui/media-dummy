import type { PlannedFile } from "../plan";
import { colorOf, drawCard, lines } from "./label";

export class Mp4UnsupportedError extends Error {
  constructor() {
    super("Trình duyệt này không ghi được video MP4 (cần Chrome/Edge bản mới)");
  }
}

const MP4_TYPES = ["video/mp4;codecs=avc1", "video/mp4"];

function mp4Type(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return MP4_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
}

export function canRecordMp4(): boolean {
  return mp4Type() !== undefined;
}

// videoFile quay canvas vẽ thẻ thông tin trong seconds giây bằng MediaRecorder.
export async function videoFile(f: PlannedFile, code: string, width: number, height: number, seconds: number): Promise<Blob> {
  const type = mp4Type();
  if (!type) throw new Mp4UnsupportedError();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const text = lines(f, code);
  drawCard(ctx, width, height, colorOf(f), text, 0);
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
  const done = new Promise<void>((ok) => (rec.onstop = () => ok()));
  rec.start();
  const start = performance.now();
  // setInterval thay requestAnimationFrame để tab ở nền vẫn vẽ tiếp (rAF bị dừng khi tab ẩn).
  await new Promise<void>((ok) => {
    const id = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / (seconds * 1000));
      drawCard(ctx, width, height, colorOf(f), text, p);
      if (p >= 1) {
        clearInterval(id);
        ok();
      }
    }, 1000 / 30);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((t) => t.stop());
  return new Blob(chunks, { type: "video/mp4" });
}
