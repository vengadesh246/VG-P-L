import { useEffect, useState } from "react";
import { loadStocks, stockTotals, money } from "./stockUtils";

const FIXED = ["Aravai Kuli", "Rice", "Thavudu"];
const today = () => new Date().toLocaleDateString("en-CA");

export default function Income() {
  const [items, setItems] = useState([]);
  const [manual, setManual] = useState({ description: "", amount: "" });
  const [fixed, setFixed] = useState({ item: "", count: 1, price: 0 });
  const [stock, setStock] = useState({
    revenue: 0,
    profit: 0,
    stockValue: 0,
    purchaseValue: 0,
  });

  const refreshStock = () => setStock(stockTotals(loadStocks()));

  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem("incomes")) || []);
    refreshStock();
  }, []);

  const save = (data) => {
    setItems(data);
    localStorage.setItem("incomes", JSON.stringify(data));
    refreshStock();
  };

  const addManual = () => {
    if (!manual.description || !manual.amount) return alert("Fill all fields");
    save([
      ...items,
      {
        id: Date.now(),
        description: manual.description,
        amount: Number(manual.amount),
        date: today(),
      },
    ]);
    setManual({ description: "", amount: "" });
  };

  const addFixed = () => {
    if (!fixed.item || !fixed.price) return alert("Fill all fields");
    save([
      ...items,
      {
        id: Date.now(),
        description: `${fixed.item} (${fixed.count} × ₹${fixed.price})`,
        amount: Number(fixed.count) * Number(fixed.price),
        date: today(),
      },
    ]);
    setFixed({ item: "", count: 1, price: 0 });
  };

  const del = (id) => {
    if (!window.confirm("Delete this income?")) return;
    save(items.filter((i) => i.id !== id));
  };

  const total = items.reduce((s, i) => s + i.amount, 0);

  return (
    <div>
      <div className="hero" style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}>
        <p>Total Income (manual entries)</p>
        <div className="big">₹{total.toFixed(2)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>Stock sales: {money(stock.revenue)}</span>
          <span>Stock profit: {money(stock.profit)}</span>
        </div>
      </div>

      {/* ---------------- STOCK SUMMARY (this is what was missing) ---------------- */}
      <div className="card">
        <h3 className="section-title">📦 Stock Summary</h3>
        <div className="grid-2">
          <div className="stat-tile">
            <div className="label">Stock Sales Revenue</div>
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
          <div className="stat-tile">
            <div className="label">Stock Value (on hand)</div>
            <div className="value">{money(stock.stockValue)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Total Purchased</div>
            <div className="value">{money(stock.purchaseValue)}</div>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>
          Stock figures come from the <strong>Stock</strong> page. Add sales there
          (Sell button) so they appear in Profit &amp; Loss reports.
        </p>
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
        <button style={{ width: "100%" }} onClick={addManual}>
          Save Income
        </button>
      </div>

      <div className="card">
        <h3 className="section-title">🌾 Daily Income</h3>
        <select
          value={fixed.item}
          onChange={(e) => setFixed({ ...fixed, item: e.target.value })}
        >
          <option value="">Select Item</option>
          {FIXED.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <div className="grid-2">
          <input
            type="number"
            placeholder="Count"
            value={fixed.count}
            onChange={(e) => setFixed({ ...fixed, count: Number(e.target.value) })}
          />
          <input
            type="number"
            placeholder="Price"
            value={fixed.price}
            onChange={(e) => setFixed({ ...fixed, price: Number(e.target.value) })}
          />
        </div>
        <p className="muted" style={{ margin: "4px 0 10px" }}>
          <strong>Total:</strong> ₹{(fixed.count * fixed.price).toFixed(2)}
        </p>
        <button className="btn-success" style={{ width: "100%" }} onClick={addFixed}>
          Submit Daily Income
        </button>
      </div>

      <h3 className="section-title">📋 Income List ({items.length})</h3>
      {items.length === 0 && <div className="card empty">No income yet</div>}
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
              <div style={{ color: "var(--success)", fontWeight: 700 }}>₹{i.amount}</div>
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