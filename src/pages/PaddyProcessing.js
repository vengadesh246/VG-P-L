import { useState, useEffect } from "react";

const PADDY_TYPES = ["Amman","Achiya","RNR","BPT","Delux","ADT45","Sannam","Others"];
const today = () => new Date().toLocaleDateString("en-CA");

export default function PaddyProcessing({ onNavigateToBilling }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({
    name: "", phone: "", type: "Amman", kg: "", date: today(),
  });

  useEffect(() => {
    setList(JSON.parse(localStorage.getItem("paddyData")) || []);
  }, []);

  const save = (data) => {
    setList(data);
    localStorage.setItem("paddyData", JSON.stringify(data));
  };

  const add = () => {
    if (!form.name || !form.kg) return alert("Enter name and KG");
    save([...list, {
      id: Date.now(), ...form, kg: Number(form.kg),
      status: "processing", createdAt: new Date().toISOString(),
    }]);
    setForm({ name: "", phone: "", type: "Amman", kg: "", date: today() });
  };

  const del = (id) => {
    if (!window.confirm("Delete this entry?")) return;
    save(list.filter(p => p.id !== id));
  };

  const pending = list.filter(p => p.status !== "delivered");

  return (
    <div>
      <div className="hero" style={{ background: "linear-gradient(135deg,#f59e0b,#d97706)" }}>
        <p>🌾 Paddy Processing</p>
        <div className="big">{pending.length}</div>
        <p>pending · {list.length - pending.length} delivered</p>
      </div>

      <div className="card">
        <h3 className="section-title">➕ New Entry</h3>
        <div className="grid-2">
          <input placeholder="Customer name *" value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Phone" value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })} />
        </div>
        <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
          {PADDY_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <div className="grid-2">
          <input type="number" placeholder="KG *" value={form.kg}
            onChange={e => setForm({ ...form, kg: e.target.value })} />
          <input type="date" value={form.date}
            onChange={e => setForm({ ...form, date: e.target.value })} />
        </div>
        <button style={{ width: "100%" }} onClick={add}>Add Paddy Entry</button>
      </div>

      <div className="btn-row" style={{ marginBottom: 12 }}>
        <button className="btn-success" onClick={onNavigateToBilling}>
          🧮 Open Billing
        </button>
      </div>

      <h3 className="section-title">📋 Pending ({pending.length})</h3>
      {pending.length === 0 && <div className="card empty">No pending paddy</div>}
      {pending.map(p => (
        <div key={p.id} className="card">
          <div className="row-between">
            <div>
              <strong>{p.name}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {p.type} · {p.kg} kg · {p.date}
              </div>
            </div>
            <button className="btn-ghost" onClick={() => del(p.id)}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}