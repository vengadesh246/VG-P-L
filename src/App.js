import React, { useState } from "react";
import "./styles.css";

import Dashboard          from "./pages/Dashboard";
import AddStock           from "./pages/AddStock";
import ProfitLoss         from "./pages/ProfitLoss";
import Income             from "./pages/Income";
import Expense            from "./pages/Expense";
import Reports            from "./pages/Reports";
import Charts             from "./pages/Charts";
import AdvancedReports    from "./pages/AdvancedReports";
import Ledger             from "./pages/Ledger";
import PaddyProcessing    from "./pages/PaddyProcessing";
import DataBackup         from "./pages/DataBackup";
import PaddyBilling       from "./pages/PaddyBilling";
import DailyReport        from "./pages/DailyReport";
import VoiceIncomeExpense from "./pages/VoiceIncomeExpense";

const BOTTOM_TABS = [
  { id: "dashboard", label: "Home",   icon: "🏠" },
  { id: "stock",     label: "Stock",  icon: "📦" },
  { id: "ledger",    label: "Ledger", icon: "👥" },
  { id: "paddy",     label: "Paddy",  icon: "🌾" },
  { id: "more",      label: "More",   icon: "☰" },
];

const MORE_ITEMS = [
  { id: "voice",    label: "Voice Entry",   icon: "🎤" },
  { id: "daily",    label: "Day Book",      icon: "📅" },
  { id: "profit",   label: "Profit & Loss", icon: "💰" },
  { id: "income",   label: "Income",        icon: "📈" },
  { id: "expense",  label: "Expense",       icon: "📉" },
  { id: "reports",  label: "Reports",       icon: "📊" },
  { id: "charts",   label: "Charts",        icon: "📈" },
  { id: "advanced", label: "Insights",      icon: "🔍" },
  { id: "billing",  label: "Paddy Billing", icon: "🧮" },
  { id: "backup",   label: "Backup",        icon: "💾" },
];

export default function App() {
  const [page, setPage]             = useState("dashboard");
  const [dark, setDark]             = useState(false);
  const [moreOpen, setMoreOpen]     = useState(false);
  const [ledgerType, setLedgerType] = useState("customer");

  const goToLedger = (type) => {
    setLedgerType(type);
    setPage("ledger");
  };

  const renderPage = () => {
    switch (page) {
      case "dashboard": return <Dashboard onNavigate={setPage} onOpenLedger={goToLedger} />;
      case "stock":     return <AddStock />;
      case "ledger":    return <Ledger type={ledgerType} onChangeType={setLedgerType} />;
      case "paddy":     return <PaddyProcessing onNavigateToBilling={() => setPage("billing")} />;
      case "voice":     return <VoiceIncomeExpense />;
      case "daily":     return <DailyReport />;
      case "profit":    return <ProfitLoss />;
      case "income":    return <Income />;
      case "expense":   return <Expense />;
      case "reports":   return <Reports />;
      case "charts":    return <Charts />;
      case "advanced":  return <AdvancedReports />;
      case "billing":   return <PaddyBilling onBack={() => setPage("paddy")} />;
      case "backup":    return <DataBackup />;
      default:          return <Dashboard onNavigate={setPage} onOpenLedger={goToLedger} />;
    }
  };

  const activeTab = ["dashboard", "stock", "ledger", "paddy"].includes(page)
    ? page
    : "";

  return (
    <div className={dark ? "dark app-shell" : "app-shell"}>
      <header className="app-header">
        <div className="app-title">📊 Vengad</div>
        <button className="icon-btn" onClick={() => setDark(!dark)}>
          {dark ? "☀️" : "🌙"}
        </button>
      </header>

      <main className="app-main">{renderPage()}</main>

      {moreOpen && (
        <div className="more-sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="more-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <h3 style={{ margin: "4px 0 14px" }}>More Options</h3>
            <div className="more-grid">
              {MORE_ITEMS.map((item) => (
                <button
                  key={item.id}
                  className="more-tile"
                  onClick={() => {
                    setPage(item.id);
                    setMoreOpen(false);
                  }}
                >
                  <span className="more-tile-icon">{item.icon}</span>
                  <span className="more-tile-label">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        {BOTTOM_TABS.map((tab) => {
          const isActive = tab.id === "more" ? moreOpen : activeTab === tab.id;
          return (
            <button
              key={tab.id}
              className={`nav-item ${isActive ? "active" : ""}`}
              onClick={() => {
                if (tab.id === "more") setMoreOpen(true);
                else {
                  setPage(tab.id);
                  setMoreOpen(false);
                }
              }}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}