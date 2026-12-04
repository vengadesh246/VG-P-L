import { useState, useEffect } from "react";

const ITEMS = [
  "Rice",
  "Thavudu",
  "Paddy",
  "Empty Paddy",
  "Kurunai",
  "Others"
];

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  const [showPaidSuppliers, setShowPaidSuppliers] = useState(false);
  const [dateFilter, setDateFilter] = useState({
    type: "all", // all, daily, weekly, monthly, custom
    date: new Date().toISOString().split('T')[0],
    month: (new Date().getMonth() + 1).toString(),
    year: new Date().getFullYear().toString(),
    customDate: new Date().toISOString().split('T')[0]
  });

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [editId, setEditId] = useState(null);

  // Purchase states
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [pay, setPay] = useState({});

  // Load data from localStorage on mount
  useEffect(() => {
    const data = JSON.parse(localStorage.getItem("suppliers")) || [];
    setSuppliers(data);
  }, []);

  // Save to localStorage
  const saveToStorage = (data) => {
    setSuppliers(data);
    localStorage.setItem("suppliers", JSON.stringify(data));
  };

  // ADD SUPPLIER - Default balance 1
  const addSupplier = () => {
    if (!name || !phone) {
      alert("Please fill both name and phone");
      return;
    }

    const newSupplier = {
      id: Date.now(),
      name,
      phone,
      total: 1, // Default balance 1
      paid: 0,
      purchases: [],
      payments: [],
      createdAt: new Date().toISOString()
    };

    saveToStorage([...suppliers, newSupplier]);
    setName("");
    setPhone("");
    alert("Supplier added with default balance ₹1");
  };

  // UPDATE SUPPLIER
  const updateSupplier = () => {
    if (!name || !phone) {
      alert("Please fill both name and phone");
      return;
    }

    saveToStorage(
      suppliers.map(s =>
        s.id === editId ? { ...s, name, phone } : s
      )
    );

    setEditId(null);
    setName("");
    setPhone("");
  };

  // DELETE SUPPLIER
  const deleteSupplier = (id) => {
    if (!window.confirm("Are you sure you want to delete this supplier?")) return;
    saveToStorage(suppliers.filter(s => s.id !== id));
  };

  // ADD PURCHASE
  const addPurchase = (id) => {
    if (!item || !qty || !rate) {
      alert("Please fill all fields");
      return;
    }

    const amount = Number(qty) * Number(rate);
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format

    saveToStorage(
      suppliers.map(s =>
        s.id === id
          ? {
              ...s,
              total: s.total + amount,
              purchases: [
                ...s.purchases,
                {
                  id: Date.now(),
                  item,
                  qty: Number(qty),
                  rate: Number(rate),
                  amount,
                  date: today,
                  timestamp: new Date().toISOString()
                }
              ]
            }
          : s
      )
    );

    setItem("");
    setQty("");
    setRate("");
  };

  // DELETE PURCHASE
  const deletePurchase = (sid, pid, amt) => {
    if (!window.confirm("Delete this purchase?")) return;

    saveToStorage(
      suppliers.map(s =>
        s.id === sid
          ? {
              ...s,
              total: s.total - amt,
              purchases: s.purchases.filter(p => p.id !== pid)
            }
          : s
      )
    );
  };

  // ADD PAYMENT
  const addPayment = (id) => {
    const amt = Number(pay[id]);
    if (!amt || amt <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    const today = new Date().toLocaleDateString('en-CA');

    saveToStorage(
      suppliers.map(s =>
        s.id === id
          ? {
              ...s,
              paid: s.paid + amt,
              payments: [
                ...s.payments,
                {
                  id: Date.now(),
                  amount: amt,
                  date: today,
                  timestamp: new Date().toISOString()
                }
              ]
            }
          : s
      )
    );

    setPay({ ...pay, [id]: "" });
  };

  // DELETE PAYMENT
  const deletePayment = (sid, pid, amt) => {
    if (!window.confirm("Delete this payment?")) return;

    saveToStorage(
      suppliers.map(s =>
        s.id === sid
          ? {
              ...s,
              paid: s.paid - amt,
              payments: s.payments.filter(p => p.id !== pid)
            }
          : s
      )
    );
  };

  // Filter transactions by date
  const filterByDate = (items, type, dateFilter) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return items.filter(item => {
      const itemDate = new Date(item.timestamp);
      itemDate.setHours(0, 0, 0, 0);

      switch(type) {
        case "daily":
          return itemDate.toDateString() === today.toDateString();
        
        case "weekly":
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return itemDate >= weekAgo;
        
        case "monthly":
          return itemDate.getMonth() + 1 === Number(dateFilter.month) && 
                 itemDate.getFullYear() === Number(dateFilter.year);
        
        case "custom":
          const customDate = new Date(dateFilter.customDate);
          customDate.setHours(0, 0, 0, 0);
          return itemDate.toDateString() === customDate.toDateString();
        
        default: // "all"
          return true;
      }
    });
  };

  // Calculate totals based on date filter
  const calculateTotals = () => {
    let totalGiven = 0;
    let totalToGive = 0;
    let totalPaid = 0;
    let filteredCount = 0;

    suppliers.forEach(supplier => {
      // Filter purchases and payments by date
      const filteredPurchases = filterByDate(supplier.purchases, dateFilter.type, dateFilter);
      const filteredPayments = filterByDate(supplier.payments, dateFilter.type, dateFilter);

      const purchasesSum = filteredPurchases.reduce((sum, p) => sum + p.amount, 0);
      const paymentsSum = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
      
      totalGiven += purchasesSum;
      totalPaid += paymentsSum;
      
      // For "to give", we only count if there's a balance in the filtered period
      if (purchasesSum > paymentsSum) {
        totalToGive += (purchasesSum - paymentsSum);
        filteredCount++;
      }
    });

    return {
      totalGiven,
      totalPaid,
      totalToGive,
      activeCount: filteredCount,
      totalSuppliers: suppliers.length
    };
  };

  const totals = calculateTotals();

  // Get active suppliers (balance > 0)
  const activeSuppliers = suppliers.filter(s => {
    const balance = s.total - s.paid;
    return balance > 0;
  });

  // Get paid suppliers (balance = 0)
  const paidSuppliers = suppliers.filter(s => {
    const balance = s.total - s.paid;
    return s.total > 0 && balance === 0;
  });

  // Search filter
  const filteredActiveSuppliers = activeSuppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container" style={{ padding: "10px", maxWidth: "600px", margin: "0 auto" }}>
      <h2 style={{ fontSize: "22px", marginBottom: "15px", textAlign: "center" }}>📦 Suppliers Ledger</h2>

      {/* GRAND TOTALS - Always visible */}
      <div style={{ 
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", 
        color: "white", 
        padding: "15px", 
        borderRadius: "10px", 
        marginBottom: "15px"
      }}>
        <h3 style={{ margin: "0 0 10px 0", fontSize: "16px", textAlign: "center" }}>💰 OVERALL SUMMARY</h3>
        
        {/* Date Filter Selector */}
        <div style={{ marginBottom: "10px" }}>
          <select
            value={dateFilter.type}
            onChange={(e) => setDateFilter({ ...dateFilter, type: e.target.value })}
            style={{ 
              width: "100%", 
              padding: "8px", 
              borderRadius: "5px", 
              border: "none",
              fontSize: "14px"
            }}
          >
            <option value="all">📊 All Time</option>
            <option value="daily">📅 Today</option>
            <option value="weekly">📆 Last 7 Days</option>
            <option value="monthly">📅 This Month</option>
            <option value="custom">📌 Custom Date</option>
          </select>

          {dateFilter.type === "monthly" && (
            <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
              <select
                value={dateFilter.month}
                onChange={(e) => setDateFilter({ ...dateFilter, month: e.target.value })}
                style={{ flex: 1, padding: "5px", borderRadius: "5px" }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
              <select
                value={dateFilter.year}
                onChange={(e) => setDateFilter({ ...dateFilter, year: e.target.value })}
                style={{ flex: 1, padding: "5px", borderRadius: "5px" }}
              >
                {[2024, 2023, 2022, 2021, 2020].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          )}

          {dateFilter.type === "custom" && (
            <input
              type="date"
              value={dateFilter.customDate}
              onChange={(e) => setDateFilter({ ...dateFilter, customDate: e.target.value })}
              style={{ width: "100%", marginTop: "10px", padding: "5px", borderRadius: "5px" }}
            />
          )}
        </div>

        {/* Totals Display */}
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "1fr 1fr", 
          gap: "10px",
          marginTop: "10px"
        }}>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>💰 Amount Given</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>₹{totals.totalGiven}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>💳 Amount Paid</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>₹{totals.totalPaid}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>⚖️ Balance to Give</div>
            <div style={{ fontSize: "20px", fontWeight: "bold", color: "#ffd700" }}>₹{totals.totalToGive}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>📊 Active Suppliers</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>{totals.activeCount}/{totals.totalSuppliers}</div>
          </div>
        </div>
      </div>

      {/* ADD SUPPLIER FORM */}
      <div style={{ 
        background: "#fff", 
        padding: "15px", 
        borderRadius: "10px", 
        marginBottom: "15px", 
        border: "2px solid #4caf50"
      }}>
        <h3 style={{ margin: "0 0 10px 0", fontSize: "16px", color: "#4caf50" }}>➕ Add New Supplier</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <input
            placeholder="Supplier Name *"
            value={name}
            onChange={e => setName(e.target.value)}
            style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ddd" }}
          />
          <input
            placeholder="Phone Number *"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ddd" }}
          />

          {editId ? (
            <button 
              onClick={updateSupplier}
              style={{ 
                background: "#ff9800", 
                color: "white", 
                border: "none", 
                padding: "12px", 
                borderRadius: "5px", 
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              ✏️ Update Supplier
            </button>
          ) : (
            <button 
              onClick={addSupplier}
              style={{ 
                background: "#4caf50", 
                color: "white", 
                border: "none", 
                padding: "12px", 
                borderRadius: "5px", 
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              ➕ Add Supplier (Default ₹1)
            </button>
          )}
        </div>
      </div>

      {/* SEARCH */}
      <input
        placeholder="🔍 Search supplier by name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ 
          width: "100%", 
          padding: "12px", 
          marginBottom: "15px", 
          borderRadius: "5px", 
          border: "1px solid #ddd",
          fontSize: "14px"
        }}
      />

      {/* ACTIVE SUPPLIERS */}
      <div style={{ marginBottom: "20px" }}>
        <h3 style={{ 
          fontSize: "18px", 
          marginBottom: "10px",
          padding: "10px",
          background: "#ff9800",
          color: "white",
          borderRadius: "5px"
        }}>
          📋 Active Suppliers ({filteredActiveSuppliers.length})
        </h3>

        {filteredActiveSuppliers.map(s => {
          const balance = s.total - s.paid;
          const open = openId === s.id;

          return (
            <div key={s.id} style={{ 
              marginBottom: "10px", 
              borderRadius: "8px", 
              overflow: "hidden", 
              border: "1px solid #ddd"
            }}>
              {/* Header */}
              <div
                onClick={() => setOpenId(open ? null : s.id)}
                style={{ 
                  padding: "15px", 
                  background: open ? "#f5f5f5" : "white",
                  display: "flex", 
                  justifyContent: "space-between", 
                  alignItems: "center",
                  cursor: "pointer"
                }}
              >
                <div>
                  <strong style={{ fontSize: "16px" }}>{s.name}</strong>
                  <div style={{ fontSize: "12px", color: "#666" }}>📞 {s.phone}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ 
                    background: balance > 0 ? "#ff9800" : "#4caf50",
                    color: "white",
                    padding: "4px 8px",
                    borderRadius: "5px",
                    fontSize: "14px",
                    fontWeight: "bold"
                  }}>
                    ₹{balance}
                  </span>
                  <span style={{ fontSize: "18px" }}>{open ? "▲" : "▼"}</span>
                </div>
              </div>

              {/* Body */}
              {open && (
                <div style={{ padding: "15px", background: "#fafafa" }}>
                  <div style={{ 
                    display: "grid", 
                    gridTemplateColumns: "1fr 1fr", 
                    gap: "10px",
                    marginBottom: "15px"
                  }}>
                    <div style={{ background: "#e3f2fd", padding: "8px", borderRadius: "5px" }}>
                      <div style={{ fontSize: "11px", color: "#1976d2" }}>Total Given</div>
                      <div style={{ fontSize: "16px", fontWeight: "bold" }}>₹{s.total}</div>
                    </div>
                    <div style={{ background: "#c8e6c9", padding: "8px", borderRadius: "5px" }}>
                      <div style={{ fontSize: "11px", color: "#2e7d32" }}>Total Paid</div>
                      <div style={{ fontSize: "16px", fontWeight: "bold" }}>₹{s.paid}</div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: "flex", gap: "8px", marginBottom: "15px" }}>
                    <button 
                      onClick={() => {
                        setEditId(s.id);
                        setName(s.name);
                        setPhone(s.phone);
                      }}
                      style={{ 
                        flex: 1,
                        background: "#ff9800", 
                        color: "white", 
                        border: "none", 
                        padding: "8px", 
                        borderRadius: "5px", 
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "bold"
                      }}
                    >
                      ✏️ Edit
                    </button>
                    <button 
                      onClick={() => deleteSupplier(s.id)}
                      style={{ 
                        flex: 1,
                        background: "#f44336", 
                        color: "white", 
                        border: "none", 
                        padding: "8px", 
                        borderRadius: "5px", 
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "bold"
                      }}
                    >
                      🗑 Delete
                    </button>
                  </div>

                  {/* Add Purchase */}
                  <div style={{ marginBottom: "15px" }}>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#2196f3" }}>➕ Add Purchase</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <select 
                        value={item} 
                        onChange={e => setItem(e.target.value)}
                        style={{ padding: "8px", borderRadius: "5px", border: "1px solid #ddd" }}
                      >
                        <option value="">Select Item</option>
                        {ITEMS.map(i => <option key={i}>{i}</option>)}
                      </select>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <input 
                          type="number" 
                          placeholder="Qty" 
                          value={qty} 
                          onChange={e => setQty(e.target.value)}
                          style={{ flex: 1, padding: "8px", borderRadius: "5px", border: "1px solid #ddd" }}
                        />
                        <input 
                          type="number" 
                          placeholder="Rate" 
                          value={rate} 
                          onChange={e => setRate(e.target.value)}
                          style={{ flex: 1, padding: "8px", borderRadius: "5px", border: "1px solid #ddd" }}
                        />
                      </div>
                      <button 
                        onClick={() => addPurchase(s.id)}
                        style={{ 
                          background: "#4caf50", 
                          color: "white", 
                          border: "none", 
                          padding: "10px", 
                          borderRadius: "5px", 
                          cursor: "pointer",
                          fontWeight: "bold"
                        }}
                      >
                        Add Purchase
                      </button>
                    </div>
                  </div>

                  {/* Add Payment */}
                  <div style={{ marginBottom: "15px" }}>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#2196f3" }}>💰 Add Payment</h4>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="number"
                        placeholder="Amount"
                        value={pay[s.id] || ""}
                        onChange={e => setPay({ ...pay, [s.id]: e.target.value })}
                        style={{ flex: 1, padding: "8px", borderRadius: "5px", border: "1px solid #ddd" }}
                      />
                      <button 
                        onClick={() => addPayment(s.id)}
                        style={{ 
                          background: "#2196f3", 
                          color: "white", 
                          border: "none", 
                          padding: "8px 15px", 
                          borderRadius: "5px", 
                          cursor: "pointer",
                          fontWeight: "bold"
                        }}
                      >
                        Pay
                      </button>
                    </div>
                  </div>

                  {/* History */}
                  <div>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#666" }}>📜 Transaction History</h4>
                    <div style={{ maxHeight: "200px", overflowY: "auto", background: "white", padding: "8px", borderRadius: "5px" }}>
                      {s.purchases.map(p => (
                        <div key={p.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center",
                          padding: "5px", 
                          borderBottom: "1px solid #eee",
                          fontSize: "12px"
                        }}>
                          <span>🧾 {p.date} | {p.item} | ₹{p.amount}</span>
                          <button 
                            onClick={() => deletePurchase(s.id, p.id, p.amount)}
                            style={{ 
                              background: "none", 
                              border: "none", 
                              color: "red", 
                              cursor: "pointer",
                              fontSize: "14px"
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}

                      {s.payments.map(p => (
                        <div key={p.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center",
                          padding: "5px", 
                          borderBottom: "1px solid #eee",
                          fontSize: "12px",
                          background: "#e8f5e8"
                        }}>
                          <span>💰 {p.date} | Paid ₹{p.amount}</span>
                          <button 
                            onClick={() => deletePayment(s.id, p.id, p.amount)}
                            style={{ 
                              background: "none", 
                              border: "none", 
                              color: "red", 
                              cursor: "pointer",
                              fontSize: "14px"
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}

                      {s.purchases.length === 0 && s.payments.length === 0 && (
                        <div style={{ textAlign: "center", color: "#999", padding: "10px" }}>
                          No transactions yet
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredActiveSuppliers.length === 0 && (
          <div style={{ textAlign: "center", padding: "20px", background: "#f5f5f5", borderRadius: "5px" }}>
            No active suppliers found
          </div>
        )}
      </div>

      {/* PAID SUPPLIERS */}
      {paidSuppliers.length > 0 && (
        <div>
          <div 
            onClick={() => setShowPaidSuppliers(!showPaidSuppliers)}
            style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center",
              padding: "12px",
              background: "#4caf50",
              color: "white",
              borderRadius: "5px",
              cursor: "pointer",
              marginBottom: "10px"
            }}
          >
            <span style={{ fontWeight: "bold" }}>✅ Paid Suppliers ({paidSuppliers.length})</span>
            <span>{showPaidSuppliers ? "▲" : "▼"}</span>
          </div>

          {showPaidSuppliers && (
            <div style={{ marginBottom: "20px" }}>
              {paidSuppliers.map(s => (
                <div key={s.id} style={{ 
                  padding: "12px", 
                  background: "#f0f8f0", 
                  borderRadius: "5px",
                  marginBottom: "5px",
                  border: "1px solid #4caf50"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong>{s.name}</strong>
                      <div style={{ fontSize: "11px", color: "#666" }}>📞 {s.phone}</div>
                    </div>
                    <span style={{ 
                      background: "#4caf50",
                      color: "white",
                      padding: "2px 8px",
                      borderRadius: "5px",
                      fontSize: "11px"
                    }}>
                      PAID
                    </span>
                  </div>
                  <div style={{ fontSize: "11px", marginTop: "5px", color: "#666" }}>
                    Total: ₹{s.total} | Paid: ₹{s.paid}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Suppliers;