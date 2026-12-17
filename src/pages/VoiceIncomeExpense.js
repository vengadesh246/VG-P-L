// src/pages/VoiceIncomeExpense.js
import { useEffect, useRef, useState } from "react";

/* ---------- Date helpers ---------- */
const todayISO = () => new Date().toLocaleDateString("en-CA");
const nowTime = () =>
  new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

/* ---------- Speech recognition ---------- */
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition || null;

/* ---------- Number words → digits ---------- */
const EN_NUMBERS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
  lakh: 100000, lakhs: 100000, crore: 10000000, crores: 10000000,
};

const TA_NUMBERS = {
  "பூஜ்யம்": 0, "சுழியம்": 0, "ஒன்று": 1, "ஒன்னு": 1, "இரண்டு": 2,
  "ரெண்டு": 2, "மூன்று": 3, "மூணு": 3, "நான்கு": 4, "நாலு": 4,
  "ஐந்து": 5, "அஞ்சு": 5, "ஆறு": 6, "ஏழு": 7, "எட்டு": 8,
  "ஒன்பது": 9, "பத்து": 10, "இருபது": 20, "முப்பது": 30, "நாற்பது": 40,
  "ஐம்பது": 50, "அறுபது": 60, "எழுபது": 70, "எண்பது": 80,
  "தொண்ணூறு": 90, "நூறு": 100, "ஆயிரம்": 1000, "லட்சம்": 100000,
  "கோடி": 10000000,
};

function wordsToNumber(text) {
  if (!text) return NaN;
  const clean = text
    .toLowerCase()
    .replace(/[,₹]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const digitMatch = clean.match(/\d+(\.\d+)?/);
  if (digitMatch) return Number(digitMatch[0]);

  const tokens = clean.split(" ");
  let total = 0;
  let current = 0;
  let found = false;

  for (const tok of tokens) {
    if (EN_NUMBERS[tok] !== undefined) {
      found = true;
      const v = EN_NUMBERS[tok];
      if (v >= 100) {
        current = (current || 1) * v;
        if (v >= 1000) {
          total += current;
          current = 0;
        }
      } else {
        current += v;
      }
    } else if (TA_NUMBERS[tok] !== undefined) {
      found = true;
      const v = TA_NUMBERS[tok];
      if (v >= 100) {
        current = (current || 1) * v;
        if (v >= 1000) {
          total += current;
          current = 0;
        }
      } else {
        current += v;
      }
    }
  }

  if (!found) return NaN;
  return total + current;
}

/* ---------- Quick-select items ---------- */
const INCOME_ITEMS = [
  { label: "அரிசி", en: "Rice", icon: "🍚" },
  { label: "தவுடு", en: "Thavudu", icon: "🌾" },
  { label: "அரவை கூலி", en: "Aravai Kuuli", icon: "⚙️" },
];

const EXPENSE_ITEMS = [
  { label: "ஊறல் கூலி", en: "Uural Kuuli", icon: "💧" },
  { label: "அவியல் கூலி", en: "Aviyal Kuuli", icon: "🔥" },
  { label: "கலத்து கூலி", en: "Kalathu Kuuli", icon: "🏺" },
  { label: "அடுப்பு கூலி", en: "Aduppu Kuuli", icon: "🍳" },
  { label: "தேநீர்", en: "Tea", icon: "☕" },
];

/* ============================================================
   MAIN COMPONENT
   ============================================================ */
export default function VoiceIncomeExpense() {
  const [tab, setTab] = useState("income");
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("ta-IN");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [notes, setNotes] = useState([]);
  const [msg, setMsg] = useState(null);
  const [voiceMode, setVoiceMode] = useState(null);
  const [openDates, setOpenDates] = useState({});       // notes dropdown
  const [openEntryDates, setOpenEntryDates] = useState({}); // entries dropdown

  const recognitionRef = useRef(null);

  /* ---------- Load from localStorage ---------- */
  const reload = () => {
    setIncomes(JSON.parse(localStorage.getItem("incomes") || "[]"));
    setExpenses(JSON.parse(localStorage.getItem("expenses") || "[]"));
    setNotes(JSON.parse(localStorage.getItem("voiceNotes") || "[]"));
  };

  useEffect(() => {
    reload();
  }, []);

  /* ---------- Save helpers ---------- */
  const saveIncome = (data) => {
    setIncomes(data);
    localStorage.setItem("incomes", JSON.stringify(data));
  };
  const saveExpense = (data) => {
    setExpenses(data);
    localStorage.setItem("expenses", JSON.stringify(data));
  };
  const saveNotes = (data) => {
    setNotes(data);
    localStorage.setItem("voiceNotes", JSON.stringify(data));
  };

  /* ---------- Add entry (income/expense) ---------- */
  const addEntry = (desc, amt) => {
    const n = Number(amt);
    if (!desc || !desc.trim()) {
      setMsg({ type: "err", text: "❌ Description is empty. Speak or type it." });
      return;
    }
    if (!n || n <= 0) {
      setMsg({ type: "err", text: "❌ Enter a valid amount." });
      return;
    }
    const entry = {
      id: Date.now(),
      description: desc.trim(),
      amount: n,
      date: todayISO(),
      time: nowTime(),
    };
    if (tab === "income") {
      saveIncome([...incomes, entry]);
      setMsg({ type: "ok", text: `✅ Income added: ${desc} ₹${n}` });
    } else {
      saveExpense([...expenses, entry]);
      setMsg({ type: "ok", text: `✅ Expense added: ${desc} ₹${n}` });
    }
    setDescription("");
    setAmount("");
  };

  /* ---------- Save a NOTE (voice text) ---------- */
  const saveNote = (text) => {
    if (!text || !text.trim()) return;
    const note = {
      id: Date.now(),
      text: text.trim(),
      time: nowTime(),
      date: todayISO(),
      lang: lang === "ta-IN" ? "தமிழ்" : "English",
    };
    saveNotes([...notes, note]);
    setMsg({
      type: "ok",
      text: `📝 Note saved (${note.time}) in ${note.lang}.`,
    });
  };

  /* ---------- Delete entry ---------- */
  const del = (id) => {
    if (!window.confirm("Delete this entry?")) return;
    if (tab === "income") {
      saveIncome(incomes.filter((i) => i.id !== id));
    } else {
      saveExpense(expenses.filter((i) => i.id !== id));
    }
  };

  /* ---------- Delete note ---------- */
  const delNote = (id) => {
    if (!window.confirm("Delete this note?")) return;
    saveNotes(notes.filter((n) => n.id !== id));
  };

  /* ---------- Voice: capture note OR amount ---------- */
  const startVoice = (mode) => {
    if (!SpeechRecognition) {
      setMsg({
        type: "err",
        text: "❌ Voice recognition not supported. Use Chrome or Edge.",
      });
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      setVoiceMode(null);
      return;
    }

    setVoiceMode(mode);

    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    rec.onstart = () => {
      setListening(true);
      setMsg({
        type: "info",
        text:
          mode === "note"
            ? "🎤 Listening… speak your note (Tamil or English)."
            : "🎤 Listening… speak the amount.",
      });
    };

    rec.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setListening(false);
      setVoiceMode(null);

      if (mode === "note") {
        setDescription(text);
        saveNote(text);
      } else {
        const num = wordsToNumber(text);
        if (!isNaN(num) && num > 0) {
          setAmount(String(num));
          setMsg({ type: "ok", text: `💰 Amount stored: ₹${num}.` });
        } else {
          setMsg({
            type: "err",
            text: `🗣 Heard: "${text}". Could not detect amount. Try again or type it.`,
          });
        }
      }
    };

    rec.onerror = (e) => {
      setListening(false);
      setVoiceMode(null);
      if (e.error === "not-allowed") {
        setMsg({ type: "err", text: "❌ Microphone permission denied." });
      } else if (e.error === "no-speech") {
        setMsg({ type: "info", text: "🔇 No speech detected. Try again." });
      } else {
        setMsg({ type: "err", text: `❌ Voice error: ${e.error}` });
      }
    };

    rec.onend = () => {
      setListening(false);
      setVoiceMode(null);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const pickItem = (item) => {
    setDescription((prev) => (prev ? `${prev} ${item.label}` : item.label));
    setMsg({ type: "info", text: `📌 Added to description: ${item.label}` });
  };

  const manualSave = () => {
    addEntry(description, amount);
  };

  const items = tab === "income" ? INCOME_ITEMS : EXPENSE_ITEMS;
  const list = tab === "income" ? incomes : expenses;
  const total = list.reduce((s, i) => s + Number(i.amount || 0), 0);

  /* ---------- Group notes by date ---------- */
  const notesByDate = {};
  notes.forEach((n) => {
    const d = String(n.date || "").slice(0, 10);
    if (!d) return;
    if (!notesByDate[d]) notesByDate[d] = [];
    notesByDate[d].push(n);
  });
  const dateKeys = Object.keys(notesByDate).sort((a, b) => b.localeCompare(a));

  const toggleDate = (d) => {
    setOpenDates((prev) => ({ ...prev, [d]: !prev[d] }));
  };

  /* ---------- Group entries (income/expense) by date ---------- */
  const entriesByDate = {};
  list.forEach((e) => {
    const d = String(e.date || "").slice(0, 10);
    if (!d) return;
    if (!entriesByDate[d]) entriesByDate[d] = [];
    entriesByDate[d].push(e);
  });
  const entryDateKeys = Object.keys(entriesByDate).sort((a, b) =>
    b.localeCompare(a)
  );

  const toggleEntryDate = (d) => {
    setOpenEntryDates((prev) => ({ ...prev, [d]: !prev[d] }));
  };

  return (
    <div>
      <h2 style={{ marginBottom: 14 }}>🎤 Voice Entry</h2>

      {/* TAB SWITCH */}
      <div className="grid-2" style={{ marginBottom: 14 }}>
        <button
          className={tab === "income" ? "" : "btn-ghost"}
          style={{
            padding: 16,
            fontSize: 16,
            background: tab === "income" ? "var(--success)" : undefined,
          }}
          onClick={() => {
            setTab("income");
            setDescription("");
            setAmount("");
            setMsg(null);
          }}
        >
          📈 வரவு (Income)
        </button>
        <button
          className={tab === "expense" ? "" : "btn-ghost"}
          style={{
            padding: 16,
            fontSize: 16,
            background: tab === "expense" ? "var(--danger)" : undefined,
          }}
          onClick={() => {
            setTab("expense");
            setDescription("");
            setAmount("");
            setMsg(null);
          }}
        >
          📉 செலவு (Expense)
        </button>
      </div>

      {/* LANGUAGE TOGGLE */}
      <div className="card">
        <div className="row-between">
          <h3 className="section-title" style={{ margin: 0 }}>
            🌐 Voice Language
          </h3>
          <div className="row" style={{ gap: 6 }}>
            <button
              className={lang === "ta-IN" ? "" : "btn-ghost"}
              style={{ padding: "6px 10px", fontSize: 12 }}
              onClick={() => setLang("ta-IN")}
            >
              தமிழ்
            </button>
            <button
              className={lang === "en-IN" ? "" : "btn-ghost"}
              style={{ padding: "6px 10px", fontSize: 12 }}
              onClick={() => setLang("en-IN")}
            >
              English
            </button>
          </div>
        </div>
      </div>

      {/* STEP 1: NOTES (voice or type) */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          {/* ROUND SPEAK BUTTON */}
          <button
            onClick={() => startVoice("note")}
            aria-label="Speak"
            style={{
              width: 90,
              height: 90,
              borderRadius: "50%",
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              background:
                listening && voiceMode === "note"
                  ? "var(--danger)"
                  : "var(--primary)",
              color: "#fff",
              boxShadow:
                listening && voiceMode === "note"
                  ? "0 0 0 0 rgba(239,68,68,0.7)"
                  : "0 6px 18px rgba(79,70,229,0.35)",
              animation:
                listening && voiceMode === "note"
                  ? "speakPulse 1.2s infinite"
                  : "none",
            }}
          >
            {listening && voiceMode === "note" ? "⏹" : "🗣️"}
          </button>
        </div>

        <textarea
          placeholder="Type or speak"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          style={{ fontSize: 15 }}
        />

        <button
          className="btn-secondary"
          style={{ width: "100%", marginTop: 6 }}
          onClick={() => saveNote(description)}
          disabled={!description.trim()}
        >
          💾 Save this text as Note
        </button>

        {/* BIG QUICK-SELECT ICONS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
            gap: 12,
            marginTop: 12,
          }}
        >
          {items.map((it) => (
            <button
              key={it.en}
              onClick={() => pickItem(it)}
              style={{
                padding: "18px 8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                background: "var(--bg)",
                color: "var(--text)",
                border: "2px solid var(--border)",
                borderRadius: 14,
                fontSize: 14,
                fontWeight: 700,
                minHeight: 110,
              }}
            >
              <span style={{ fontSize: 40 }}>{it.icon}</span>
              <span style={{ fontSize: 14 }}>{it.label}</span>
              <span style={{ fontSize: 11, opacity: 0.7 }}>{it.en}</span>
            </button>
          ))}
        </div>
      </div>

      {/* STEP 2: AMOUNT (voice or type) */}
      <div className="card">
        <h3 className="section-title">2️⃣ Amount (₹)</h3>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          {/* ROUND SPEAK AMOUNT BUTTON */}
          <button
            onClick={() => startVoice("amount")}
            aria-label="Speak amount"
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              background:
                listening && voiceMode === "amount"
                  ? "var(--danger)"
                  : "var(--primary)",
              color: "#fff",
              boxShadow:
                listening && voiceMode === "amount"
                  ? "0 0 0 0 rgba(239,68,68,0.7)"
                  : "0 6px 18px rgba(79,70,229,0.35)",
              animation:
                listening && voiceMode === "amount"
                  ? "speakPulse 1.2s infinite"
                  : "none",
            }}
          >
            {listening && voiceMode === "amount" ? "⏹" : "🔊"}
          </button>
        </div>

        <input
          type="number"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ fontSize: 20, fontWeight: 700 }}
        />

        <button
          style={{
            width: "100%",
            marginTop: 6,
            padding: 14,
            fontSize: 15,
            background:
              tab === "income" ? "var(--success)" : "var(--danger)",
          }}
          onClick={manualSave}
          disabled={!description.trim() || !amount}
        >
          💾 Save {tab === "income" ? "Income" : "Expense"}
        </button>
      </div>

      {/* MESSAGE */}
      {msg && (
        <div
          className="card"
          style={{
            borderLeft: `4px solid ${
              msg.type === "ok"
                ? "var(--success)"
                : msg.type === "err"
                ? "var(--danger)"
                : "var(--primary)"
            }`,
            fontSize: 13,
          }}
        >
          {msg.text}
        </div>
      )}

      {/* ============ NOTES DROPDOWN (DATE-WISE) ============ */}
      <div className="card">
        <h3 className="section-title">📝 Saved Notes ({notes.length})</h3>

        {dateKeys.length === 0 && (
          <div className="empty">No notes yet. Speak or type a note above.</div>
        )}

        {dateKeys.map((d) => {
          const listForDay = notesByDate[d]
            .slice()
            .sort((a, b) => b.id - a.id);
          const open = !!openDates[d];

          return (
            <div
              key={d}
              style={{
                marginBottom: 8,
                border: "1px solid var(--border)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              {/* DROPDOWN HEADER */}
              <button
                onClick={() => toggleDate(d)}
                style={{
                  width: "100%",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 14px",
                  background: open ? "rgba(79,70,229,0.08)" : "var(--bg)",
                  color: "var(--text)",
                  fontWeight: 700,
                  fontSize: 14,
                  borderRadius: 0,
                }}
              >
                <span>
                  📅 {d}{" "}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    ({listForDay.length} note
                    {listForDay.length > 1 ? "s" : ""})
                  </span>
                </span>
                <span style={{ fontSize: 18 }}>{open ? "▲" : "▼"}</span>
              </button>

              {/* DROPDOWN BODY */}
              {open && (
                <div style={{ padding: "6px 10px 10px" }}>
                  {listForDay.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 8,
                        padding: "8px 0",
                        borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            lineHeight: 1.4,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                          }}
                        >
                          {n.text}
                        </div>
                        <div
                          className="muted"
                          style={{ fontSize: 11, marginTop: 4 }}
                        >
                          ⏰ {n.time} · 🌐 {n.lang}
                        </div>
                      </div>
                      <button
                        className="btn-ghost"
                        style={{ padding: "2px 8px" }}
                        onClick={() => delNote(n.id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ============ ENTRIES DROPDOWN (DATE-WISE) ============ */}
      <div className="card">
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h3 className="section-title" style={{ margin: 0 }}>
            📋 {tab === "income" ? "Income" : "Expense"} Entries ({list.length})
          </h3>
          <span
            style={{
              fontWeight: 700,
              color: tab === "income" ? "var(--success)" : "var(--danger)",
            }}
          >
            ₹{total.toFixed(2)}
          </span>
        </div>

        {entryDateKeys.length === 0 && (
          <div className="empty">No entries yet</div>
        )}

        {entryDateKeys.map((d) => {
          const entriesForDay = entriesByDate[d]
            .slice()
            .sort((a, b) => b.id - a.id);
          const dayTotal = entriesForDay.reduce(
            (s, e) => s + Number(e.amount || 0),
            0
          );
          const open = !!openEntryDates[d];

          return (
            <div
              key={d}
              style={{
                marginBottom: 8,
                border: "1px solid var(--border)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              {/* DROPDOWN HEADER */}
              <button
                onClick={() => toggleEntryDate(d)}
                style={{
                  width: "100%",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 14px",
                  background: open ? "rgba(79,70,229,0.08)" : "var(--bg)",
                  color: "var(--text)",
                  fontWeight: 700,
                  fontSize: 14,
                  borderRadius: 0,
                }}
              >
                <span>
                  📅 {d}{" "}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    ({entriesForDay.length} entr
                    {entriesForDay.length > 1 ? "ies" : "y"} · ₹
                    {dayTotal.toFixed(2)})
                  </span>
                </span>
                <span style={{ fontSize: 18 }}>{open ? "▲" : "▼"}</span>
              </button>

              {/* DROPDOWN BODY */}
              {open && (
                <div style={{ padding: "6px 10px 10px" }}>
                  {entriesForDay.map((i) => (
                    <div
                      key={i.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 8,
                        padding: "8px 0",
                        borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            lineHeight: 1.4,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                          }}
                        >
                          {i.description}
                        </div>
                        <div
                          className="muted"
                          style={{ fontSize: 11, marginTop: 4 }}
                        >
                          ⏰ {i.time || "—"}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 8, alignItems: "center" }}>
                        <span
                          style={{
                            fontWeight: 700,
                            color:
                              tab === "income"
                                ? "var(--success)"
                                : "var(--danger)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          ₹{i.amount}
                        </span>
                        <button
                          className="btn-ghost"
                          style={{ padding: "2px 8px" }}
                          onClick={() => del(i.id)}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* pulse animation */}
      <style>{`
        @keyframes speakPulse {
          0%   { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); }
          70%  { box-shadow: 0 0 0 18px rgba(239,68,68,0); }
          100% { box-shadow: 0 0 0 0 rgba(239,68,68,0);
        }
      `}</style>
    </div>
  );
}