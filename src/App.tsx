import { useMemo, useState } from "react";
import { IMAGE_EXTS, type ImageExt, STEPS, VARIANTS, type VariantId } from "./lib/kinds";
import { parseList, validateFileName, validCode, validToken } from "./lib/naming";
import { type PlannedFile, planFiles } from "./lib/plan";
import { canRecordMp4, generate, type GenContext, MAX_PAD_MB, Mp4UnsupportedError } from "./lib/generate";
import { buildZip, downloadBlob } from "./lib/download";

const PREVIEW_LIMIT = 300;
const isMp4 = (f: PlannedFile) => f.ext.toLowerCase() === "mp4";

export default function App() {
  const [code, setCode] = useState("PRJ001");
  const [skuText, setSkuText] = useState("SKU001, SKU002");
  const [angleText, setAngleText] = useState("front, back");
  const [seqFrom, setSeqFrom] = useState(1);
  const [seqTo, setSeqTo] = useState(2);
  const [version, setVersion] = useState(1);
  const [imageExt, setImageExt] = useState<ImageExt>("jpg");
  const [count, setCount] = useState(2);
  const [padMB, setPadMB] = useState(0);
  const [variants, setVariants] = useState<VariantId[]>(STEPS[1].variants);
  const [busyPath, setBusyPath] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const working = busyPath !== null || status !== null;
  const [notes, setNotes] = useState<string[]>([]);

  const skus = useMemo(() => parseList(skuText), [skuText]);
  const angles = useMemo(() => parseList(angleText), [angleText]);
  const needsNaming = variants.some((id) => VARIANTS.find((v) => v.id === id)?.named);

  const errors: Record<string, string> = {};
  if (!validCode(code)) errors.code = "Chỉ gồm chữ không dấu và số, vd PRJ012";
  if (needsNaming) {
    const badSku = skus.filter((s) => !validToken(s));
    const badAngle = angles.filter((s) => !validToken(s));
    if (skus.length === 0) errors.skus = "Cần ít nhất một SKU";
    else if (badSku.length) errors.skus = `Không hợp lệ: ${badSku.join(", ")} (chỉ chữ không dấu, số, "-")`;
    if (angles.length === 0) errors.angles = "Cần ít nhất một góc";
    else if (badAngle.length) errors.angles = `Không hợp lệ: ${badAngle.join(", ")} (chỉ chữ không dấu, số, "-")`;
    if (!(Number.isInteger(seqFrom) && Number.isInteger(seqTo) && seqFrom >= 1 && seqTo >= seqFrom)) errors.seq = "STT từ ≥ 1 và đến ≥ từ";
    if (!(Number.isInteger(version) && version >= 0)) errors.version = "Phiên bản ≥ 0";
  }
  if (!(Number.isInteger(count) && count >= 1 && count <= 50)) errors.count = "Từ 1 đến 50";
  if (!(padMB >= 0 && padMB <= MAX_PAD_MB)) errors.padMB = `Từ 0 đến ${MAX_PAD_MB}`;
  const valid = Object.keys(errors).length === 0;

  const files = useMemo(
    () => (valid ? planFiles({ code, skus, angles, seqFrom, seqTo, version, imageExt, variants, count }) : []),
    [valid, code, skus, angles, seqFrom, seqTo, version, imageExt, variants, count],
  );
  const mp4Unsupported = files.some(isMp4) && !canRecordMp4();
  const ctx: GenContext = { code, skus, angles, padMB, width: 1600, height: 1200, videoSeconds: 2 };

  const toggle = (id: VariantId) =>
    setVariants((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : VARIANTS.map((v) => v.id).filter((v) => v === id || cur.includes(v))));

  async function downloadOne(f: PlannedFile) {
    setBusyPath(f.path);
    try {
      downloadBlob(await generate(f, ctx), f.name);
    } catch (e) {
      setNotes([`${f.name}: ${(e as Error).message}`]);
    } finally {
      setBusyPath(null);
    }
  }

  async function downloadZip() {
    const items: { path: string; blob: Blob }[] = [];
    const skipped: string[] = [];
    try {
      for (const [i, f] of files.entries()) {
        setStatus(`Đang tạo ${i + 1}/${files.length}: ${f.name}`);
        try {
          items.push({ path: f.path, blob: await generate(f, ctx) });
        } catch (e) {
          if (!(e instanceof Mp4UnsupportedError)) throw e;
          skipped.push(f.name);
        }
      }
      setStatus("Đang nén ZIP…");
      if (items.length) downloadBlob(await buildZip(items), `media-task-dummy_${code}.zip`);
      setNotes(skipped.length ? [`Bỏ qua ${skipped.length} file MP4: trình duyệt không ghi được MP4 (dùng Chrome/Edge).`] : []);
    } catch (e) {
      setNotes([(e as Error).message]);
    } finally {
      setStatus(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="flex items-center gap-4">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-12 shrink-0" />
        <div>
          <h1 className="text-2xl font-semibold">Tạo file dummy cho media-task</h1>
          <p className="text-sm text-slate-600">
            Tạo file thật, đặt tên đúng quy tắc, để upload tay khi đi qua các bước của dự án. Mọi thứ chạy trên trình duyệt, không gửi đi đâu.
          </p>
        </div>
      </header>

      <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Mã dự án" error={errors.code}>
          <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value.trim())} />
        </Field>
        <Field label="SKU (phẩy hoặc xuống dòng)" error={errors.skus}>
          <textarea className={inputCls} rows={2} value={skuText} onChange={(e) => setSkuText(e.target.value)} />
        </Field>
        <Field label="Góc chụp / scene" error={errors.angles}>
          <textarea className={inputCls} rows={2} value={angleText} onChange={(e) => setAngleText(e.target.value)} />
        </Field>
        <Field label="Định dạng Selected / Final">
          <select className={inputCls} value={imageExt} onChange={(e) => setImageExt(e.target.value as ImageExt)}>
            {IMAGE_EXTS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="STT từ – đến" error={errors.seq}>
          <div className="flex gap-2">
            <NumInput value={seqFrom} onChange={setSeqFrom} />
            <NumInput value={seqTo} onChange={setSeqTo} />
          </div>
        </Field>
        <Field label="Phiên bản (v)" error={errors.version}>
          <NumInput value={version} onChange={setVersion} />
        </Field>
        <Field label="Số file mỗi loại khác" error={errors.count}>
          <NumInput value={count} onChange={setCount} />
        </Field>
        <Field label="Dung lượng thêm (MB, cho CR3/jpg/png)" error={errors.padMB}>
          <NumInput value={padMB} onChange={setPadMB} />
        </Field>
      </section>

      <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {STEPS.map((s) => (
            <button
              key={s.id}
              title={s.hint}
              onClick={() => setVariants(s.variants)}
              className={`rounded-full border px-3 py-1 text-sm ${
                s.variants.length === variants.length && s.variants.every((v) => variants.includes(v))
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 hover:bg-slate-100"
              }`}
            >
              {s.label}
            </button>
          ))}
          <button onClick={() => setVariants(VARIANTS.map((v) => v.id))} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">
            Tất cả
          </button>
        </div>
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
          {VARIANTS.map((v) => (
            <label key={v.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={variants.includes(v.id)} onChange={() => toggle(v.id)} />
              <span>{v.label}</span>
              <span className="text-xs text-slate-400">{v.folder}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={!valid || files.length === 0 || working}
            onClick={downloadZip}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            Tải ZIP ({files.length} file)
          </button>
          {status && <span className="text-sm text-slate-600">{status}</span>}
        </div>
        {mp4Unsupported && (
          <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-800">Trình duyệt này không ghi được MP4; file MP4 sẽ bị bỏ qua. Dùng Chrome hoặc Edge bản mới.</p>
        )}
        {notes.map((n) => (
          <p key={n} className="rounded-md bg-red-50 p-2 text-sm text-red-700">
            {n}
          </p>
        ))}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Tên file</th>
                <th className="px-3 py-2">Loại</th>
                <th className="px-3 py-2">Thư mục</th>
                <th className="px-3 py-2">Quy tắc tên</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {files.slice(0, PREVIEW_LIMIT).map((f) => {
                const named = VARIANTS.find((v) => v.id === f.variant)?.named;
                const err = named ? validateFileName(f.name, code) : null;
                return (
                  <tr key={f.path} className="border-t border-slate-100">
                    <td className="px-3 py-1.5 font-mono">{f.name}</td>
                    <td className="px-3 py-1.5">{f.kind}</td>
                    <td className="px-3 py-1.5 text-slate-500">{f.folder}</td>
                    <td className="px-3 py-1.5">{!named ? <span className="text-slate-400">tự do</span> : err ? <span className="text-red-600">{err}</span> : <span className="text-green-700">hợp lệ</span>}</td>
                    <td className="px-3 py-1.5 text-right">
                      <button disabled={working} onClick={() => downloadOne(f)} className="text-blue-700 hover:underline disabled:opacity-40">
                        {busyPath === f.path ? "Đang tạo…" : "Tải"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {files.length > PREVIEW_LIMIT && <p className="p-2 text-center text-xs text-slate-500">… và {files.length - PREVIEW_LIMIT} file nữa (có trong ZIP)</p>}
          {files.length === 0 && <p className="p-4 text-center text-sm text-slate-500">{valid ? "Chưa chọn loại file nào" : "Sửa các trường báo lỗi ở trên"}</p>}
        </div>
      </section>
    </main>
  );
}

const inputCls = "w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-900 focus:outline-none";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  );
}

function NumInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <input type="number" className={inputCls} value={Number.isNaN(value) ? "" : value} onChange={(e) => onChange(e.target.valueAsNumber)} />;
}
