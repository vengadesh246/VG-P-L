// src/pages/Charts.js
import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import DateRangeFilter from "./DateRangeFilter";
import {
  loadList,
  loadStocks,
  rangeFor,
  inRange,
  salesInRange,
  money,
  num,
  r2,
  dateOnly,
} from "./stockUtils";

export default function Charts() {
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

  const sales = useMemo(() => {
    return salesInRange(stocks, { from: rangeFrom, to: rangeTo });
  }, [stocks, rangeFrom, rangeTo]);

  const fIncomes = useMemo(() => {
    return incomes.filter((x) => inRange(x.date, { from: rangeFrom, to: rangeTo }));
  }, [incomes, rangeFrom, rangeTo]);

  const fExpenses = useMemo(() => {
    return expenses.filter((x) => inRange(x.date, { from: rangeFrom, to: rangeTo }));
  }, [expenses, rangeFrom, rangeTo]);

  // short ranges → group by day, long ranges → group by month
  const dayCount =
    Math.round((Date.parse(rangeTo) - Date.parse(rangeFrom)) / 86400000) + 1;
  const groupBy = dayCount <= 62 ? "day" : "month";

  const chartData = useMemo(() => {
    const map = new Map();

    const bump = (key, field, value) => {
      if (!map.has(key)) {
        map.set(key, { key, revenue: 0, cost: 0, profit: 0 });
      }
      map.get(key)[field] = r2(map.get(key)[field] + value);
    };

    sales.forEach((s) => {
      const key = groupBy === "day" ? s.date : String(s.date).slice(0, 7);
      bump(key, "revenue", s.amount);
      bump(key, "cost", s.cost);
      bump(key, "profit", s.profit);
    });

    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [sales, groupBy]);

  const totals = {
    revenue: r2(sales.reduce((t, s) => t + s.amount, 0)),
    cost: r2(sales.reduce((t, s) => t + s.cost, 0)),
    profit: r2(sales.reduce((t, s) => t + s.profit, 0)),
    income: r2(fIncomes.reduce((t, i) => t + num(i.amount), 0)),
    expense: r2(fExpenses.reduce((t, e) => t + num(e.amount), 0)),
  };

  const exportCSV = () => {
    if (!sales.length && !fIncomes.length && !fExpenses.length) {
      return alert("No data in the selected period");
    }

    const rows = [
      ["Type", "Date", "Name", "Qty", "Rate", "Amount", "Cost", "Profit"],
    ];

    sales.forEach((s) =>
      rows.push(["Stock Sale", s.date, s.name, s.qty, s.price, s.amount, s.cost, s.profit])
    );
    fIncomes.forEach((i) =>
      rows.push(["Income", dateOnly(i.date), i.description, "", "", num(i.amount), "", ""])
    );
    fExpenses.forEach((e) =>
      rows.push(["Expense", dateOnly(e.date), e.description, "", "", num(e.amount), "", ""])
    );

    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${rangeFrom}_to_${rangeTo}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>📊 Charts &amp; Export</h2>

      <DateRangeFilter filter={filter} onChange={setFilter} />

      <div className="grid-2" style={{ marginBottom: 12 }}>
        <div className="stat-tile">
          <div className="label">Stock Sales</div>
          <div className="value">{money(totals.revenue)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">Stock Cost</div>
          <div className="value">{money(totals.cost)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">Stock Profit</div>
          <div
            className="value"
            style={{ color: totals.profit >= 0 ? "var(--success)" : "var(--danger)" }}
          >
            {money(totals.profit)}
          </div>
        </div>
        <div className="stat-tile">
          <div className="label">Other Income / Expense</div>
          <div className="value" style={{ fontSize: 14 }}>
            {money(totals.income)} / {money(totals.expense)}
          </div>
        </div>
      </div>

      <button style={{ width: "100%", marginBottom: 14 }} onClick={exportCSV}>
        📥 Export period to CSV (opens in Excel)
      </button>

      <div className="card">
        <h3 className="section-title">
          {groupBy === "day" ? "📅 Daily" : "🗓️ Monthly"} Profit Chart
        </h3>

        {chartData.length === 0 ? (
          <p className="muted">No stock sales in this period</p>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="key" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toFixed(2)}`} />
              <Legend />
              <Bar dataKey="revenue" name="Sales" fill="#10b981" />
              <Bar dataKey="cost" name="Cost" fill="#ef4444" />
              <Bar dataKey="profit" name="Profit" fill="#4f46e5" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}