// ===== DukaPOS DATA LAYER =====

const DB = {
  get(key) {
    try { const v = localStorage.getItem('duka_' + key); return v ? JSON.parse(v) : null; }
    catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem('duka_' + key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
  remove(key) { localStorage.removeItem('duka_' + key); }
};

// ===== STORE =====
const Store = {
  getSettings() {
    return DB.get('settings') || {
      shopName: '', ownerName: '', phone: '', address: '', currency: 'UGX',
      taxRate: 0, receiptMessage: 'Thank you for shopping with us!',
      plan: 'free', lowStockAlert: 5
    };
  },
  saveSettings(s) { DB.set('settings', s); },

  getUsers() { return DB.get('users') || []; },
  saveUsers(u) { DB.set('users', u); },
  addUser(u) {
    const users = this.getUsers();
    u.id = Date.now().toString();
    u.createdAt = new Date().toISOString();
    users.push(u); this.saveUsers(users); return u;
  },

  getCurrentUser() { return DB.get('currentUser'); },
  setCurrentUser(u) { DB.set('currentUser', u); },
  logout() { DB.remove('currentUser'); },

  // Products
  getProducts() { return DB.get('products') || []; },
  saveProducts(p) { DB.set('products', p); },
  addProduct(p) {
    const products = this.getProducts();
    const settings = this.getSettings();
    if (settings.plan === 'free' && products.length >= 50) return null;
    p.id = Date.now().toString();
    p.createdAt = new Date().toISOString();
    products.push(p); this.saveProducts(products); return p;
  },
  updateProduct(id, updates) {
    const products = this.getProducts();
    const i = products.findIndex(p => p.id === id);
    if (i >= 0) { products[i] = { ...products[i], ...updates }; this.saveProducts(products); return products[i]; }
    return null;
  },
  deleteProduct(id) {
    const products = this.getProducts().filter(p => p.id !== id);
    this.saveProducts(products);
  },

  // Sales
  getSales() { return DB.get('sales') || []; },
  saveSales(s) { DB.set('sales', s); },
  addSale(sale) {
    const sales = this.getSales();
    sale.id = Date.now().toString();
    sale.timestamp = new Date().toISOString();
    sales.push(sale); this.saveSales(sales);
    // Deduct stock
    sale.items.forEach(item => {
      const products = this.getProducts();
      const p = products.find(pr => pr.id === item.productId);
      if (p) { p.stock = Math.max(0, (p.stock || 0) - item.qty); this.saveProducts(products); }
    });
    return sale;
  },

  // Expenses
  getExpenses() { return DB.get('expenses') || []; },
  saveExpenses(e) { DB.set('expenses', e); },
  addExpense(e) {
    const expenses = this.getExpenses();
    e.id = Date.now().toString();
    e.date = new Date().toISOString();
    expenses.push(e); this.saveExpenses(expenses); return e;
  },
  deleteExpense(id) { DB.set('expenses', this.getExpenses().filter(e => e.id !== id)); },

  // Customers / Credit
  getCustomers() { return DB.get('customers') || []; },
  saveCustomers(c) { DB.set('customers', c); },
  addCustomer(c) {
    const customers = this.getCustomers();
    c.id = Date.now().toString();
    c.createdAt = new Date().toISOString();
    c.creditBalance = 0;
    customers.push(c); this.saveCustomers(customers); return c;
  },
  updateCustomer(id, updates) {
    const customers = this.getCustomers();
    const i = customers.findIndex(c => c.id === id);
    if (i >= 0) { customers[i] = { ...customers[i], ...updates }; this.saveCustomers(customers); return customers[i]; }
    return null;
  },

  // Credit transactions
  getCreditLedger() { return DB.get('creditLedger') || []; },
  addCreditEntry(entry) {
    const ledger = this.getCreditLedger();
    entry.id = Date.now().toString();
    entry.date = new Date().toISOString();
    ledger.push(entry); DB.set('creditLedger', ledger);
    // Update customer balance
    const customers = this.getCustomers();
    const c = customers.find(cu => cu.id === entry.customerId);
    if (c) {
      c.creditBalance = (c.creditBalance || 0) + entry.amount; // negative = owes us
      this.saveCustomers(customers);
    }
    return entry;
  },

  // Suppliers
  getSuppliers() { return DB.get('suppliers') || []; },
  saveSuppliers(s) { DB.set('suppliers', s); },
  addSupplier(s) {
    const suppliers = this.getSuppliers();
    s.id = Date.now().toString();
    s.createdAt = new Date().toISOString();
    suppliers.push(s); this.saveSuppliers(suppliers); return s;
  },
  updateSupplier(id, updates) {
    const suppliers = this.getSuppliers();
    const i = suppliers.findIndex(s => s.id === id);
    if (i >= 0) { suppliers[i] = { ...suppliers[i], ...updates }; this.saveSuppliers(suppliers); return suppliers[i]; }
    return null;
  },
  deleteSupplier(id) { DB.set('suppliers', this.getSuppliers().filter(s => s.id !== id)); },

  // Purchase Orders
  getPurchaseOrders() { return DB.get('purchaseOrders') || []; },
  addPurchaseOrder(po) {
    const orders = this.getPurchaseOrders();
    po.id = 'PO-' + Date.now().toString().slice(-6);
    po.createdAt = new Date().toISOString();
    po.status = 'pending';
    orders.push(po); DB.set('purchaseOrders', orders); return po;
  },
  updatePO(id, updates) {
    const orders = this.getPurchaseOrders();
    const i = orders.findIndex(o => o.id === id);
    if (i >= 0) {
      orders[i] = { ...orders[i], ...updates };
      DB.set('purchaseOrders', orders);
      // If received, add stock
      if (updates.status === 'received') {
        orders[i].items.forEach(item => {
          const products = this.getProducts();
          const p = products.find(pr => pr.id === item.productId);
          if (p) { p.stock = (p.stock || 0) + item.qty; this.saveProducts(products); }
        });
      }
      return orders[i];
    }
    return null;
  }
};

// ===== UTILITIES =====
const Utils = {
  fmt(n, currency = null) {
    const settings = Store.getSettings();
    const cur = currency || settings.currency || 'UGX';
    if (cur === 'UGX') return 'UGX ' + Math.round(n || 0).toLocaleString();
    return cur + ' ' + (n || 0).toFixed(2);
  },

  date(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleDateString('en-UG', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  time(iso) {
    if (!iso) return '-';
    return new Date(iso).toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' });
  },

  datetime(iso) { return this.date(iso) + ' ' + this.time(iso); },

  today() { return new Date().toISOString().split('T')[0]; },

  dayStart(daysAgo = 0) {
    const d = new Date(); d.setDate(d.getDate() - daysAgo);
    d.setHours(0,0,0,0); return d;
  },

  filterByPeriod(items, period, field = 'timestamp') {
    const now = new Date();
    return items.filter(item => {
      const d = new Date(item[field] || item.date || item.createdAt);
      if (period === 'today') { const t = this.dayStart(); return d >= t; }
      if (period === 'week') { const t = this.dayStart(7); return d >= t; }
      if (period === 'month') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  },

  generateBarcode() {
    return Math.floor(1000000000000 + Math.random() * 9000000000000).toString();
  },

  profitMargin(buyPrice, sellPrice) {
    if (!buyPrice || !sellPrice || buyPrice === 0) return 0;
    return ((sellPrice - buyPrice) / sellPrice) * 100;
  },

  stockStatus(stock, minStock) {
    if (!stock || stock <= 0) return 'red';
    if (stock <= (minStock || 5)) return 'amber';
    return 'green';
  },

  categoryEmoji(cat) {
    const map = {
      'food': '🍎', 'drinks': '🥤', 'electronics': '📱', 'clothing': '👕',
      'household': '🏠', 'health': '💊', 'beauty': '💄', 'stationery': '📝',
      'bakery': '🍞', 'dairy': '🥛', 'grains': '🌾', 'other': '📦'
    };
    return map[(cat || '').toLowerCase()] || '📦';
  },

  id() { return Date.now().toString(36) + Math.random().toString(36).slice(2); },

  salesAnalytics(sales, period = 'all') {
    const filtered = this.filterByPeriod(sales, period);
    const revenue = filtered.reduce((s, sale) => s + (sale.total || 0), 0);
    const grossProfit = filtered.reduce((s, sale) => s + (sale.profit || 0), 0);
    const itemsSold = filtered.reduce((s, sale) => s + (sale.items || []).reduce((ss, i) => ss + i.qty, 0), 0);

    // Top products
    const productMap = {};
    filtered.forEach(sale => {
      (sale.items || []).forEach(item => {
        if (!productMap[item.productId]) productMap[item.productId] = { name: item.name, qty: 0, revenue: 0 };
        productMap[item.productId].qty += item.qty;
        productMap[item.productId].revenue += item.qty * item.price;
      });
    });
    const topProducts = Object.values(productMap).sort((a,b) => b.revenue - a.revenue).slice(0, 5);

    // Last 7 days chart
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = this.dayStart(i);
      const nextD = new Date(d); nextD.setDate(nextD.getDate() + 1);
      const dayTotal = filtered.filter(s => {
        const sd = new Date(s.timestamp); return sd >= d && sd < nextD;
      }).reduce((sum, s) => sum + s.total, 0);
      last7.push({
        label: d.toLocaleDateString('en', { weekday: 'short' }),
        value: dayTotal
      });
    }

    return { revenue, grossProfit, count: filtered.length, itemsSold, topProducts, last7 };
  }
};

// ===== TOAST =====
const Toast = {
  container: null,
  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) { this.container = document.createElement('div'); this.container.id = 'toast-container'; this.container.className = 'toast-container'; document.body.appendChild(this.container); }
  },
  show(msg, type = 'default', duration = 3000) {
    if (!this.container) this.init();
    const icons = { success: '✓', error: '✕', warning: '⚠', default: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || icons.default}</span><span>${msg}</span>`;
    this.container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error'); },
  warning(msg) { this.show(msg, 'warning'); }
};

// ===== MODAL HELPER =====
const Modal = {
  show(id) { document.getElementById(id)?.classList.remove('hidden'); },
  hide(id) { document.getElementById(id)?.classList.add('hidden'); },
  confirm(msg, cb) {
    if (confirm(msg)) cb();
  }
};

// ===== SEED DATA =====
function seedDemoData() {
  if (Store.getProducts().length > 0) return;
  const products = [
    { name: 'Bread (White)', category: 'Bakery', buyPrice: 2500, sellPrice: 3500, stock: 45, minStock: 10, unit: 'loaf', barcode: '1234567890001' },
    { name: 'Coca Cola 500ml', category: 'Drinks', buyPrice: 1500, sellPrice: 2500, stock: 120, minStock: 24, unit: 'bottle', barcode: '1234567890002' },
    { name: 'Airtime MTN 1000', category: 'Other', buyPrice: 1000, sellPrice: 1000, stock: 200, minStock: 50, unit: 'piece', barcode: '1234567890003' },
    { name: 'Posho (2kg)', category: 'Grains', buyPrice: 4000, sellPrice: 6000, stock: 30, minStock: 10, unit: 'bag', barcode: '1234567890004' },
    { name: 'Sugar (1kg)', category: 'Food', buyPrice: 3500, sellPrice: 4500, stock: 8, minStock: 10, unit: 'kg', barcode: '1234567890005' },
    { name: 'Cooking Oil 1L', category: 'Food', buyPrice: 8000, sellPrice: 11000, stock: 15, minStock: 5, unit: 'bottle', barcode: '1234567890006' },
    { name: 'Milk (500ml)', category: 'Dairy', buyPrice: 1800, sellPrice: 2500, stock: 3, minStock: 12, unit: 'packet', barcode: '1234567890007' },
    { name: 'Soap Bar (Geisha)', category: 'Health', buyPrice: 1200, sellPrice: 1800, stock: 60, minStock: 20, unit: 'piece', barcode: '1234567890008' },
    { name: 'Exercise Book', category: 'Stationery', buyPrice: 500, sellPrice: 1000, stock: 0, minStock: 20, unit: 'piece', barcode: '1234567890009' },
    { name: 'Noodles (Indomie)', category: 'Food', buyPrice: 800, sellPrice: 1200, stock: 80, minStock: 30, unit: 'packet', barcode: '1234567890010' }
  ];
  products.forEach(p => { p.id = Date.now().toString() + Math.random().toString(36).slice(2); p.createdAt = new Date().toISOString(); });
  Store.saveProducts(products);

  // Seed some sales for demo
  const pids = products.map(p => p.id);
  const payMethods = ['cash', 'mtn_momo', 'airtel', 'card'];
  const sales = [];
  for (let i = 30; i >= 0; i--) {
    const numSales = Math.floor(Math.random() * 5) + 1;
    for (let j = 0; j < numSales; j++) {
      const numItems = Math.floor(Math.random() * 3) + 1;
      const items = [];
      let total = 0; let profit = 0;
      for (let k = 0; k < numItems; k++) {
        const p = products[Math.floor(Math.random() * products.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        items.push({ productId: p.id, name: p.name, price: p.sellPrice, buyPrice: p.buyPrice, qty });
        total += p.sellPrice * qty;
        profit += (p.sellPrice - p.buyPrice) * qty;
      }
      const date = new Date(); date.setDate(date.getDate() - i);
      date.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
      sales.push({
        id: 'S' + Date.now().toString().slice(-6) + j + i,
        items, total, profit, discount: 0,
        paymentMethod: payMethods[Math.floor(Math.random() * payMethods.length)],
        cashier: 'Owner', timestamp: date.toISOString()
      });
    }
  }
  Store.saveSales(sales);

  // Seed expense categories
  const expenses = [
    { category: 'Rent', description: 'Monthly rent', amount: 300000 },
    { category: 'Electricity', description: 'UMEME bill', amount: 85000 },
    { category: 'Staff Wages', description: 'Cashier salary', amount: 250000 },
    { category: 'Internet', description: 'MTN WiFi', amount: 50000 },
  ];
  expenses.forEach((e, idx) => {
    e.id = 'E' + idx; e.date = new Date(new Date().setDate(1)).toISOString();
  });
  Store.saveExpenses(expenses);
}
