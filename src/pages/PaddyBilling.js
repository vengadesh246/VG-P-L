import { useState, useEffect, useCallback, useRef } from "react";
import { toPng } from "html-to-image";

const DEFAULT_OUTTURN = { paddyOutturn: 45, kurunaiOutturn: 3 };
const DEFAULT_BAG_RATE = 450;
const RICE_BAG_RATE = 12;
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const r3 = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000;

const COMPANY_NAME   = "சௌடம்மாள் அரிசி ஆலை";
const MOBILE_NUMBERS = ["7092492023", "7598231354"];

/* ---- Shared table cell styles (bold, dark, larger) ---- */
const thStyle = {
  border: "1.5px solid #000",
  padding: "8px 6px",
  textAlign: "center",
  background: "#e8e8e8",
  fontSize: 15,
  fontWeight: 800,
  color: "#000",
};
const tdStyle = {
  border: "1.5px solid #000",
  padding: "8px 6px",
  fontWeight: 800,
  color: "#000",
  fontSize: 14,
};
const tdCenter = { ...tdStyle, textAlign: "center" };
const tdRight  = { ...tdStyle, textAlign: "right" };

export default function PaddyBilling({ onBack }) {
  const [paddyData, setPaddyData]         = useState([]);
  const [selected, setSelected]           = useState([]);
  const [results, setResults]             = useState([]);
  const [search, setSearch]               = useState("");
  const [outturn, setOutturn]             = useState(DEFAULT_OUTTURN);
  const [showSettings, setShowSettings]   = useState(false);
  const [showDelivered, setShowDelivered] = useState(false);
  const [rateDrafts, setRateDrafts]       = useState({});
  const [downloading, setDownloading]     = useState(null);

  const billRefs = useRef({});

  useEffect(() => {
    setPaddyData(JSON.parse(localStorage.getItem("paddyData")) || []);
  }, []);

  // ---------- Core formulas ----------
  const calcBags = (kg) => {
    if (kg > 76) {
      const full = Math.floor(kg / 76);
      return r3(full + ((kg % 76) / 100));
    }
    return parseFloat("1." + kg.toString().padStart(2, "0"));
  };

  const calcBagCost = (bags, rate) => {
    const full = Math.floor(bags);
    const partialKG = Math.round((bags - full) * 100);
    return r2(full * rate + partialKG * 5);
  };

  const calcEKuli = (bags) => {
    const full = Math.floor(bags);
    const partialKG = (bags - full) * 100;
    return full * 5 + (partialKG >= 1 ? 5 : 0);
  };

  const calcPaddyOutturn = (bags, val) => {
    const full = Math.floor(bags);
    const partialKG = (bags - full) * 100;
    return r2(full * val + partialKG / 1.7);
  };

  const calcRiceBags = (paddyOut) => {
    const full = Math.floor(paddyOut / 25);
    const partial = (paddyOut % 25) / 100;
    return r3(full + partial);
  };

  const calcKurunai = (bags, val) => r2(bags * val);

  const calcThavudu = (bags) => {
    const full = Math.floor(bags);
    const partialKG = (bags - full) * 100;
    return Math.round(full * 16 + Math.floor(partialKG / 5) + 1);
  };

  const calcRiceBagCost = (riceBags, kurunai) => {
    const full = Math.floor(riceBags);
    let cost = full * RICE_BAG_RATE;
    if (riceBags > full) cost += RICE_BAG_RATE;
    const kurunaiBags = Math.ceil(kurunai / 50);
    return r2(cost + kurunaiBags * RICE_BAG_RATE);
  };

  const calcAKuli = (riceBags, kurunai, thavudu) => {
    const full = Math.floor(riceBags);
    let r = full * 2;
    if (riceBags > full) r += 2;
    r += Math.floor(kurunai / 50) * 5;
    r += Math.floor(thavudu / 50) * 2;
    return r;
  };

  const calcAll = useCallback((kg, bagRate) => {
    const bags    = calcBags(kg);
    const bagCost = calcBagCost(bags, bagRate);
    const eKuli   = calcEKuli(bags);
    const pOut    = calcPaddyOutturn(bags, outturn.paddyOutturn);
    const rBags   = calcRiceBags(pOut);
    const kurunai = calcKurunai(bags, outturn.kurunaiOutturn);
    const thavudu = calcThavudu(bags);
    const rCost   = calcRiceBagCost(rBags, kurunai);
    const aKuli   = calcAKuli(rBags, kurunai, thavudu);
    const eaKuli  = eKuli + aKuli;
    return {
      bags: r3(bags),
      bagCost,
      eKuli,
      aKuli,
      eaKuli,
      paddyOutturn: r2(pOut),
      riceBags: r3(rBags),
      kurunai,
      thavudu,
      riceBagCost: rCost,
      totalCost: r2(bagCost + eaKuli + rCost),
    };
  }, [outturn]);

  const pending   = paddyData.filter(p => p.status !== "delivered");
  const delivered = paddyData.filter(p => p.status === "delivered");
  const filtered  = pending.filter(p =>
    (p.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (c) => {
    setSelected(s =>
      s.find(x => x.id === c.id)
        ? s.filter(x => x.id !== c.id)
        : [...s, c]
    );
  };

  const generate = () => {
    if (!selected.length) return alert("Select at least one customer");
    setRateDrafts({});
    setResults(selected.map(c => ({
      customer: c,
      bagRate: DEFAULT_BAG_RATE,
      bill: calcAll(Number(c.kg) || 0, DEFAULT_BAG_RATE),
    })));
  };

  const updateBagRate = (customerId, newRate) => {
    setResults(prev =>
      prev.map(item =>
        item.customer.id === customerId
          ? {
              ...item,
              bagRate: newRate,
              bill: calcAll(Number(item.customer.kg) || 0, newRate),
            }
          : item
      )
    );
  };

  const markDelivered = () => {
    if (!results.length) return;
    if (!window.confirm("Mark these customers as delivered?")) return;
    const ids = results.map(r => r.customer.id);
    const updated = paddyData.map(p =>
      ids.includes(p.id)
        ? { ...p, status: "delivered", deliveredDate: new Date().toLocaleDateString("en-CA") }
        : p
    );
    localStorage.setItem("paddyData", JSON.stringify(updated));
    setPaddyData(updated);
    setSelected([]);
    setResults([]);
    setRateDrafts({});
  };

  // ---------- Download bill as image ----------
  const downloadBill = async (customerId) => {
    const node = billRefs.current[customerId];
    if (!node) return alert("Bill not found");

    setDownloading(customerId);

    // Temporarily hide the input border so the image looks clean
    const input = node.querySelector('input[type="number"]');
    const savedInput = {};
    if (input) {
      savedInput.border     = input.style.border;
      savedInput.background = input.style.background;
      savedInput.width      = input.style.width;
      savedInput.padding    = input.style.padding;
      input.style.border     = "none";
      input.style.background = "transparent";
      input.style.width      = "auto";
      input.style.padding    = "0";
    }

    try {
      const dataUrl = await toPng(node, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const filename = `Bill_${customerId}.png`;
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

      if (isIOS) {
        // iOS Safari doesn't download files reliably → open in new tab
        const w = window.open();
        if (w) {
          w.document.write(`
            <html><head><title>${filename}</title></head>
            <body style="margin:0;background:#222;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;">
              <div style="text-align:center;color:#fff;padding:16px;">
                <p style="font-weight:800;">👇 Long-press the image → "Save Image"</p>
                <img src="${dataUrl}" style="max-width:96%;border:2px solid #fff;border-radius:4px;" />
              </div>
            </body></html>
          `);
          w.document.close();
        }
      } else {
        // Android Chrome / desktop → direct download
        const link = document.createElement("a");
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        alert("✅ Bill saved as image! Check your Downloads / Gallery.");
      }
    } catch (err) {
      console.error("Download failed:", err);
      alert("❌ Failed to save image. Please try again.");
    } finally {
      if (input) Object.assign(input.style, savedInput);
      setDownloading(null);
    }
  };

  // ---------- Display helpers ----------
  const bagDisplay = (kg) => {
    if (kg > 76) {
      const full = Math.floor(kg / 76);
      const remaining = kg % 76;
      return `(${full}+${String(remaining).padStart(2, "0")})`;
    }
    return `(1+${String(kg).padStart(2, "0")})`;
  };

  const riceBagDisplay = (riceBags) => {
    const full = Math.floor(riceBags);
    const partial = Math.floor(riceBags * 100) % 100;
    return `(${full}+${String(partial).padStart(2, "0")})`;
  };

  const todayStr = new Date().toLocaleDateString("en-CA");

  return (
    <div>
      {/* ===== TOP BAR ===== */}
      <div className="row-between" style={{ marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>🧮 Paddy Billing</h2>
        <button className="btn-ghost" onClick={onBack}>← Back</button>
      </div>

      <div className="grid-2" style={{ marginBottom: 12 }}>
        <button className="btn-ghost" onClick={() => setShowSettings(true)}>
          ⚙️ Outturn: {outturn.paddyOutturn}%
        </button>
        <button className="btn-ghost" onClick={() => setShowDelivered(!showDelivered)}>
          ✅ Delivered ({delivered.length})
        </button>
      </div>

      <input placeholder="🔍 Search customer…" value={search}
        onChange={e => setSearch(e.target.value)} />

      <h3 className="section-title">Pending ({filtered.length})</h3>
      {filtered.length === 0 && <div className="card empty">No pending entries</div>}

      {filtered.map(c => {
        const isSel = !!selected.find(x => x.id === c.id);
        return (
          <div key={c.id} className="card"
            style={{ borderLeft: isSel ? "4px solid var(--primary)" : "1px solid var(--border)" }}>
            <div className="row-between">
              <div onClick={() => toggle(c)} style={{ flex: 1, cursor: "pointer" }}>
                <strong>{c.name}</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  {c.type} · {c.kg} kg · {c.date}
                </div>
              </div>
              <input type="checkbox" checked={isSel} onChange={() => toggle(c)}
                style={{ width: 22, height: 22, marginBottom: 0 }} />
            </div>
          </div>
        );
      })}

      {selected.length > 0 && (
        <button style={{ width: "100%", marginTop: 10 }} onClick={generate}>
          Calculate Bills for {selected.length} customer(s)
        </button>
      )}

      {/* ===== BILL SUMMARY ===== */}
      {results.length > 0 && (
        <>
          <h3 className="section-title" style={{ marginTop: 16 }}>📊 Bill Summary</h3>

          {results.map(({ customer, bill, bagRate }) => (
            <div key={customer.id} style={{ marginBottom: 18 }}>

              {/* --- Bill card (this is what gets captured) --- */}
              <div
                ref={el => { billRefs.current[customer.id] = el; }}
                style={{
                  background: "#fff",
                  border: "2.5px solid #000",
                  borderRadius: 4,
                  padding: 12,
                  color: "#000",
                  fontFamily: "'Noto Sans Tamil', 'Segoe UI', sans-serif",
                }}>

                {/* Company name */}
                <div style={{
                  textAlign: "center",
                  fontSize: 22,
                  fontWeight: 900,
                  color: "#000",
                  marginBottom: 6,
                  letterSpacing: 0.4,
                }}>
                  {COMPANY_NAME}
                </div>

                {/* Date + Name (left)  ·  Mobile numbers (right) */}
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                  marginBottom: 8,
                }}>
                  {/* Left: date + name */}
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 800,
                      color: "#000",
                    }}>
                      தேதி: {todayStr}
                    </div>
                    <div style={{
                      fontSize: 15,
                      fontWeight: 800,
                      color: "#000",
                      marginTop: 4,
                    }}>
                      பெயர்: {customer.name}
                    </div>
                  </div>

                  {/* Right: mobile numbers — bigger & bold */}
                  <div style={{
                    textAlign: "right",
                    fontSize: 16,
                    fontWeight: 900,
                    color: "#000",
                    lineHeight: 1.4,
                    whiteSpace: "nowrap",
                  }}>
                    {MOBILE_NUMBERS.map((num, i) => (
                      <div key={i}>{num}</div>
                    ))}
                  </div>
                </div>

                {/* Bill table */}
                <table style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#000",
                }}>
                  <thead>
                    <tr>
                      <th style={{ ...thStyle, width: "28%" }}>விலை</th>
                      <th style={thStyle}>விவரம்</th>
                      <th style={{ ...thStyle, width: "24%" }}>ரூ. பை.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Row 1: Paddy bags (rate editable) */}
                    <tr>
                      <td style={tdCenter}>
                        <input
                          type="number"
                          value={rateDrafts[customer.id] ?? bagRate}
                          onChange={e => {
                            const v = e.target.value;
                            setRateDrafts(prev => ({ ...prev, [customer.id]: v }));
                            if (v !== "" && !isNaN(Number(v)) && Number(v) > 0) {
                              updateBagRate(customer.id, Number(v));
                            }
                          }}
                          onBlur={e => {
                            const v = e.target.value.trim();
                            const n = v === "" ? DEFAULT_BAG_RATE : Number(v);
                            if (!isNaN(n) && n > 0) {
                              updateBagRate(customer.id, n);
                            }
                            setRateDrafts(prev => {
                              const copy = { ...prev };
                              delete copy[customer.id];
                              return copy;
                            });
                          }}
                          style={{
                            width: "85%",
                            padding: "4px 2px",
                            textAlign: "center",
                            fontWeight: 800,
                            fontSize: 14,
                            border: "1px solid #666",
                            borderRadius: 3,
                            color: "#000",
                            background: "#fff",
                            marginBottom: 0,
                          }}
                        />
                      </td>
                      <td style={tdStyle}>
                        நெல் மூட்டை {bagDisplay(Number(customer.kg) || 0)}
                      </td>
                      <td style={tdRight}>
                        ₹{bill.bagCost.toFixed(2)}
                      </td>
                    </tr>

                    {/* Row 2: E&A Kuli */}
                    <tr>
                      <td style={tdCenter}></td>
                      <td style={tdStyle}>E&amp;A கூலி</td>
                      <td style={tdRight}>₹{bill.eaKuli.toFixed(2)}</td>
                    </tr>

                    {/* Row 3: Rice bag */}
                    <tr>
                      <td style={tdCenter}>₹{RICE_BAG_RATE}</td>
                      <td style={tdStyle}>
                        அரிசி பை {riceBagDisplay(bill.riceBags)}
                      </td>
                      <td style={tdRight}>₹{bill.riceBagCost.toFixed(2)}</td>
                    </tr>

                    {/* Row 4: Kurunai KG */}
                    <tr>
                      <td style={tdCenter}></td>
                      <td style={tdStyle}>
                        குருணை ({Math.round(bill.kurunai)}KG)
                      </td>
                      <td style={tdRight}></td>
                    </tr>

                    {/* Row 5: Thavudu */}
                    <tr>
                      <td style={tdCenter}></td>
                      <td style={tdStyle}>
                        தவிடு ({bill.thavudu})
                      </td>
                      <td style={tdRight}></td>
                    </tr>

                    {/* Row 6: Grand total */}
                    <tr style={{ background: "#fff8dc" }}>
                      <td style={tdCenter}></td>
                      <td style={tdStyle}>மொத்தம்</td>
                      <td style={{ ...tdRight, fontSize: 15 }}>
                        ₹{bill.totalCost.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* --- Download button (outside capture area) --- */}
              <button
                onClick={() => downloadBill(customer.id)}
                disabled={downloading === customer.id}
                style={{
                  width: "100%",
                  marginTop: 8,
                  background: "#0ea5e9",
                  color: "#fff",
                  border: "none",
                  padding: "12px",
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: downloading === customer.id ? "wait" : "pointer",
                  opacity: downloading === customer.id ? 0.7 : 1,
                }}>
                {downloading === customer.id
                  ? "⏳ Generating image…"
                  : "📥 Download Bill as Image"}
              </button>
            </div>
          ))}

          <button
            className="btn-success"
            style={{ width: "100%", marginTop: 10 }}
            onClick={markDelivered}
          >
            ✅ Mark {results.length} as Delivered
          </button>
        </>
      )}

      {/* ===== DELIVERED LIST ===== */}
      {showDelivered && (
        <>
          <h3 className="section-title" style={{ marginTop: 16 }}>✅ Delivered ({delivered.length})</h3>
          {delivered.map(c => (
            <div key={c.id} className="card" style={{ background: "rgba(16,185,129,0.08)" }}>
              <div className="row-between">
                <strong>{c.name}</strong>
                <span className="pill pill-green">DONE</span>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                {c.type} · {c.kg} kg · {c.deliveredDate}
              </div>
            </div>
          ))}
        </>
      )}

      {/* ===== OUTTURN SETTINGS ===== */}
      {showSettings && (
        <div className="more-sheet-backdrop" onClick={() => setShowSettings(false)}>
          <div className="more-sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <h3 style={{ margin: "4px 0 14px" }}>⚙️ Outturn Settings</h3>
            <label className="muted" style={{ fontSize: 12 }}>Paddy Outturn (%)</label>
            <input type="number" value={outturn.paddyOutturn}
              onChange={e => setOutturn({ ...outturn, paddyOutturn: Number(e.target.value) })} />
            <label className="muted" style={{ fontSize: 12 }}>Kurunai Outturn</label>
            <input type="number" value={outturn.kurunaiOutturn}
              onChange={e => setOutturn({ ...outturn, kurunaiOutturn: Number(e.target.value) })} />
            <button style={{ width: "100%", marginTop: 8 }} onClick={() => setShowSettings(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}