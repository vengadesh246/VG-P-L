// src/pages/AdvancedReports.js
import { useEffect, useMemo, useState } from "react";
import DateRangeFilter from "./DateRangeFilter";
import {
  loadList,
  loadStocks,
  rangeFor,
  inRange,
  salesInRange,
  stockTotals,
  money,
  num,
  r2,
} from "./stockUtils";

export default function AdvancedReports() {
  const [stocks, setStocks] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [filter, setFilter] = useState({ mode: "month", from: "", to: "" });

  useEffect(() => {
    setStocks(loadStocks());
    setIncomes(loadList("incomes"));
    setExpenses(loadList("expenses"));
  }, []);

  const range = rangeFor(filter.mode, filter.from, filter.to);
  const rangeFrom = range.from;
  const rangeTo = range.to;

  const report = useMemo(() => {
    const period = { from: rangeFrom, to: rangeTo };
    const sales = salesInRange(stocks, period);
    const revenue = r2(sales.reduce((t, s) => t + s.amount, 0));
    const cogs = r2(sales.reduce((t, s) => t + s.cost, 0));
    const grossProfit = r2(revenue - cogs);

    const fIncomes = incomes.filter((x) => inRange(x.date, period));
    const fExpenses = expenses.filter((x) => inRange(x.date, period));

    const otherIncome = r2(fIncomes.reduce((t, x) => t + num(x.amount), 0));
    const otherExpense = r2(fExpenses.reduce((t, x) => t + num(x.amount), 0));

    const netProfit = r2(grossProfit + otherIncome - otherExpense);

    const map = new Map();
    sales.forEach((s) => {
      if (!map.has(s.name)) {
        map.set(s.name, { name: s.name, qty: 0, revenue: 0, cost: 0, profit: 0 });
      }
      const row = map.get(s.name);
      row.qty = r2(row.qty + s.qty);
      row.revenue = r2(row.revenue + s.amount);
      row.cost = r2(row.cost + s.cost);
      row.profit = r2(row.profit + s.profit);
    });
    const performers = [...map.values()].sort((a, b) => b.profit - a.profit);

    return {
      sales,
      revenue,
      cogs,
      grossProfit,
      otherIncome,
      otherExpense,
      netProfit,
      performers,
      best: performers[0] || null,
      worst: performers.length ? performers[performers.length - 1] : null,
    };
  }, [stocks, incomes, expenses, rangeFrom, rangeTo]);

  const onHand = stockTotals(stocks);
  const positive = report.netProfit >= 0;

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>🔍 Profit &amp; Loss Report</h2>

      <DateRangeFilter filter={filter} onChange={setFilter} />

      <div
        className="hero"
        style={{
          background: `linear-gradient(135deg, ${
            positive ? "#10b981" : "#ef4444"
          }, #4f46e5)`,
        }}
      >
        <p>Net Profit / Loss for period</p>
        <div className="big">{money(report.netProfit)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>Revenue: {money(report.revenue)}</span>
          <span>Expenses: {money(report.otherExpense)}</span>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">📄 Profit &amp; Loss Statement</h3>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <td>Stock Sales Revenue</td>
                <td style={{ textAlign: "right", color: "var(--success)", fontWeight: 700 }}>
                  {money(report.revenue)}
                </td>
              </tr>
              <tr>
                <td>Less: Cost of Goods Sold</td>
                <td style={{ textAlign: "right", color: "var(--danger)" }}>
                  ({money(report.cogs)})
                </td>
              </tr>
              <tr style={{ background: "rgba(79,70,229,0.06)" }}>
                <td style={{ fontWeight: 800 }}>Gross Profit</td>
                <td style={{ textAlign: "right", fontWeight: 800 }}>
                  {money(report.grossProfit)}
                </td>
              </tr>
              <tr>
                <td>Add: Other Income (ledger)</td>
                <td style={{ textAlign: "right", color: "var(--success)" }}>
                  {money(report.otherIncome)}
                </td>
              </tr>
              <tr>
                <td>Less: Expenses (ledger)</td>
                <td style={{ textAlign: "right", color: "var(--danger)" }}>
                  ({money(report.otherExpense)})
                </td>
              </tr>
              <tr style={{ background: "rgba(16,185,129,0.12)" }}>
                <td style={{ fontWeight: 800 }}>Net Profit / Loss</td>
                <td
                  style={{
                    textAlign: "right",
                    fontWeight: 800,
                    color: positive ? "var(--success)" : "var(--danger)",
                  }}
                >
                  {money(report.netProfit)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>
          Tip: record stock sales with the <strong>Sell</strong> button on the Stock
          page — don’t also type them as Income, or they’ll be counted twice.
        </p>
      </div>

      <div className="grid-2">
        <div className="stat-tile">
          <div className="label">Revenue</div>
          <div className="value">{money(report.revenue)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">Cost of Goods Sold</div>
          <div className="value">{money(report.cogs)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">Stock Profit</div>
          <div
            className="value"
            style={{ color: report.grossProfit >= 0 ? "var(--success)" : "var(--danger)" }}
          >
            {money(report.grossProfit)}
          </div>
        </div>
        <div className="stat-tile">
          <div className="label">Units Sold</div>
          <div className="value">
            {report.sales.reduce((t, s) => t + s.qty, 0)}
          </div>
        </div>
      </div>

      {report.best && (
        <div className="card" style={{ borderLeft: "4px solid var(--success)" }}>
          <h4 className="section-title">🏆 Best Performer</h4>
          <div className="row-between">
            <span>
              {report.best.name}{" "}
              <span className="muted" style={{ fontSize: 11 }}>
                ({report.best.qty} sold)
              </span>
            </span>
            <strong style={{ color: "var(--success)" }}>
              {money(report.best.profit)}
            </strong>
          </div>
        </div>
      )}

      {report.worst && report.performers.length > 1 && (
        <div className="card" style={{ borderLeft: "4px solid var(--danger)" }}>
          <h4 className="section-title">⚠️ Least Performer</h4>
          <div className="row-between">
            <span>
              {report.worst.name}{" "}
              <span className="muted" style={{ fontSize: 11 }}>
                ({report.worst.qty} sold)
              </span>
            </span>
            <strong style={{ color: "var(--danger)" }}>
              {money(report.worst.profit)}
            </strong>
          </div>
        </div>
      )}

      <h3 className="section-title">🧾 Sales in Period ({report.sales.length})</h3>
      {report.sales.length === 0 && (
        <div className="card empty">No stock sales in this period</div>
      )}
      {report.sales.map((s) => (
        <div key={s.id} className="card">
          <div className="row-between">
            <div>
              <strong>{s.name}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {s.date} · {s.qty} × ₹{s.price}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 700 }}>{money(s.amount)}</div>
              <div
                style={{
                  fontSize: 12,
                  color: s.profit >= 0 ? "var(--success)" : "var(--danger)",
                }}
              >
                {money(s.profit)}
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="card">
        <h3 className="section-title">📦 Stock On Hand (all time)</h3>
        <div className="grid-2">
          <div className="stat-tile">
            <div className="label">Remaining Units</div>
            <div className="value">{onHand.remaining}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Stock Value</div>
            <div className="value">{money(onHand.stockValue)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Total Purchased</div>
            <div className="value">{money(onHand.purchaseValue)}</div>
          </div>
          <div className="stat-tile">
            <div className="label">Lifetime Profit</div>
            <div
              className="value"
              style={{ color: onHand.profit >= 0 ? "var(--success)" : "var(--danger)" }}
            >
              {money(onHand.profit)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}