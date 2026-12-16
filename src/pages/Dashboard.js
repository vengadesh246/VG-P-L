import { useEffect, useState } from "react";
import {
  loadList,
  loadStocks,
  stockNumbers,
  stockTotals,
  num,
  money,
} from "./stockUtils";

const LOW_STOCK_THRESHOLD = 10;

export default function Dashboard({ onNavigate, onOpenLedger }) {
  const [stocks, setStocks] = useState([]);
  const [stats, setStats] = useState({});

  useEffect(() => {
    const stocks = loadStocks();
    const incomes = loadList("incomes");
    const expenses = loadList("expenses");
    const customers = loadList("customers");
    const suppliers = loadList("suppliers");
    const paddy = loadList("paddyData");

    const totalIncome = incomes.reduce((s, i) => s + num(i.amount), 0);
    const totalExpense = expenses.reduce((s, e) => s + num(e.amount), 0);

    const stock = stockTotals(stocks);

    const customerDue = customers.reduce(
      (s, c) => s + Math.max(0, num(c.total) - num(c.paid)),
      0
    );
    const supplierDue = suppliers.reduce(
      (s, c) => s + Math.max(0, num(c.total) - num(c.paid)),
      0
    );

    const lowStock = stocks.filter((s) => {
      const n = stockNumbers(s);
      return n.remaining > 0 && n.remaining < LOW_STOCK_THRESHOLD;
    }).length;

    setStats({
      totalIncome,
      totalExpense,
      net: totalIncome - totalExpense + stock.profit,
      stockProfit: stock.profit,
      stockValue: stock.stockValue,
      stockRevenue: stock.revenue,
      customerDue,
      supplierDue,
      lowStock,
      pendingPaddy: paddy.filter((p) => p.status !== "delivered").length,
    });

    setStocks(stocks);
  }, []);

  const cashColor = (stats.net || 0) >= 0 ? "#10b981" : "#ef4444";

  return (
    <div>
      {/* HERO */}
      <div
        className="hero"
        style={{ background: `linear-gradient(135deg, ${cashColor}, #4f46e5)` }}
      >
        <p>Net Position (Income – Expense + Stock Profit)</p>
        <div className="big">{money(stats.net)}</div>
        <div
          className="row"
          style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}
        >
          <span>Income: {money(stats.totalIncome)}</span>
          <span>Expense: {money(stats.totalExpense)}</span>
          <span>Stock P: {money(stats.stockProfit)}</span>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="grid-3" style={{ marginBottom: 14 }}>
        <button
          onClick={() => onNavigate("voice")}
          style={{ padding: 14, background: "var(--success)" }}
        >
          🎤<br />
          <span style={{ fontSize: 12 }}>Voice Entry</span>
        </button>
        <button onClick={() => onNavigate("stock")} style={{ padding: 14 }}>
          📦<br />
          <span style={{ fontSize: 12 }}>Stock</span>
        </button>
        <button onClick={() => onNavigate("paddy")} style={{ padding: 14 }}>
          🌾<br />
          <span style={{ fontSize: 12 }}>Paddy</span>
        </button>
        <button onClick={() => onNavigate("income")} style={{ padding: 14 }}>
          📈<br />
          <span style={{ fontSize: 12 }}>Income</span>
        </button>
        <button onClick={() => onNavigate("expense")} style={{ padding: 14 }}>
          📉<br />
          <span style={{ fontSize: 12 }}>Expense</span>
        </button>
        <button onClick={() => onNavigate("reports")} style={{ padding: 14 }}>
          📊<br />
          <span style={{ fontSize: 12 }}>Reports</span>
        </button>
        <button onClick={() => onNavigate("backup")} style={{ padding: 14 }}>
          💾<br />
          <span style={{ fontSize: 12 }}>Backup</span>
        </button>
      </div>

      {/* MONEY IN / OUT */}
      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div
          className="stat-tile"
          onClick={() => onNavigate("voice")}
          style={{ cursor: "pointer" }}
        >
          <div className="label">👥 Customers owe you</div>
          <div className="value" style={{ color: "#f59e0b" }}>
            {money(stats.customerDue)}
          </div>
        </div>
        <div
          className="stat-tile"
          onClick={() => onNavigate("voice")}
          style={{ cursor: "pointer" }}
        >
          <div className="label">🏭 You owe suppliers</div>
          <div className="value" style={{ color: "#ef4444" }}>
            {money(stats.supplierDue)}
          </div>
        </div>
        <div className="stat-tile">
          <div className="label">📦 Stock value (on hand)</div>
          <div className="value">{money(stats.stockValue)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">🌾 Paddy in process</div>
          <div className="value">{stats.pendingPaddy || 0}</div>
        </div>
      </div>

      {/* ALERTS */}
      {stats.lowStock > 0 && (
        <div
          className="card"
          style={{ borderLeft: "4px solid var(--warning)", cursor: "pointer" }}
          onClick={() => onNavigate("stock")}
        >
          ⚠️ <strong>{stats.lowStock}</strong> item(s) low on stock (below{" "}
          {LOW_STOCK_THRESHOLD})
        </div>
      )}

      {/* TOP STOCKS */}
      <div className="card">
        <h3 className="section-title">🏆 Top Performers</h3>
        {stocks.filter((s) => stockNumbers(s).profit > 0).length === 0 ? (
          <p className="muted">No profitable sales yet</p>
        ) : (
          <table>
            <tbody>
              {stocks
                .map((s) => ({ s, n: stockNumbers(s) }))
                .filter(({ n }) => n.profit > 0)
                .sort((a, b) => b.n.profit - a.n.profit)
                .slice(0, 5)
                .map(({ s, n }, i) => (
                  <tr key={s.id}>
                    <td style={{ width: 30 }}>{i + 1}</td>
                    <td>{s.name || s.stockName}</td>
                    <td
                      style={{
                        textAlign: "right",
                        color: "var(--success)",
                        fontWeight: 700,
                      }}
                    >
                      {money(n.profit)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}