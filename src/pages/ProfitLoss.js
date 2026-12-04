import { useEffect, useState } from "react";

export default function ProfitLoss() {
  const [data, setData] = useState({ income: 0, expense: 0, stockProfit: 0 });

  useEffect(() => {
    const incomes  = JSON.parse(localStorage.getItem("incomes"))  || [];
    const expenses = JSON.parse(localStorage.getItem("expenses")) || [];
    const stocks   = JSON.parse(localStorage.getItem("stocks"))   || [];
    setData({
      income: incomes.reduce((s, i) => s + (i.amount || 0), 0),
      expense: expenses.reduce((s, i) => s + (i.amount || 0), 0),
      stockProfit: stocks.reduce((s, i) => s + (i.profit || 0), 0),
    });
  }, []);

  const net = data.income - data.expense + data.stockProfit;

  return (
    <div>
      <div className="hero" style={{ background: `linear-gradient(135deg,${net >= 0 ? "#10b981" : "#ef4444"},#4f46e5)` }}>
        <p>Net Profit / Loss</p>
        <div className="big">₹{net.toFixed(2)}</div>
        <p style={{ marginTop: 6 }}>{net >= 0 ? "✅ Profit" : "⚠️ Loss"}</p>
      </div>

      <div className="grid-2">
        <div className="stat-tile">
          <div className="label">💰 Income</div>
          <div className="value" style={{ color: "var(--success)" }}>₹{data.income.toFixed(2)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">📉 Expense</div>
          <div className="value" style={{ color: "var(--danger)" }}>₹{data.expense.toFixed(2)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">📦 Stock Profit</div>
          <div className="value">₹{data.stockProfit.toFixed(2)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">🧮 Net</div>
          <div className="value" style={{ color: net >= 0 ? "var(--success)" : "var(--danger)" }}>
            ₹{net.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}