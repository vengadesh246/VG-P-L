import { useRef, useState } from "react";

const todayStamp = () => new Date().toISOString().slice(0, 10);

const collectData = () => {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !k.startsWith("__")) data[k] = localStorage.getItem(k);
  }
  return data;
};

const humanSize = () => {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !k.startsWith("__")) {
      bytes += (k.length + (localStorage.getItem(k) || "").length) * 2;
    }
  }
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
};

const DATA_KEYS = ["stocks", "incomes", "expenses", "customers", "suppliers", "paddyData"];

const readCounts = () =>
  DATA_KEYS.map((key) => {
    let n = 0;
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      n = Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 0;
    } catch {
      n = 0;
    }
    return { key, n };
  });

export default function DataBackup() {
  const fileRef = useRef(null);
  const textRef = useRef(null);

  const [msg, setMsg]         = useState(null); // { type: "ok" | "err" | "info", text }
  const [name, setName]       = useState(`vengad_backup_${todayStamp()}`);
  const [ioText, setIoText]   = useState("");
  const [busy, setBusy]       = useState(false);

  /* ---------- Build JSON ---------- */
  const buildJSON = () =>
    JSON.stringify(
      {
        app: "Vengad",
        version: 1,
        exportedAt: new Date().toISOString(),
        size: humanSize(),
        data: collectData(),
      },
      null,
      2
    );

  const safeName = () => (name || `vengad_backup_${todayStamp()}`).replace(/[^\w\-]+/g, "_");

  /* ---------- DOWNLOAD ---------- */
  const download = async () => {
    setBusy(true);
    const json = buildJSON();
    const fileName = `${safeName()}.json`;
    const blob = new Blob([json], { type: "application/json" });

    // 1) Best mobile experience: Web Share API (file goes to Files/Downloads)
    try {
      const file = new File([blob], fileName, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Vengad Backup" });
        setMsg({ type: "ok", text: "✅ Backup shared. Save it from the share sheet." });
        setBusy(false);
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        setMsg({ type: "info", text: "Sharing cancelled." });
        setBusy(false);
        return;
      }
      // any other error → fall through to normal download
    }

    // 2) Standard download (Android Chrome, desktop)
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 2000);

      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

      setMsg({
        type: "ok",
        text: isIOS
          ? "✅ Backup created. If you don't see the file, use “Copy backup text” below and paste it on the other device."
          : "✅ Backup downloaded to your device (check Downloads).",
      });
    } catch {
      setMsg({ type: "err", text: "❌ Download failed. Use “Copy backup text” instead." });
    } finally {
      setBusy(false);
    }
  };

  /* ---------- COPY TEXT (works everywhere, cross-device) ---------- */
  const copyText = async () => {
    const json = buildJSON();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(json);
        setMsg({ type: "ok", text: "✅ Backup copied to clipboard. Paste it in WhatsApp / Notes / email." });
        return;
      }
    } catch {
      /* fall through */
    }
    setIoText(json);
    setTimeout(() => {
      textRef.current?.focus();
      textRef.current?.select();
    }, 60);
    setMsg({ type: "info", text: "Long-press the text below → Select All → Copy." });
  };

  /* ---------- RESTORE ---------- */
  const applyBackup = (rawText) => {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      setMsg({ type: "err", text: "❌ Invalid backup: not valid JSON." });
      return;
    }

    // Accept { data: {...} }  OR  plain { key: "value" }  OR  the inner data object
    let data = null;
    if (parsed && parsed.data && typeof parsed.data === "object") data = parsed.data;
    else if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed;

    if (!data || !Object.keys(data).length) {
      setMsg({ type: "err", text: "❌ Backup contains no data." });
      return;
    }

    const keys = Object.keys(data);
    if (!window.confirm(`Restore ${keys.length} data set(s)?\n\nThis will REPLACE current data on this device.`)) return;

    try {
      keys.forEach((k) => {
        if (!k || k.startsWith("__")) return;
        const v = data[k];
        localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      });
      setMsg({ type: "ok", text: `✅ Restored ${keys.length} data set(s). Reloading…` });
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      setMsg({ type: "err", text: "❌ Restore failed. Storage may be full." });
    }
  };

  const restoreFromFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => applyBackup(ev.target.result);
    reader.onerror = () => setMsg({ type: "err", text: "❌ Could not read the file." });
    reader.readAsText(file);
    e.target.value = ""; // allow picking the same file again
  };

  const restoreFromText = () => {
    if (!ioText.trim()) {
      setMsg({ type: "err", text: "Paste the backup text first." });
      return;
    }
    applyBackup(ioText.trim());
  };

  /* ---------- CLEAR ---------- */
  const clearAll = () => {
    if (!window.confirm("⚠️ Delete ALL app data on this device?\n\nMake a backup first!")) return;
    if (!window.confirm("Are you absolutely sure? Tap OK to delete everything.")) return;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && !k.startsWith("__")) localStorage.removeItem(k);
    }
    setMsg({ type: "ok", text: "🗑 All data cleared. Reloading…" });
    setTimeout(() => window.location.reload(), 800);
  };

  const summary = readCounts();

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>💾 Backup & Restore</h2>

      {msg && (
        <div
          className="card"
          style={{
            borderLeft: `4px solid ${
              msg.type === "ok" ? "var(--success)" : msg.type === "err" ? "var(--danger)" : "var(--primary)"
            }`,
          }}
        >
          {msg.text}
        </div>
      )}

      {/* ---------- CURRENT DATA ---------- */}
      <div className="card">
        <h3 className="section-title">📊 Current Data ({humanSize()})</h3>
        <div className="table-wrap">
          <table>
            <tbody>
              {summary.map((s) => (
                <tr key={s.key}>
                  <td style={{ textTransform: "capitalize" }}>{s.key}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{s.n} records</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- DOWNLOAD ---------- */}
      <div className="card">
        <h3 className="section-title">⬇️ Download Backup</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Backup name" />
        <div className="btn-row">
          <button className="btn-success" onClick={download} disabled={busy}>
            {busy ? "⏳ Please wait…" : `📥 Save ${safeName()}.json`}
          </button>
          <button className="btn-secondary" onClick={copyText}>📋 Copy backup text</button>
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
          On phones the file will be sent to your <strong>Files / Downloads</strong> app (or the share sheet).
          If it doesn't appear, tap <strong>Copy backup text</strong> and paste it into Notes / WhatsApp to move it.
        </p>
      </div>

      {/* ---------- RESTORE ---------- */}
      <div className="card">
        <h3 className="section-title">⬆️ Restore on This Device</h3>

        <button className="btn-secondary" style={{ width: "100%" }} onClick={() => fileRef.current.click()}>
          📂 Choose backup .json file
        </button>
        <input
          type="file"
          accept=".json,application/json,text/plain"
          ref={fileRef}
          onChange={restoreFromFile}
          style={{ display: "none" }}
        />

        <p className="muted" style={{ fontSize: 12, margin: "12px 0 6px" }}>
          …or paste the backup text below:
        </p>
        <textarea
          ref={textRef}
          rows={5}
          value={ioText}
          onChange={(e) => setIoText(e.target.value)}
          placeholder='{"app":"Vengad", "data": {...} }'
          style={{ fontFamily: "monospace", fontSize: 12 }}
        />
        <div className="btn-row">
          <button onClick={restoreFromText}>♻️ Restore from text</button>
          <button className="btn-ghost" onClick={() => setIoText("")}>Clear</button>
        </div>
      </div>

      {/* ---------- DANGER ---------- */}
      <div className="card" style={{ borderLeft: "4px solid var(--danger)" }}>
        <h3 className="section-title">🗑 Danger Zone</h3>
        <button className="btn-danger" style={{ width: "100%" }} onClick={clearAll}>
          Delete All Data on This Device
        </button>
      </div>
    </div>
  );
}