import { useEffect, useState } from "react";
import { loadStocks, stockTotals, money } from "./stockUtils";

const FIXED = [
  "Tea",
  "Aravai Kuuli",
  "Uural Kuuli",
  "Aviyal Kuuli",
  "Kalathu Kuuli",
  "Aduppu Kuuli",
  "Driver",
  "Viragu",
  "Bags",
  "Thavudu Aalu Kuuli",
  "Materials",
];

const today = () => new Date().toLocaleDateString("en-CA");

export default function Expense() {
  const [items, setItems] = useState([]);
  const [manual, setManual] = useState({ description: "", amount: "" });
  const [fixed, setFixed] = useState({ item: "", amount: "" });
  const [stock, setStock] = useState({
    purchaseValue: 0,
    stockValue: 0,
    revenue: 0,
    profit: 0,
  });

  const refreshStock = () => setStock(stockTotals(loadStocks()));

  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem("expenses")) || []);
    refreshStock();
  }, []);

  const save = (data) => {
    setItems(data);
    localStorage.setItem("expenses", JSON.stringify(data));
    refreshStock();
  };

  const add = (desc, amt) => {
    if (!desc || !amt) return alert("Fill all fields");
    save([
      ...items,
      { id: Date.now(), description: desc, amount: Number(amt), date: today() },
    ]);
  };

  const del = (id) => {
    if (!window.confirm("Delete this expense?")) return;
    save(items.filter((i) => i.id !== id));
  };

  const total = items.reduce((s, i) => s + i.amount, 0);

  return (
    <div>
      <div className="hero" style={{ background: "linear-gradient(135deg,#ef4444,#b91c1c)" }}>
        <p>Total Expense (manual entries)</p>
        <div className="big">₹{total.toFixed(2)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>Stock purchased: {money(stock.purchaseValue)}</span>
          <span>Stock on hand: {money(stock.stockValue)}</span>
        </div>
      </div>

      {/* ---------------- STOCK SUMMARY (this is what was missing) ---------------- */}
      <div className="card">
        <h3 className="section-title">📦 Stock Summary</h3>
        <div className="grid-2">
          <div className="stat-tile">
            <div className="label">Stock Purchased (capital)</div>
            <div className="value">{money(stock.purchaseValue)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Stock Value (on hand)</div>
            <div className="value">{money(stock.stockValue)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Stock Sales</div>
            <div className="value" style={{ color: "var(--success)" }}>
              {money(stock.revenue)}
            </div>
          </div>
          <div className="stat-tile">
            <div className="label">Stock Profit</div>
            <div
              className="value"
              style={{ color: stock.profit >= 0 ? "var(--success)" : "var(--danger)" }}
            >
              {money(stock.profit)}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">📝 Manual Entry</h3>
        <input
          placeholder="Description"
          value={manual.description}
          onChange={(e) => setManual({ ...manual, description: e.target.value })}
        />
        <input
          type="number"
          placeholder="Amount"
          value={manual.amount}
          onChange={(e) => setManual({ ...manual, amount: e.target.value })}
        />
        <button
          style={{ width: "100%" }}
          onClick={() => {
            add(manual.description, manual.amount);
            setManual({ description: "", amount: "" });
          }}
        >
          Submit Expense
        </button>
      </div>

      <div className="card">
        <h3 className="section-title">🔧 Daily Fixed Expenses</h3>
        <select
          value={fixed.item}
          onChange={(e) => setFixed({ ...fixed, item: e.target.value })}
        >
          <option value="">Select Expense</option>
          {FIXED.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Amount"
          value={fixed.amount}
          onChange={(e) => setFixed({ ...fixed, amount: e.target.value })}
        />
        <button
          className="btn-warning"
          style={{ width: "100%" }}
          onClick={() => {
            add(fixed.item, fixed.amount);
            setFixed({ item: "", amount: "" });
          }}
        >
          Submit Fixed Expense
        </button>
      </div>

      <h3 className="section-title">📋 Expenses ({items.length})</h3>
      {items.length === 0 && <div className="card empty">No expenses yet</div>}
      {items.map((i) => (
        <div key={i.id} className="card">
          <div className="row-between">
            <div>
              <strong>{i.description}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {i.date}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ color: "var(--danger)", fontWeight: 700 }}>₹{i.amount}</div>
              <button
                className="btn-ghost"
                style={{ padding: "2px 8px", marginTop: 4 }}
                onClick={() => del(i.id)}
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}