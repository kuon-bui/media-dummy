import { describe, expect, it } from "vitest";
import { MB, padBlob, rawFile } from "./raw";

describe("rawFile", () => {
  it("header DUMMY-CR3 + 64 KiB ngẫu nhiên + padding", async () => {
    const b = rawFile(1 * MB);
    expect(b.size).toBe(16 + 65536 + MB);
    const head = new TextDecoder().decode(new Uint8Array(await b.slice(0, 9).arrayBuffer()));
    expect(head).toBe("DUMMY-CR3");
  });
  it("hai file khác nội dung", async () => {
    const [a, b] = [rawFile(0), rawFile(0)];
    const [x, y] = [new Uint8Array(await a.arrayBuffer()), new Uint8Array(await b.arrayBuffer())];
    expect(x.some((v, i) => v !== y[i])).toBe(true);
  });
});

describe("padBlob", () => {
  it("nối thêm đúng số byte, giữ nguyên phần đầu", async () => {
    const b = padBlob(new Blob(["abc"], { type: "image/jpeg" }), 2 * MB + 5);
    expect(b.size).toBe(3 + 2 * MB + 5);
    expect(b.type).toBe("image/jpeg");
    expect(await b.slice(0, 3).text()).toBe("abc");
  });
});
