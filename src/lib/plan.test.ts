import { describe, expect, it } from "vitest";
import { planFiles, type PlanInput } from "./plan";

const base: PlanInput = {
  code: "PRJ012",
  skus: ["SKU001", "SKU002"],
  angles: ["front", "45deg"],
  seqFrom: 1,
  seqTo: 2,
  version: 1,
  imageExt: "jpg",
  variants: [],
  count: 3,
};

describe("planFiles", () => {
  it("selected: SKU × góc × STT, nằm ở 04_Selected/selected", () => {
    const files = planFiles({ ...base, variants: ["selected"] });
    expect(files).toHaveLength(8);
    expect(files[0].name).toBe("PRJ012_SKU001_front_01_v1.jpg");
    expect(files.every((f) => f.path.startsWith("04_Selected/selected/"))).toBe(true);
  });

  it("final và final_preview cùng tên, khác path", () => {
    const files = planFiles({ ...base, skus: ["SKU001"], angles: ["front"], seqTo: 1, variants: ["final", "final_preview"] });
    expect(files.map((f) => f.name)).toEqual(["PRJ012_SKU001_front_01_v1.jpg", "PRJ012_SKU001_front_01_v1.jpg"]);
    expect(new Set(files.map((f) => f.path)).size).toBe(2);
  });

  it("SKU / góc lặp không sinh tên trùng", () => {
    const files = planFiles({ ...base, skus: ["SKU001", "SKU001"], angles: ["front"], seqTo: 1, variants: ["selected"] });
    expect(files).toHaveLength(1);
  });

  it("raw photo và video: count file mỗi loại ở 03_RAW/raw", () => {
    const files = planFiles({ ...base, variants: ["raw_photo", "raw_video"] });
    expect(files.map((f) => f.name)).toEqual([
      "PRJ012_raw_photo_01.CR3",
      "PRJ012_raw_photo_02.CR3",
      "PRJ012_raw_photo_03.CR3",
      "PRJ012_raw_video_01.MP4",
      "PRJ012_raw_video_02.MP4",
      "PRJ012_raw_video_03.MP4",
    ]);
    expect(files.every((f) => f.kind === "raw" && f.path.startsWith("03_RAW/raw/"))).toBe(true);
  });

  it("loại tự do dùng đuôi riêng và thư mục của kind", () => {
    const files = planFiles({ ...base, count: 1, variants: ["retouch_sheet", "moodboard", "concept"] });
    expect(files.map((f) => f.path)).toEqual([
      "04_Selected/retouch_sheet/PRJ012_retouch_sheet_01.xlsx",
      "02_Preproduction/moodboard/PRJ012_moodboard_01.jpg",
      "02_Preproduction/concept/PRJ012_concept_01.pdf",
    ]);
  });

  it("selected dạng mp4 khi chọn đuôi ảnh là mp4", () => {
    const files = planFiles({ ...base, skus: ["SKU001"], angles: ["front"], seqTo: 1, imageExt: "mp4", variants: ["selected"] });
    expect(files[0].name).toBe("PRJ012_SKU001_front_01_v1.mp4");
  });
});
