// src/pages/stockUtils.js
// Shared helpers for stock / profit / report calculations.

export const todayISO = () => new Date().toLocaleDateString("en-CA");

export const mondayISO = (d = new Date()) => {
  const day = d.getDay(); // 0 = Sunday
  const diff = day === 0 ? 6 : day - 1;
  const x = new Date(d);
  x.setDate(x.getDate() - diff);
  return x.toLocaleDateString("en-CA");
};

export const monthStartISO = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");

export const yearStartISO = (d = new Date()) =>
  new Date(d.getFullYear(), 0, 1).toLocaleDateString("en-CA");

export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const r2 = (n) => Math.round((num(n) + Number.EPSILON) * 100) / 100;

export const money = (n) => `₹${r2(n).toFixed(2)}`;

export const dateOnly = (v) => String(v || "").slice(0, 10);

/* ------------------------- storage ------------------------- */

export function loadList(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export const loadStocks = () => loadList("stocks");

export function saveStocks(list) {
  localStorage.setItem("stocks", JSON.stringify(list));
}

/* ------------------------- date range ------------------------- */

export function rangeFor(mode, from, to) {
  const t = todayISO();
  if (mode === "today") return { from: t, to: t };
  if (mode === "week") return { from: mondayISO(), to: t };
  if (mode === "month") return { from: monthStartISO(), to: t };
  if (mode === "year") return { from: yearStartISO(), to: t };

  const a = dateOnly(from) || t;
  const b = dateOnly(to) || a;
  return a <= b ? { from: a, to: b } : { from: b, to: a };
}

export const inRange = (dateStr, range) => {
  const d = dateOnly(dateStr);
  return !!d && d >= range.from && d <= range.to;
};

/* ------------------------- per-stock maths ------------------------- */

export function stockNumbers(s) {
  const quantity = num(s.quantity);
  const soldQuantity = num(s.soldQuantity);
  const buyPrice = num(s.buyPrice);
  const otherCost =
    num(s.transportCost) + num(s.labourCost) + num(s.otherCost);

  const otherPerUnit = quantity > 0 ? otherCost / quantity : 0;
  const unitCost = buyPrice + otherPerUnit;
  const remaining = Math.max(0, quantity - soldQuantity);

  const rawSales = Array.isArray(s.sales) ? s.sales : [];
  let sales;

  if (rawSales.length) {
    sales = rawSales.map((x) => {
      const qty = num(x.qty);
      const amount = num(x.amount) || qty * num(x.price);
      const cost = x.cost != null ? num(x.cost) : qty * unitCost;
      return {
        id: x.id,
        date: dateOnly(x.date) || dateOnly(s.date) || todayISO(),
        qty,
        price: num(x.price),
        amount: r2(amount),
        cost: r2(cost),
        profit: r2(amount - cost),
      };
    });
  } else if (soldQuantity > 0) {
    // Legacy record created before the `sales` array existed
    const amount = num(s.soldValue) || soldQuantity * num(s.sellPrice);
    const cost = soldQuantity * unitCost;
    sales = [
      {
        id: `legacy-${s.id}`,
        date: dateOnly(s.date) || todayISO(),
        qty: soldQuantity,
        price: soldQuantity ? r2(amount / soldQuantity) : 0,
        amount: r2(amount),
        cost: r2(cost),
        profit: r2(amount - cost),
        legacy: true,
      },
    ];
  } else {
    sales = [];
  }

  const revenue = r2(sales.reduce((t, x) => t + x.amount, 0));
  const cogs = r2(sales.reduce((t, x) => t + x.cost, 0));

  return {
    quantity,
    soldQuantity,
    buyPrice,
    otherCost,
    unitCost,
    remaining,
    sales,
    revenue,
    cogs,
    profit: r2(revenue - cogs),
    purchaseValue: r2(quantity * buyPrice + otherCost),
    stockValue: r2(remaining * buyPrice), // value of goods still on hand
  };
}

/** Flatten all sales inside a date range */
export function salesInRange(stocks, range) {
  const out = [];
  stocks.forEach((s) => {
    const n = stockNumbers(s);
    n.sales.forEach((x) => {
      if (!inRange(x.date, range)) return;
      out.push({
        ...x,
        stockId: s.id,
        name: s.name || s.stockName || "Unknown",
      });
    });
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Totals across every stock record (all time) */
export function stockTotals(stocks) {
  return stocks.reduce(
    (t, s) => {
      const n = stockNumbers(s);
      return {
        purchaseValue: r2(t.purchaseValue + n.purchaseValue),
        stockValue: r2(t.stockValue + n.stockValue),
        revenue: r2(t.revenue + n.revenue),
        cogs: r2(t.cogs + n.cogs),
        profit: r2(t.profit + n.profit),
        remaining: r2(t.remaining + n.remaining),
        soldQuantity: r2(t.soldQuantity + n.soldQuantity),
      };
    },
    {
      purchaseValue: 0,
      stockValue: 0,
      revenue: 0,
      cogs: 0,
      profit: 0,
      remaining: 0,
      soldQuantity: 0,
    }
  );
}