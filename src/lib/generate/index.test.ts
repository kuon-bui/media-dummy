import { describe, expect, it } from "vitest";
import { planFiles } from "../plan";
import { generate, type GenContext } from "./index";
import { MB } from "./raw";

const ctx: GenContext = { code: "PRJ012", skus: ["SKU001"], angles: ["front"], padMB: 1, width: 320, height: 240, videoSeconds: 1 };
const plan = (variants: Parameters<typeof planFiles>[0]["variants"]) =>
  planFiles({ code: "PRJ012", skus: ["SKU001"], angles: ["front"], seqFrom: 1, seqTo: 1, version: 1, imageExt: "jpg", variants, count: 1 })[0];

describe("generate", () => {
  it("CR3 có padding", async () => {
    expect((await generate(plan(["raw_photo"]), ctx)).size).toBe(16 + 65536 + MB);
  });
  it("PDF hợp lệ, không bị padding", async () => {
    const b = await generate(plan(["concept"]), ctx);
    expect(await b.slice(0, 5).text()).toBe("%PDF-");
    expect(b.size).toBeLessThan(MB);
  });
  it("XLSX không bị padding", async () => {
    const b = await generate(plan(["retouch_sheet"]), ctx);
    expect(b.size).toBeLessThan(MB);
  });
});
