import { useState, useEffect } from "react";

const ITEMS = {
  customer: ["Rice","Thavudu","Paddy","Empty Paddy","Kurunai","Others","Thavudu Aalu Kuuli","Materials"],
  supplier: ["Rice","Thavudu","Paddy","Empty Paddy","Kurunai","Others"],
};

const CONFIG = {
  customer: {
    title: "Customers Ledger",
    icon: "👥",
    accent: "#4f46e5",
    storageKey: "customers",
    partyLabel: "Customer",
    totalLabel: "Amount Taken",
    payLabel: "Received",
    balanceLabel: "To Receive",
    payBtn: "Receive",
    addPurchaseTitle: "Add Purchase (Customer takes)",
  },
  supplier: {
    title: "Suppliers Ledger",
    icon: "🏭",
    accent: "#10b981",
    storageKey: "suppliers",
    partyLabel: "Supplier",
    totalLabel: "Amount Given",
    payLabel: "Paid",
    balanceLabel: "To Pay",
    payBtn: "Pay",
    addPurchaseTitle: "Add Purchase (We take)",
  },
};

export default function Ledger({ type = "customer", onChangeType }) {
  const cfg = CONFIG[type];

  const [list, setList]         = useState([]);
  const [openId, setOpenId]     = useState(null);
  const [search, setSearch]     = useState("");
  const [showPaid, setShowPaid] = useState(false);
  const [name, setName]         = useState("");
  const [phone, setPhone]       = useState("");
  const [editId, setEditId]     = useState(null);
  const [item, setItem]         = useState("");
  const [qty, setQty]           = useState("");
  const [rate, setRate]         = useState("");
  const [pay, setPay]           = useState({});

  const storageKey = cfg.storageKey;

  useEffect(() => {
    const raw = JSON.parse(localStorage.getItem(storageKey)) || [];
    setList(raw);
  }, [storageKey]);

  const save = (data) => {
    setList(data);
    localStorage.setItem(storageKey, JSON.stringify(data));
  };

  const resetForm = () => {
    setName(""); setPhone(""); setEditId(null);
    setItem(""); setQty(""); setRate("");
  };

  const addParty = () => {
    if (!name || !phone) return alert("Fill name and phone");
    const newParty = {
      id: Date.now(),
      name, phone,
      total: 1, paid: 0,
      purchases: [], payments: [],
      createdAt: new Date().toISOString(),
    };
    save([...list, newParty]);
    resetForm();
  };

  const updateParty = () => {
    if (!name || !phone) return alert("Fill name and phone");
    save(list.map(p => p.id === editId ? { ...p, name, phone } : p));
    resetForm();
  };

  const deleteParty = (id) => {
    if (!window.confirm(`Delete this ${cfg.partyLabel}?`)) return;
    save(list.filter(p => p.id !== id));
  };

  const addPurchase = (id) => {
    if (!item || !qty || !rate) return alert("Fill all fields");
    const amount = Number(qty) * Number(rate);
    const today = new Date().toLocaleDateString("en-CA");
    save(
      list.map(p =>
        p.id === id
          ? {
              ...p,
              total: p.total + amount,
              purchases: [...p.purchases, {
                id: Date.now(), item,
                qty: Number(qty), rate: Number(rate),
                amount, date: today,
                timestamp: new Date().toISOString(),
              }],
            }
          : p
      )
    );
    setItem(""); setQty(""); setRate("");
  };

  const addPayment = (id) => {
    const amt = Number(pay[id]);
    if (!amt || amt <= 0) return alert("Enter valid amount");
    const today = new Date().toLocaleDateString("en-CA");
    save(
      list.map(p =>
        p.id === id
          ? {
              ...p,
              paid: p.paid + amt,
              payments: [...p.payments, {
                id: Date.now(), amount: amt,
                date: today, timestamp: new Date().toISOString(),
              }],
            }
          : p
      )
    );
    setPay({ ...pay, [id]: "" });
  };

  const deletePurchase = (pid, id, amt) => {
    if (!window.confirm("Delete this purchase?")) return;
    save(
      list.map(p =>
        p.id === id
          ? { ...p, total: p.total - amt, purchases: p.purchases.filter(x => x.id !== pid) }
          : p
      )
    );
  };

  const deletePayment = (pid, id, amt) => {
    if (!window.confirm("Delete this payment?")) return;
    save(
      list.map(p =>
        p.id === id
          ? { ...p, paid: p.paid - amt, payments: p.payments.filter(x => x.id !== pid) }
          : p
      )
    );
  };

  const active   = list.filter(p => (p.total - p.paid) > 0);
  const paid     = list.filter(p => p.total > 0 && (p.total - p.paid) === 0);
  const filtered = active.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const totals = list.reduce(
    (acc, p) => {
      acc.total += p.total;
      acc.paid  += p.paid;
      return acc;
    },
    { total: 0, paid: 0 }
  );
  const toBalance = totals.total - totals.paid;

  return (
    <div>
      <div className="grid-2" style={{ marginBottom: 12 }}>
        <button
          className={type === "customer" ? "" : "btn-ghost"}
          onClick={() => onChangeType && onChangeType("customer")}
        >
          👥 Customers
        </button>
        <button
          className={type === "supplier" ? "btn-success" : "btn-ghost"}
          onClick={() => onChangeType && onChangeType("supplier")}
        >
          🏭 Suppliers
        </button>
      </div>

      <div className="hero" style={{ background: `linear-gradient(135deg, ${cfg.accent}, #8b5cf6)` }}>
        <h2>{cfg.icon} {cfg.title}</h2>
        <p>{cfg.balanceLabel}</p>
        <div className="big">₹{toBalance.toFixed(2)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: .9 }}>
          <span>{cfg.totalLabel}: ₹{totals.total.toFixed(2)}</span>
          <span>{cfg.payLabel}: ₹{totals.paid.toFixed(2)}</span>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">{editId ? "✏️ Edit" : `➕ Add ${cfg.partyLabel}`}</h3>
        <input placeholder={`${cfg.partyLabel} Name *`} value={name} onChange={e => setName(e.target.value)} />
        <input placeholder="Phone Number *"             value={phone} onChange={e => setPhone(e.target.value)} />
        <div className="row">
          {editId ? (
            <>
              <button onClick={updateParty} className="btn-warning" style={{ flex: 1 }}>Update</button>
              <button onClick={resetForm}   className="btn-ghost"    style={{ flex: 1 }}>Cancel</button>
            </>
          ) : (
            <button onClick={addParty} style={{ flex: 1 }}>➕ Add {cfg.partyLabel} (default ₹1)</button>
          )}
        </div>
      </div>

      <input placeholder="🔍 Search..." value={search} onChange={e => setSearch(e.target.value)} />

      <h3 className="section-title">📋 Active ({filtered.length})</h3>
      {filtered.length === 0 && (
        <div className="card muted" style={{ textAlign: "center" }}>
          No active {cfg.partyLabel.toLowerCase()}s
        </div>
      )}

      {filtered.map(p => {
        const balance = p.total - p.paid;
        const open = openId === p.id;
        return (
          <div key={p.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div
              onClick={() => setOpenId(open ? null : p.id)}
              style={{
                padding: 14, cursor: "pointer",
                background: open ? "rgba(79,70,229,0.05)" : "transparent",
              }}
            >
              <div className="row-between">
                <div>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>📞 {p.phone}</div>
                </div>
                <span className="pill pill-orange">₹{balance}</span>
              </div>
            </div>

            {open && (
              <div style={{ padding: 14, borderTop: "1px solid var(--border)" }}>
                <div className="grid-2" style={{ marginBottom: 12 }}>
                  <div className="stat-tile">
                    <div className="label">{cfg.totalLabel}</div>
                    <div className="value">₹{p.total}</div>
                  </div>
                  <div className="stat-tile">
                    <div className="label">{cfg.payLabel}</div>
                    <div className="value">₹{p.paid}</div>
                  </div>
                </div>

                <div className="row" style={{ marginBottom: 12 }}>
                  <button
                    className="btn-warning"
                    style={{ flex: 1 }}
                    onClick={() => { setEditId(p.id); setName(p.name); setPhone(p.phone); }}
                  >
                    ✏️ Edit
                  </button>
                  <button className="btn-danger" style={{ flex: 1 }} onClick={() => deleteParty(p.id)}>
                    🗑 Delete
                  </button>
                </div>

                <h4 className="section-title">{cfg.addPurchaseTitle}</h4>
                <select value={item} onChange={e => setItem(e.target.value)}>
                  <option value="">Select Item</option>
                  {ITEMS[type].map(i => <option key={i}>{i}</option>)}
                </select>
                <div className="grid-2">
                  <input type="number" placeholder="Qty"  value={qty}  onChange={e => setQty(e.target.value)} />
                  <input type="number" placeholder="Rate" value={rate} onChange={e => setRate(e.target.value)} />
                </div>
                <button className="btn-success" onClick={() => addPurchase(p.id)} style={{ width: "100%" }}>
                  Add Purchase
                </button>

                <h4 className="section-title" style={{ marginTop: 14 }}>💰 {cfg.payBtn}</h4>
                <div className="row">
                  <input
                    type="number"
                    placeholder="Amount"
                    value={pay[p.id] || ""}
                    onChange={e => setPay({ ...pay, [p.id]: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button onClick={() => addPayment(p.id)}>{cfg.payBtn}</button>
                </div>

                <h4 className="section-title" style={{ marginTop: 14 }}>📜 History</h4>
                <div style={{ maxHeight: 200, overflowY: "auto" }}>
                  {p.purchases.map(x => (
                    <div key={x.id} className="row-between" style={{ padding: "6px 0", fontSize: 12 }}>
                      <span>📤 {x.date} | {x.item} | ₹{x.amount}</span>
                      <button className="btn-ghost" style={{ padding: "2px 8px" }} onClick={() => deletePurchase(x.id, p.id, x.amount)}>✕</button>
                    </div>
                  ))}
                  {p.payments.map(x => (
                    <div key={x.id} className="row-between" style={{ padding: "6px 0", fontSize: 12 }}>
                      <span>📥 {x.date} | ₹{x.amount}</span>
                      <button className="btn-ghost" style={{ padding: "2px 8px" }} onClick={() => deletePayment(x.id, p.id, x.amount)}>✕</button>
                    </div>
                  ))}
                  {p.purchases.length === 0 && p.payments.length === 0 && (
                    <div className="muted" style={{ textAlign: "center", padding: 8 }}>No transactions yet</div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {paid.length > 0 && (
        <>
          <button className="btn-success" style={{ width: "100%" }} onClick={() => setShowPaid(!showPaid)}>
            ✅ Paid {cfg.partyLabel}s ({paid.length}) {showPaid ? "▲" : "▼"}
          </button>
          {showPaid && (
            <div style={{ marginTop: 10 }}>
              {paid.map(p => (
                <div key={p.id} className="card" style={{ background: "rgba(16,185,129,0.08)" }}>
                  <div className="row-between">
                    <div>
                      <strong>{p.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>📞 {p.phone}</div>
                    </div>
                    <span className="pill pill-green">PAID</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}