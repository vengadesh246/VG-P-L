// src/pages/VoiceIncomeExpense.js
import { useEffect, useRef, useState } from "react";

/* ---------- Date helper ---------- */
const todayISO = () => new Date().toLocaleDateString("en-CA");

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
  const [description, setDescription] = useState(""); // stores spoken words
  const [amount, setAmount] = useState("");           // amount entered separately
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [msg, setMsg] = useState(null);
  const [voiceMode, setVoiceMode] = useState(null); // "description" | "amount" | null

  const recognitionRef = useRef(null);

  const reload = () => {
    setIncomes(JSON.parse(localStorage.getItem("incomes") || "[]"));
    setExpenses(JSON.parse(localStorage.getItem("expenses") || "[]"));
  };

  useEffect(() => {
    reload();
  }, []);

  const saveIncome = (data) => {
    setIncomes(data);
    localStorage.setItem("incomes", JSON.stringify(data));
  };

  const saveExpense = (data) => {
    setExpenses(data);
    localStorage.setItem("expenses", JSON.stringify(data));
  };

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

  const del = (id) => {
    if (!window.confirm("Delete this entry?")) return;
    if (tab === "income") {
      saveIncome(incomes.filter((i) => i.id !== id));
    } else {
      saveExpense(expenses.filter((i) => i.id !== id));
    }
  };

  /* ---------- Voice: capture description OR amount ---------- */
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
          mode === "description"
            ? "🎤 Listening… speak the item / description."
            : "🎤 Listening… speak the amount.",
      });
    };

    rec.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setListening(false);
      setVoiceMode(null);

      if (mode === "description") {
        // Store EVERY word spoken as the description
        setDescription(text);
        setMsg({
          type: "ok",
          text: `📝 Description stored: "${text}". Now enter the amount.`,
        });
      } else {
        // Parse amount from speech
        const num = wordsToNumber(text);
        if (!isNaN(num) && num > 0) {
          setAmount(String(num));
          setMsg({
            type: "ok",
            text: `💰 Amount stored: ₹${num}.`,
          });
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
    // Quick-select fills the description field (append if existing)
    setDescription((prev) => (prev ? `${prev} ${item.label}` : item.label));
    setMsg({
      type: "info",
      text: `📌 Added to description: ${item.label}`,
    });
  };

  const manualSave = () => {
    addEntry(description, amount);
  };

  const items = tab === "income" ? INCOME_ITEMS : EXPENSE_ITEMS;
  const list = tab === "income" ? incomes : expenses;
  const total = list.reduce((s, i) => s + Number(i.amount || 0), 0);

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

      {/* STEP 1: DESCRIPTION (voice or type) */}
      <div className="card">
        <h3 className="section-title">1️⃣ Description (Item / Reason)</h3>

        <button
          onClick={() => startVoice("description")}
          style={{
            width: "100%",
            padding: 14,
            fontSize: 15,
            marginBottom: 10,
            background:
              listening && voiceMode === "description"
                ? "var(--danger)"
                : "var(--primary)",
          }}
        >
          {listening && voiceMode === "description"
            ? "⏹ Stop Listening…"
            : "🎤 Speak Description"}
        </button>

        <textarea
          placeholder="Every spoken word will appear here. You can also type or edit."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          style={{ fontSize: 15 }}
        />

        {/* Quick-select icons append to description */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
            gap: 10,
            marginTop: 6,
          }}
        >
          {items.map((it) => (
            <button
              key={it.en}
              onClick={() => pickItem(it)}
              style={{
                padding: "12px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                background: "var(--bg)",
                color: "var(--text)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <span style={{ fontSize: 22 }}>{it.icon}</span>
              <span>{it.label}</span>
              <span style={{ fontSize: 10, opacity: 0.7 }}>{it.en}</span>
            </button>
          ))}
        </div>
      </div>

      {/* STEP 2: AMOUNT (voice or type) */}
      <div className="card">
        <h3 className="section-title">2️⃣ Amount (₹)</h3>

        <button
          onClick={() => startVoice("amount")}
          style={{
            width: "100%",
            padding: 14,
            fontSize: 15,
            marginBottom: 10,
            background:
              listening && voiceMode === "amount"
                ? "var(--danger)"
                : "var(--primary)",
          }}
        >
          {listening && voiceMode === "amount"
            ? "⏹ Stop Listening…"
            : "🎤 Speak Amount"}
        </button>

        <input
          type="number"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ fontSize: 20, fontWeight: 700 }}
        />

        <button
          style={{ width: "100%", marginTop: 6 }}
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

      {/* ENTRIES */}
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

        {list.length === 0 && <div className="empty">No entries yet</div>}

        {list
          .slice()
          .reverse()
          .map((i) => (
            <div
              key={i.id}
              className="row-between"
              style={{
                padding: "8px 0",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div style={{ flex: 1, paddingRight: 8 }}>
                <strong>{i.description}</strong>
                <div className="muted" style={{ fontSize: 11 }}>
                  {i.date}
                </div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <span
                  style={{
                    fontWeight: 700,
                    color:
                      tab === "income" ? "var(--success)" : "var(--danger)",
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
    </div>
  );
}