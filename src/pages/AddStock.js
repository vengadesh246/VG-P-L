import { useEffect, useState } from "react";
import {
  todayISO,
  loadStocks,
  saveStocks,
  stockNumbers,
  stockTotals,
  money,
  r2,
} from "./stockUtils";

const emptyForm = () => ({
  name: "",
  buyPrice: "",
  quantity: "",
  date: todayISO(),
  transportCost: "",
  labourCost: "",
  otherCost: "",
});

export default function AddStock() {
  const [stocks, setStocks] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [sellForm, setSellForm] = useState({});

  useEffect(() => {
    setStocks(loadStocks());
  }, []);

  const save = (data) => {
    setStocks(data);
    saveStocks(data);
  };

  /* ------------------------- ADD PURCHASE ------------------------- */
  const add = () => {
    const { name, buyPrice, quantity, date } = form;

    if (!name.trim() || !buyPrice || !quantity)
      return alert("Fill stock name, buy price and quantity");

    if (Number(buyPrice) <= 0 || Number(quantity) <= 0)
      return alert("Buy price and quantity must be greater than 0");

    const item = {
      id: Date.now(),
      name: name.trim(),
      buyPrice: Number(buyPrice),
      quantity: Number(quantity),
      date: date || todayISO(),
      soldQuantity: 0,
      sellPrice: 0,
      soldValue: 0,
      profit: 0,
      transportCost: Number(form.transportCost) || 0,
      labourCost: Number(form.labourCost) || 0,
      otherCost: Number(form.otherCost) || 0,
      sales: [],
    };

    save([...stocks, item]);
    setForm(emptyForm());
  };

  /* ------------------------- SELL ------------------------- */
  const sell = (id) => {
    const target = stocks.find((s) => s.id === id);
    if (!target) return;

    const draft = sellForm[id] || {};
    const qty = Number(draft.qty);
    const price = Number(draft.price);
    const saleDate = draft.date || todayISO();

    if (!qty || qty <= 0) return alert("Enter a valid quantity");
    if (!price || price <= 0) return alert("Enter a valid sell price");

    const n = stockNumbers(target);
    if (qty > n.remaining) return alert(`Only ${n.remaining} left in stock`);

    const amount = r2(qty * price);
    const cost = r2(qty * n.unitCost);

    const sale = {
      id: Date.now(),
      date: saleDate,
      qty,
      price,
      amount,
      cost,
      profit: r2(amount - cost),
    };

    save(
      stocks.map((s) => {
        if (s.id !== id) return s;

        const cur = stockNumbers(s);
        const next = {
          ...s,
          sales: [...cur.sales, sale],
          soldQuantity: cur.soldQuantity + qty,
          sellPrice: price,
        };

        const nn = stockNumbers(next);
        // keep denormalised fields in sync (old pages read them)
        return { ...next, soldValue: nn.revenue, profit: nn.profit };
      })
    );

    setSellForm((p) => ({
      ...p,
      [id]: { qty: "", price: "", date: todayISO() },
    }));
  };

  /* ------------------------- DELETE ------------------------- */
  const del = (id) => {
    if (!window.confirm("Delete this stock?")) return;
    save(stocks.filter((s) => s.id !== id));
  };

  const totals = stockTotals(stocks);

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>📦 Stock Management</h2>

      {/* ---------------- SUMMARY ---------------- */}
      <div className="hero" style={{ background: "linear-gradient(135deg,#4f46e5,#7c3aed)" }}>
        <p>Stock Value (on hand)</p>
        <div className="big">{money(totals.stockValue)}</div>
        <div className="row" style={{ gap: 14, marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>Purchased: {money(totals.purchaseValue)}</span>
          <span>Sales: {money(totals.revenue)}</span>
          <span>Profit: {money(totals.profit)}</span>
        </div>
      </div>

      {/* ---------------- ADD FORM ---------------- */}
      <div className="card">
        <h3 className="section-title">➕ Add Stock (Purchase)</h3>

        <input
          placeholder="Stock Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <div className="grid-2">
          <input
            type="number"
            placeholder="Buy Price *"
            value={form.buyPrice}
            onChange={(e) => setForm({ ...form, buyPrice: e.target.value })}
          />
          <input
            type="number"
            placeholder="Quantity *"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
        </div>

        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />

        <h4 className="section-title" style={{ marginTop: 10 }}>
          🚚 Extra Costs (optional)
        </h4>
        <div className="grid-3">
          <input
            type="number"
            placeholder="Transport"
            value={form.transportCost}
            onChange={(e) => setForm({ ...form, transportCost: e.target.value })}
          />
          <input
            type="number"
            placeholder="Labour"
            value={form.labourCost}
            onChange={(e) => setForm({ ...form, labourCost: e.target.value })}
          />
          <input
            type="number"
            placeholder="Other"
            value={form.otherCost}
            onChange={(e) => setForm({ ...form, otherCost: e.target.value })}
          />
        </div>

        <button style={{ width: "100%" }} onClick={add}>
          Save Stock
        </button>
      </div>

      {/* ---------------- LIST ---------------- */}
      <h3 className="section-title">📋 Stock List ({stocks.length})</h3>
      {stocks.length === 0 && <div className="card empty">No stocks yet</div>}

      {stocks.map((s) => {
        const n = stockNumbers(s);
        const draft = sellForm[s.id] || {};

        return (
          <div key={s.id} className="card">
            <div className="row-between">
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{s.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Buy ₹{n.buyPrice} × {n.quantity} · {s.date}
                  {n.otherCost > 0 && ` · extra ₹${n.otherCost}`}
                </div>
              </div>
              <span className={`pill ${n.remaining > 0 ? "pill-blue" : "pill-green"}`}>
                {n.remaining} left
              </span>
            </div>

            <div className="grid-3" style={{ marginTop: 10 }}>
              <div className="stat-tile">
                <div className="label">Sold</div>
                <div className="value">{n.soldQuantity}</div>
              </div>
              <div className="stat-tile">
                <div className="label">Profit</div>
                <div
                  className="value"
                  style={{ color: n.profit >= 0 ? "var(--success)" : "var(--danger)" }}
                >
                  {money(n.profit)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="label">Value</div>
                <div className="value">{money(n.stockValue)}</div>
              </div>
            </div>

            {n.soldQuantity > 0 && (
              <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                Sales: <strong>{money(n.revenue)}</strong> · Cost of sold goods:{" "}
                <strong>{money(n.cogs)}</strong>
              </div>
            )}

            {n.remaining > 0 && (
              <div style={{ marginTop: 10 }}>
                <div className="grid-2">
                  <input
                    type="number"
                    placeholder="Qty"
                    value={draft.qty || ""}
                    onChange={(e) =>
                      setSellForm({
                        ...sellForm,
                        [s.id]: { ...draft, qty: e.target.value },
                      })
                    }
                  />
                  <input
                    type="number"
                    placeholder="Sell ₹"
                    value={draft.price || ""}
                    onChange={(e) =>
                      setSellForm({
                        ...sellForm,
                        [s.id]: { ...draft, price: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="row">
                  <input
                    type="date"
                    value={draft.date || todayISO()}
                    onChange={(e) =>
                      setSellForm({
                        ...sellForm,
                        [s.id]: { ...draft, date: e.target.value },
                      })
                    }
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                  <button className="btn-success" onClick={() => sell(s.id)}>
                    Sell
                  </button>
                </div>
              </div>
            )}

            {n.sales.length > 0 && (
              <>
                <h4 className="section-title" style={{ marginTop: 12 }}>
                  📜 Sales
                </h4>
                <div style={{ maxHeight: 160, overflowY: "auto" }}>
                  {n.sales
                    .slice()
                    .reverse()
                    .map((x) => (
                      <div
                        key={x.id}
                        className="row-between"
                        style={{ padding: "4px 0", fontSize: 12 }}
                      >
                        <span>
                          {x.date} · {x.qty} × ₹{x.price}
                        </span>
                        <span
                          style={{
                            color: x.profit >= 0 ? "var(--success)" : "var(--danger)",
                            fontWeight: 700,
                          }}
                        >
                          {money(x.profit)}
                        </span>
                      </div>
                    ))}
                </div>
              </>
            )}

            <button
              className="btn-danger"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => del(s.id)}
            >
              🗑 Delete
            </button>
          </div>
        );
      })}
    </div>
  );
}