import { useEffect, useState } from "react";

export default function Reports() {
  const [s, setS] = useState({});

  useEffect(() => {
    const stocks    = JSON.parse(localStorage.getItem("stocks"))    || [];
    const customers = JSON.parse(localStorage.getItem("customers")) || [];
    const suppliers = JSON.parse(localStorage.getItem("suppliers")) || [];
    const paddy     = JSON.parse(localStorage.getItem("paddyData")) || [];

    setS({
      stockCount: stocks.length,
      stockValue: stocks.reduce((t, x) => t + x.buyPrice * (x.quantity - x.soldQuantity), 0),
      stockProfit: stocks.reduce((t, x) => t + (x.profit || 0), 0),
      custDue: customers.reduce((t, c) => t + Math.max(0, c.total - c.paid), 0),
      supDue:  suppliers.reduce((t, c) => t + Math.max(0, c.total - c.paid), 0),
      paddyPending: paddy.filter(p => p.status !== "delivered").length,
      paddyDone:    paddy.filter(p => p.status === "delivered").length,
    });
  }, []);

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>📊 Reports Summary</h2>

      <div className="card">
        <h3 className="section-title">📦 Stock</h3>
        <div className="grid-2">
          <div className="stat-tile"><div className="label">Items</div><div className="value">{s.stockCount}</div></div>
          <div className="stat-tile"><div className="label">Value</div><div className="value">₹{(s.stockValue || 0).toFixed(0)}</div></div>
          <div className="stat-tile" style={{ gridColumn: "1/-1" }}>
            <div className="label">Profit</div>
            <div className="value" style={{ color: "var(--success)" }}>₹{(s.stockProfit || 0).toFixed(0)}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">👥 Ledger</h3>
        <div className="grid-2">
          <div className="stat-tile">
            <div className="label">Customers owe</div>
            <div className="value" style={{ color: "var(--warning)" }}>₹{(s.custDue || 0).toFixed(0)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">You owe suppliers</div>
            <div className="value" style={{ color: "var(--danger)" }}>₹{(s.supDue || 0).toFixed(0)}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">🌾 Paddy</h3>
        <div className="grid-2">
          <div className="stat-tile"><div className="label">Pending</div><div className="value">{s.paddyPending || 0}</div></div>
          <div className="stat-tile"><div className="label">Delivered</div><div className="value" style={{ color: "var(--success)" }}>{s.paddyDone || 0}</div></div>
        </div>
      </div>
    </div>
  );
}