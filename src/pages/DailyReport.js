import { useEffect, useMemo, useState } from "react";

const todayISO = () => new Date().toLocaleDateString("en-CA");

const mondayISO = () => {
  const d = new Date();
  const day = d.getDay();          // 0 = Sunday
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toLocaleDateString("en-CA");
};

const monthStartISO = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
};

const money = (n) => `₹${Number(n || 0).toFixed(2)}`;

export default function DailyReport() {
  const [incomes,  setIncomes]  = useState([]);
  const [expenses, setExpenses] = useState([]);

  const [mode, setMode] = useState("today"); // today | week | month | custom
  const [from, setFrom] = useState(todayISO());
  const [to,   setTo]   = useState(todayISO());

  useEffect(() => {
    const read = (key) => {
      try {
        const v = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(v) ? v : [];
      } catch {
        return [];
      }
    };
    setIncomes(read("incomes"));
    setExpenses(read("expenses"));
  }, []);

  const range = useMemo(() => {
    const t = todayISO();
    if (mode === "today") return { from: t, to: t };
    if (mode === "week")  return { from: mondayISO(), to: t };
    if (mode === "month") return { from: monthStartISO(), to: t };

    const a = from || t;
    const b = to   || a;
    return a <= b ? { from: a, to: b } : { from: b, to: a };
  }, [mode, from, to]);

  const pick = (list) =>
    list
      .filter((x) => {
        const d = String(x.date || "").slice(0, 10);
        return d && d >= range.from && d <= range.to;
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const fIncomes  = pick(incomes);
  const fExpenses = pick(expenses);

  const totalIncome  = fIncomes.reduce((s, i) => s + Number(i.amount || 0), 0);
  const totalExpense = fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const net = totalIncome - totalExpense;

  /* ---------- Day-wise grouping ---------- */
  const dayMap = new Map();
  const bump = (dateStr, field, amount) => {
    const d = String(dateStr || "").slice(0, 10);
    if (!d) return;
    if (!dayMap.has(d)) dayMap.set(d, { date: d, income: 0, expense: 0 });
    dayMap.get(d)[field] += Number(amount || 0);
  };
  fIncomes.forEach((i)  => bump(i.date, "income",  i.amount));
  fExpenses.forEach((e) => bump(e.date, "expense", e.amount));

  const days = [...dayMap.values()]
    .map((d) => ({ ...d, net: d.income - d.expense }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const modeLabel = {
    today:  "Today",
    week:   "This Week (Mon → today)",
    month:  "This Month",
    custom: "Custom Range",
  }[mode];

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>📅 Day Book</h2>

      {/* ---------- FILTERS ---------- */}
      <div className="card">
        <h3 className="section-title">🔎 Period</h3>
        <div className="grid-2" style={{ marginBottom: 10 }}>
          <button className={mode === "today" ? "" : "btn-ghost"} onClick={() => setMode("today")}>Today</button>
          <button className={mode === "week"  ? "" : "btn-ghost"} onClick={() => setMode("week")}>This Week</button>
          <button className={mode === "month" ? "" : "btn-ghost"} onClick={() => setMode("month")}>This Month</button>
          <button className={mode === "custom"? "" : "btn-ghost"} onClick={() => setMode("custom")}>Custom</button>
        </div>

        {mode === "custom" && (
          <>
            <label className="muted" style={{ fontSize: 12 }}>From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <label className="muted" style={{ fontSize: 12 }}>To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}

        <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
          {modeLabel} · <strong>{range.from}</strong> → <strong>{range.to}</strong>
        </div>
      </div>

      {/* ---------- HERO ---------- */}
      <div
        className="hero"
        style={{ background: `linear-gradient(135deg, ${net >= 0 ? "#10b981" : "#ef4444"}, #4f46e5)` }}
      >
        <p>Net for selected period</p>
        <div className="big">{money(net)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>Income: {money(totalIncome)}</span>
          <span>Expense: {money(totalExpense)}</span>
        </div>
      </div>

      {/* ---------- DAY-WISE ---------- */}
      <div className="card">
        <h3 className="section-title">📆 Day-wise Summary ({days.length})</h3>
        {days.length === 0 ? (
          <div className="empty">No entries in this period</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th style={{ textAlign: "right" }}>Income</th>
                  <th style={{ textAlign: "right" }}>Expense</th>
                  <th style={{ textAlign: "right" }}>Net</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td style={{ textAlign: "right", color: "var(--success)" }}>{money(d.income)}</td>
                    <td style={{ textAlign: "right", color: "var(--danger)" }}>{money(d.expense)}</td>
                    <td
                      style={{
                        textAlign: "right",
                        fontWeight: 700,
                        color: d.net >= 0 ? "var(--success)" : "var(--danger)",
                      }}
                    >
                      {money(d.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------- INCOME LIST ---------- */}
      <h3 className="section-title">📈 Income ({fIncomes.length})</h3>
      {fIncomes.length === 0 && <div className="card empty">No income in this period</div>}
      {fIncomes.map((i) => (
        <div key={i.id} className="card">
          <div className="row-between">
            <div>
              <strong>{i.description}</strong>
              <div className="muted" style={{ fontSize: 12 }}>{String(i.date).slice(0, 10)}</div>
            </div>
            <div style={{ color: "var(--success)", fontWeight: 700 }}>{money(i.amount)}</div>
          </div>
        </div>
      ))}

      {/* ---------- EXPENSE LIST ---------- */}
      <h3 className="section-title">📉 Expense ({fExpenses.length})</h3>
      {fExpenses.length === 0 && <div className="card empty">No expense in this period</div>}
      {fExpenses.map((e) => (
        <div key={e.id} className="card">
          <div className="row-between">
            <div>
              <strong>{e.description}</strong>
              <div className="muted" style={{ fontSize: 12 }}>{String(e.date).slice(0, 10)}</div>
            </div>
            <div style={{ color: "var(--danger)", fontWeight: 700 }}>{money(e.amount)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}