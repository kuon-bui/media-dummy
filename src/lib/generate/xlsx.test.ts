import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { retouchSheet } from "./xlsx";

describe("retouchSheet", () => {
  it("sheet Retouch có một dòng mỗi SKU × góc", async () => {
    const b = retouchSheet({ code: "PRJ012", skus: ["SKU001", "SKU002"], angles: ["front"] });
    expect(b.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    const wb = XLSX.read(new Uint8Array(await b.arrayBuffer()));
    expect(wb.SheetNames).toEqual(["Retouch"]);
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(wb.Sheets.Retouch);
    expect(rows.map((r) => [r.SKU, r["Góc"]])).toEqual([
      ["SKU001", "front"],
      ["SKU002", "front"],
    ]);
  });
});
