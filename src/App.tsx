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

  const allSelected = variants.length === VARIANTS.length;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Media Dummy — trang chủ">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" />
          <span>media<span className="brand-light">dummy</span></span>
        </a>
        <div className="topbar-meta"><span className="live-dot" /> Chạy hoàn toàn trên trình duyệt</div>
        <a className="topbar-link" href="https://github.com/chillgroup/media-task" target="_blank" rel="noreferrer">Tài liệu dự án <span aria-hidden="true">↗</span></a>
      </header>

      <div className="workspace" id="top">
        <section className="intro">
          <div className="eyebrow"><span className="eyebrow-mark">MD</span> CÔNG CỤ HỖ TRỢ MEDIA-TASK</div>
          <h1>Tạo bộ file mẫu,<br /><span>sẵn sàng cho quy trình.</span></h1>
          <p>Chuẩn bị file dummy đúng định dạng và quy tắc đặt tên để kiểm thử từng bước của dự án.</p>
          <div className="privacy-note"><span aria-hidden="true">◉</span> File được tạo ngay trên thiết bị. Không tải lên máy chủ.</div>
        </section>

        <div className="content-grid">
          <div className="form-column">
            <section className="panel config-panel" aria-labelledby="config-title">
              <div className="panel-heading">
                <div className="section-index">01</div>
                <div><h2 id="config-title">Thông tin bộ file</h2><p>Cấu hình dữ liệu dùng để tạo file</p></div>
              </div>
              <div className="form-grid">
                <Field label="Mã dự án" error={errors.code} className="field-wide">
                  <input className="control mono" value={code} onChange={(e) => setCode(e.target.value.trim())} aria-invalid={!!errors.code} />
                </Field>
                <Field label="SKU" hint="Phân tách bằng dấu phẩy hoặc xuống dòng" error={errors.skus}>
                  <textarea className="control" rows={2} value={skuText} onChange={(e) => setSkuText(e.target.value)} aria-invalid={!!errors.skus} />
                </Field>
                <Field label="Góc chụp / scene" hint="Ví dụ: front, back" error={errors.angles}>
                  <textarea className="control" rows={2} value={angleText} onChange={(e) => setAngleText(e.target.value)} aria-invalid={!!errors.angles} />
                </Field>
                <Field label="Định dạng Selected / Final" className="field-wide">
                  <select className="control" value={imageExt} onChange={(e) => setImageExt(e.target.value as ImageExt)}>
                    {IMAGE_EXTS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </Field>
                <Field label="STT từ – đến" error={errors.seq}>
                  <div className="joined-controls"><NumInput value={seqFrom} onChange={setSeqFrom} /><span>đến</span><NumInput value={seqTo} onChange={setSeqTo} /></div>
                </Field>
                <Field label="Phiên bản (v)" error={errors.version}><NumInput value={version} onChange={setVersion} /></Field>
                <Field label="Số file mỗi loại khác" error={errors.count}><NumInput value={count} onChange={setCount} /></Field>
                <Field label="Dung lượng thêm (MB)" hint="Áp dụng cho CR3 / JPG / PNG" error={errors.padMB}><NumInput value={padMB} onChange={setPadMB} /></Field>
              </div>
            </section>

            <section className="panel stages-panel" aria-labelledby="stages-title">
              <div className="panel-heading compact-heading">
                <div className="section-index">02</div>
                <div><h2 id="stages-title">Chọn giai đoạn</h2><p>Chọn bộ file theo tiến trình sản xuất</p></div>
                <button className="text-action" onClick={() => setVariants(allSelected ? [] : VARIANTS.map((v) => v.id))}>{allSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}</button>
              </div>
              <div className="preset-list" role="group" aria-label="Bộ giai đoạn">
                {STEPS.map((s) => (
                  <button key={s.id} title={s.hint} onClick={() => setVariants(s.variants)} className={`preset-button ${s.variants.length === variants.length && s.variants.every((v) => variants.includes(v)) ? "is-active" : ""}`}>
                    <span>{s.label}</span><span className="preset-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              <div className="variant-list">
                {VARIANTS.map((v) => (
                  <label key={v.id} className={`variant-option ${variants.includes(v.id) ? "is-checked" : ""}`}>
                    <input type="checkbox" checked={variants.includes(v.id)} onChange={() => toggle(v.id)} />
                    <span className="checkmark" aria-hidden="true">✓</span>
                    <span className="variant-copy"><span>{v.label}</span><small>{v.folder}</small></span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <aside className="preview-column">
            <section className="preview-summary" aria-label="Tổng quan bộ file">
              <div><span className="summary-label">FILE DỰ KIẾN</span><strong>{files.length}</strong><span className="summary-caption">file trong bộ</span></div>
              <div className="summary-divider" />
              <div><span className="summary-label">DỰ ÁN</span><strong className="project-code">{validCode(code) ? code : "—"}</strong><span className="summary-caption">mã bộ file</span></div>
            </section>
            <section className="panel file-panel" aria-labelledby="files-title">
              <div className="file-panel-heading">
                <div><div className="eyebrow small-eyebrow">03 / KIỂM TRA ĐẦU RA</div><h2 id="files-title">Danh sách file</h2></div>
                <span className="count-pill">{files.length} file</span>
              </div>
              <div className="download-row">
                <button disabled={!valid || files.length === 0 || working} onClick={downloadZip} className="download-button">
                  <span className="download-icon" aria-hidden="true">↓</span> Tải toàn bộ ZIP <span className="button-count">{files.length}</span>
                </button>
                {status && <p className="progress-message" role="status">{status}</p>}
              </div>
              {mp4Unsupported && <p className="notice notice-warning" role="status">Trình duyệt chưa hỗ trợ tạo MP4. File này sẽ được bỏ qua khi tải ZIP; hãy thử Chrome hoặc Edge.</p>}
              {notes.map((n) => <p key={n} className="notice notice-error" role="alert">{n}</p>)}
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Tên file</th><th>Loại</th><th>Thư mục</th><th>Quy tắc</th><th><span className="sr-only">Tải file</span></th></tr></thead>
                  <tbody>
                    {files.slice(0, PREVIEW_LIMIT).map((f) => {
                      const named = VARIANTS.find((v) => v.id === f.variant)?.named;
                      const err = named ? validateFileName(f.name, code) : null;
                      return <tr key={f.path}>
                        <td className="file-name">{f.name}</td><td>{f.kind}</td><td className="folder-name">{f.folder}</td>
                        <td>{!named ? <span className="rule-muted">Tự do</span> : err ? <span className="rule-invalid">{err}</span> : <span className="rule-valid"><span aria-hidden="true">✓</span> Hợp lệ</span>}</td>
                        <td className="action-cell"><button disabled={working} onClick={() => downloadOne(f)} className="row-download">{busyPath === f.path ? "Đang tạo…" : "Tải ↓"}</button></td>
                      </tr>;
                    })}
                  </tbody>
                </table>
                {files.length > PREVIEW_LIMIT && <p className="table-footnote">Còn {files.length - PREVIEW_LIMIT} file nữa trong gói ZIP.</p>}
                {files.length === 0 && <div className="empty-state"><span aria-hidden="true">＋</span><strong>{valid ? "Chưa chọn loại file" : "Cần kiểm tra lại thông tin"}</strong><p>{valid ? "Chọn ít nhất một loại file để xem trước." : "Sửa các trường được đánh dấu ở bên trái."}</p></div>}
              </div>
            </section>
            <p className="footer-note">MEDIA DUMMY <span>·</span> TẠO FILE CỤC BỘ, AN TOÀN VÀ RIÊNG TƯ</p>
          </aside>
        </div>
      </div>
    </main>
  );
}

const inputCls = "control";

function Field({ label, hint, error, className = "", children }: { label: string; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

function NumInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <input type="number" className={inputCls} value={Number.isNaN(value) ? "" : value} onChange={(e) => onChange(e.target.valueAsNumber)} />;
}
