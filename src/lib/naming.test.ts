import { describe, expect, it } from "vitest";
import { fileName, parseList, validateFileName, validToken } from "./naming";

describe("fileName", () => {
  it("dựng tên theo quy tắc, đuôi viết thường, STT 2 chữ số", () => {
    expect(fileName("PRJ012", "SKU345", "45deg", 2, 2, ".JPG")).toBe("PRJ012_SKU345_45deg_02_v2.jpg");
    expect(fileName("PRJ012", "SKU345", "front", 100, 1, "png")).toBe("PRJ012_SKU345_front_100_v1.png");
  });
});

describe("validateFileName", () => {
  it("hợp lệ trả null", () => {
    expect(validateFileName("PRJ012_SKU-1_45deg_01_v1.mp4", "PRJ012")).toBeNull();
    expect(validateFileName("PRJ012_SKU1_front_01_v3.JPEG", "PRJ012")).toBeNull();
  });
  it("báo lỗi mã khác, đuôi sai, STT 1 chữ số", () => {
    expect(validateFileName("PRJ013_SKU1_front_01_v1.jpg", "PRJ012")).toMatch(/mã dự án/);
    expect(validateFileName("PRJ012_SKU1_front_01_v1.gif", "PRJ012")).toMatch(/đuôi/);
    expect(validateFileName("PRJ012_SKU1_front_1_v1.jpg", "PRJ012")).toMatch(/dạng/);
  });
});

describe("validToken", () => {
  it("chỉ nhận chữ không dấu, số, gạch ngang", () => {
    expect(validToken("SKU-001")).toBe(true);
    expect(validToken("áo")).toBe(false);
    expect(validToken("a b")).toBe(false);
    expect(validToken("a_b")).toBe(false);
    expect(validToken("")).toBe(false);
  });
});

describe("parseList", () => {
  it("tách theo dấu phẩy / xuống dòng, trim, bỏ rỗng và trùng", () => {
    expect(parseList("a, b\na,,")).toEqual(["a", "b"]);
    expect(parseList("  ")).toEqual([]);
  });
});
