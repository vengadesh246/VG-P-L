// src/pages/DateRangeFilter.js
import { rangeFor } from "./stockUtils";

const MODES = [
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom" },
];

export default function DateRangeFilter({ filter, onChange, title = "Period" }) {
  const { mode = "month", from = "", to = "" } = filter || {};
  const range = rangeFor(mode, from, to);

  const setMode = (m) => {
    if (m === "custom") {
      onChange({
        ...filter,
        mode: "custom",
        from: from || range.from,
        to: to || range.to,
      });
    } else {
      onChange({ ...filter, mode: m });
    }
  };

  return (
    <div className="card">
      <h3 className="section-title">🔎 {title}</h3>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        {MODES.map((m) => (
          <button
            key={m.id}
            className={mode === m.id ? "" : "btn-ghost"}
            style={{ flex: "1 1 30%", marginBottom: 0 }}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "custom" && (
        <>
          <label className="muted" style={{ fontSize: 12 }}>From</label>
          <input
            type="date"
            value={from || range.from}
            onChange={(e) => onChange({ ...filter, from: e.target.value })}
          />
          <label className="muted" style={{ fontSize: 12 }}>To</label>
          <input
            type="date"
            value={to || range.to}
            onChange={(e) => onChange({ ...filter, to: e.target.value })}
          />
        </>
      )}

      <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
        <strong>{range.from}</strong> → <strong>{range.to}</strong>
      </div>
    </div>
  );
}