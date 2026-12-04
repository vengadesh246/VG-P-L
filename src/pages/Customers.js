import { useState, useEffect } from "react";

const ITEMS = [
  "Rice",
  "Thavudu",
  "Paddy",
  "Empty Paddy",
  "Kurunai",
  "Others",
  "Thavudu Aalu Kuuli",
  "Materials"
];

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  const [showPaidCustomers, setShowPaidCustomers] = useState(false);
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
  const [editCustomer, setEditCustomer] = useState(null);

  // Purchase states
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [payAmount, setPayAmount] = useState({});

  // Load data from localStorage on mount
  useEffect(() => {
    const data = JSON.parse(localStorage.getItem("customers")) || [];
    setCustomers(data);
  }, []);

  // Save to localStorage
  const saveToStorage = (data) => {
    setCustomers(data);
    localStorage.setItem("customers", JSON.stringify(data));
  };

  // ADD CUSTOMER - Default balance 1
  const addCustomer = () => {
    if (!name || !phone) {
      alert("Please fill both name and phone");
      return;
    }

    const newCustomer = {
      id: Date.now(),
      name,
      phone,
      total: 1, // Default balance 1 (customer owes ₹1)
      paid: 0,
      purchases: [],
      payments: [],
      createdAt: new Date().toISOString()
    };

    saveToStorage([...customers, newCustomer]);
    setName("");
    setPhone("");
    alert("Customer added with default balance ₹1");
  };

  // DELETE CUSTOMER
  const deleteCustomer = (id) => {
    if (!window.confirm("Delete this customer permanently?")) return;
    saveToStorage(customers.filter(c => c.id !== id));
  };

  // UPDATE CUSTOMER
  const updateCustomer = () => {
    if (!editCustomer.name || !editCustomer.phone) {
      alert("Please fill both name and phone");
      return;
    }

    saveToStorage(
      customers.map(c =>
        c.id === editCustomer.id
          ? { ...c, name: editCustomer.name, phone: editCustomer.phone }
          : c
      )
    );
    setEditCustomer(null);
  };

  // ADD PURCHASE (Customer buys from you - they owe you money)
  const addPurchase = (id) => {
    if (!item || !qty || !rate) {
      alert("Please fill all fields");
      return;
    }

    const amount = Number(qty) * Number(rate);
    const today = new Date().toLocaleDateString('en-CA');

    saveToStorage(
      customers.map(c =>
        c.id === id
          ? {
              ...c,
              total: c.total + amount,
              purchases: [
                ...c.purchases,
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
          : c
      )
    );

    setItem("");
    setQty("");
    setRate("");
  };

  // DELETE PURCHASE
  const deletePurchase = (cid, pid, amt) => {
    if (!window.confirm("Delete this purchase?")) return;

    saveToStorage(
      customers.map(c =>
        c.id === cid
          ? {
              ...c,
              total: c.total - amt,
              purchases: c.purchases.filter(p => p.id !== pid)
            }
          : c
      )
    );
  };

  // ADD PAYMENT (Customer pays you)
  const addPayment = (id) => {
    const amt = Number(payAmount[id]);
    if (!amt || amt <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    const today = new Date().toLocaleDateString('en-CA');

    saveToStorage(
      customers.map(c =>
        c.id === id
          ? {
              ...c,
              paid: c.paid + amt,
              payments: [
                ...c.payments,
                {
                  id: Date.now(),
                  amount: amt,
                  date: today,
                  timestamp: new Date().toISOString()
                }
              ]
            }
          : c
      )
    );

    setPayAmount({ ...payAmount, [id]: "" });
  };

  // DELETE PAYMENT
  const deletePayment = (cid, pid, amt) => {
    if (!window.confirm("Delete this payment?")) return;

    saveToStorage(
      customers.map(c =>
        c.id === cid
          ? {
              ...c,
              paid: c.paid - amt,
              payments: c.payments.filter(p => p.id !== pid)
            }
          : c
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
    let totalGiven = 0;      // Total purchases (what customers bought)
    let totalReceived = 0;    // Total payments (what customers paid)
    let totalToReceive = 0;   // Balance to receive
    let activeCount = 0;

    customers.forEach(customer => {
      // Filter purchases and payments by date
      const filteredPurchases = filterByDate(customer.purchases, dateFilter.type, dateFilter);
      const filteredPayments = filterByDate(customer.payments, dateFilter.type, dateFilter);

      const purchasesSum = filteredPurchases.reduce((sum, p) => sum + p.amount, 0);
      const paymentsSum = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
      
      totalGiven += purchasesSum;
      totalReceived += paymentsSum;
      
      // For current balance in this period
      if (purchasesSum > paymentsSum) {
        totalToReceive += (purchasesSum - paymentsSum);
        activeCount++;
      }
    });

    return {
      totalGiven,
      totalReceived,
      totalToReceive,
      activeCount,
      totalCustomers: customers.length
    };
  };

  const totals = calculateTotals();

  // Get active customers (balance > 0)
  const activeCustomers = customers.filter(c => {
    const balance = c.total - c.paid;
    return balance > 0;
  });

  // Get fully paid customers (balance = 0)
  const paidCustomers = customers.filter(c => {
    const balance = c.total - c.paid;
    return c.total > 0 && balance === 0;
  });

  // Search filter
  const filteredActiveCustomers = activeCustomers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container" style={{ padding: "10px", maxWidth: "600px", margin: "0 auto" }}>
      <h2 style={{ fontSize: "22px", marginBottom: "15px", textAlign: "center" }}>📒 Customers Ledger</h2>

      {/* GRAND TOTALS - Always visible */}
      <div style={{ 
        background: "linear-gradient(135deg, #2196f3 0%, #1976d2 100%)", 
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
              fontSize: "14px",
              color: "#333"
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
                style={{ flex: 1, padding: "5px", borderRadius: "5px", color: "#333" }}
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
                style={{ flex: 1, padding: "5px", borderRadius: "5px", color: "#333" }}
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
            <div style={{ fontSize: "12px", opacity: "0.9" }}>💰 Amount Taken</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>₹{totals.totalGiven}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>💳 Amount Received</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>₹{totals.totalReceived}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>⚖️ To Receive</div>
            <div style={{ fontSize: "20px", fontWeight: "bold", color: "#ffd700" }}>₹{totals.totalToReceive}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", opacity: "0.9" }}>📊 Active</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>{totals.activeCount}/{totals.totalCustomers}</div>
          </div>
        </div>
      </div>

      {/* ADD CUSTOMER FORM */}
      <div style={{ 
        background: "#fff", 
        padding: "15px", 
        borderRadius: "10px", 
        marginBottom: "15px", 
        border: "2px solid #2196f3"
      }}>
        <h3 style={{ margin: "0 0 10px 0", fontSize: "16px", color: "#2196f3" }}>➕ Add New Customer</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <input
            placeholder="Customer Name *"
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
          <button 
            onClick={addCustomer}
            style={{ 
              background: "#2196f3", 
              color: "white", 
              border: "none", 
              padding: "12px", 
              borderRadius: "5px", 
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            ➕ Add Customer (Default ₹1)
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <input
        placeholder="🔍 Search customer by name..."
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

      {/* ACTIVE CUSTOMERS */}
      <div style={{ marginBottom: "20px" }}>
        <h3 style={{ 
          fontSize: "18px", 
          marginBottom: "10px",
          padding: "10px",
          background: "#ff9800",
          color: "white",
          borderRadius: "5px"
        }}>
          📋 Active Customers ({filteredActiveCustomers.length})
        </h3>

        {filteredActiveCustomers.map(c => {
          const balance = c.total - c.paid;
          const open = openId === c.id;

          return (
            <div key={c.id} style={{ 
              marginBottom: "10px", 
              borderRadius: "8px", 
              overflow: "hidden", 
              border: "1px solid #ddd"
            }}>
              {/* Header */}
              <div
                onClick={() => setOpenId(open ? null : c.id)}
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
                  <strong style={{ fontSize: "16px" }}>{c.name}</strong>
                  <div style={{ fontSize: "12px", color: "#666" }}>📞 {c.phone}</div>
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
                      <div style={{ fontSize: "11px", color: "#1976d2" }}>Total Taken</div>
                      <div style={{ fontSize: "16px", fontWeight: "bold" }}>₹{c.total}</div>
                    </div>
                    <div style={{ background: "#c8e6c9", padding: "8px", borderRadius: "5px" }}>
                      <div style={{ fontSize: "11px", color: "#2e7d32" }}>Total Paid</div>
                      <div style={{ fontSize: "16px", fontWeight: "bold" }}>₹{c.paid}</div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: "flex", gap: "8px", marginBottom: "15px" }}>
                    <button 
                      onClick={() => setEditCustomer(c)}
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
                      onClick={() => deleteCustomer(c.id)}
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

                  {/* Add Purchase (Customer buys from you) */}
                  <div style={{ marginBottom: "15px" }}>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#2196f3" }}>➕ Add Purchase (Customer takes)</h4>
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
                        onClick={() => addPurchase(c.id)}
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

                  {/* Add Payment (Customer pays you) */}
                  <div style={{ marginBottom: "15px" }}>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#2196f3" }}>💰 Receive Payment</h4>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="number"
                        placeholder="Amount"
                        value={payAmount[c.id] || ""}
                        onChange={e => setPayAmount({ ...payAmount, [c.id]: e.target.value })}
                        style={{ flex: 1, padding: "8px", borderRadius: "5px", border: "1px solid #ddd" }}
                      />
                      <button 
                        onClick={() => addPayment(c.id)}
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
                        Receive
                      </button>
                    </div>
                  </div>

                  {/* History */}
                  <div>
                    <h4 style={{ fontSize: "14px", marginBottom: "8px", color: "#666" }}>📜 Transaction History</h4>
                    <div style={{ maxHeight: "200px", overflowY: "auto", background: "white", padding: "8px", borderRadius: "5px" }}>
                      {/* Purchases (Customer took) */}
                      {c.purchases.map(p => (
                        <div key={p.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center",
                          padding: "5px", 
                          borderBottom: "1px solid #eee",
                          fontSize: "12px",
                          background: "#fff3e0"
                        }}>
                          <span>📤 {p.date} | {p.item} | ₹{p.amount}</span>
                          <button 
                            onClick={() => deletePurchase(c.id, p.id, p.amount)}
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

                      {/* Payments (Customer paid) */}
                      {c.payments.map(p => (
                        <div key={p.id} style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center",
                          padding: "5px", 
                          borderBottom: "1px solid #eee",
                          fontSize: "12px",
                          background: "#e8f5e8"
                        }}>
                          <span>📥 {p.date} | Received ₹{p.amount}</span>
                          <button 
                            onClick={() => deletePayment(c.id, p.id, p.amount)}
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

                      {c.purchases.length === 0 && c.payments.length === 0 && (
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

        {filteredActiveCustomers.length === 0 && (
          <div style={{ textAlign: "center", padding: "20px", background: "#f5f5f5", borderRadius: "5px" }}>
            No active customers found
          </div>
        )}
      </div>

      {/* PAID CUSTOMERS */}
      {paidCustomers.length > 0 && (
        <div>
          <div 
            onClick={() => setShowPaidCustomers(!showPaidCustomers)}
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
            <span style={{ fontWeight: "bold" }}>✅ Paid Customers ({paidCustomers.length})</span>
            <span>{showPaidCustomers ? "▲" : "▼"}</span>
          </div>

          {showPaidCustomers && (
            <div style={{ marginBottom: "20px" }}>
              {paidCustomers.map(c => (
                <div key={c.id} style={{ 
                  padding: "12px", 
                  background: "#f0f8f0", 
                  borderRadius: "5px",
                  marginBottom: "5px",
                  border: "1px solid #4caf50"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong>{c.name}</strong>
                      <div style={{ fontSize: "11px", color: "#666" }}>📞 {c.phone}</div>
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
                    Total: ₹{c.total} | Received: ₹{c.paid}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EDIT MODAL */}
      {editCustomer && (
        <div style={{ 
          position: "fixed", 
          top: "50%", 
          left: "50%", 
          transform: "translate(-50%, -50%)",
          background: "white",
          padding: "20px",
          borderRadius: "10px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          zIndex: 1000,
          width: "90%",
          maxWidth: "400px"
        }}>
          <h3 style={{ margin: "0 0 15px 0", color: "#2196f3" }}>Edit Customer</h3>
          <input
            placeholder="Name"
            value={editCustomer.name}
            onChange={e => setEditCustomer({ ...editCustomer, name: e.target.value })}
            style={{ width: "100%", padding: "8px", marginBottom: "10px", borderRadius: "5px", border: "1px solid #ddd" }}
          />
          <input
            placeholder="Phone"
            value={editCustomer.phone}
            onChange={e => setEditCustomer({ ...editCustomer, phone: e.target.value })}
            style={{ width: "100%", padding: "8px", marginBottom: "15px", borderRadius: "5px", border: "1px solid #ddd" }}
          />
          <div style={{ display: "flex", gap: "10px" }}>
            <button 
              onClick={updateCustomer} 
              style={{ 
                flex: 1, 
                background: "#4caf50", 
                color: "white", 
                border: "none", 
                padding: "10px", 
                borderRadius: "5px", 
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              Save
            </button>
            <button 
              onClick={() => setEditCustomer(null)} 
              style={{ 
                flex: 1, 
                background: "#f44336", 
                color: "white", 
                border: "none", 
                padding: "10px", 
                borderRadius: "5px", 
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Customers;