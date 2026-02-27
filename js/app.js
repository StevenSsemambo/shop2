// ===== ROUTER & NAVIGATION =====

const Router = {
  current: 'pos',
  routes: {
    'pos': renderPOS,
    'products': renderProducts,
    'reports': renderReports,
    'stock': renderStock,
    'expenses': renderExpenses,
    'customers': renderCustomers,
    'suppliers': renderSuppliers,
    'settings': renderSettings,
    'eod': renderEOD,
  },

  navigate(page) {
    this.current = page;
    // Update nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    // Render
    const main = document.getElementById('page-content');
    const topbarTitle = document.getElementById('topbar-title');
    const titles = {
      'pos': 'Point of Sale', 'products': 'Product Catalog',
      'reports': 'Reports & Analytics', 'stock': 'Stock Alerts',
      'expenses': 'Expense Tracker', 'customers': 'Customers & Credit',
      'suppliers': 'Suppliers & Orders', 'settings': 'Settings',
      'eod': 'End of Day Report'
    };
    if (topbarTitle) topbarTitle.textContent = titles[page] || page;
    if (this.routes[page] && main) {
      main.innerHTML = '';
      this.routes[page](main);
    }
  }
};

// ===== APP SHELL =====
function renderApp() {
  const user = Store.getCurrentUser();
  if (!user) { renderAuth(); return; }

  const settings = Store.getSettings();
  const products = Store.getProducts();
  const lowStock = products.filter(p => Utils.stockStatus(p.stock, p.minStock) !== 'green').length;

  document.getElementById('app').innerHTML = `
    <div class="app-layout">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <div class="sidebar-logo-icon">🛒</div>
            <div class="sidebar-logo-name">Duka<span>POS</span></div>
          </div>
        </div>
        <div class="sidebar-shop">
          <div class="sidebar-shop-name">${settings.shopName || 'My Shop'}</div>
          <div class="sidebar-cashier">👤 ${user.name}</div>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-section-label">Selling</div>
          <div class="nav-item active" data-page="pos" onclick="Router.navigate('pos')">
            <span class="nav-item-icon">🛒</span> Point of Sale
          </div>
          <div class="nav-section-label">Inventory</div>
          <div class="nav-item" data-page="products" onclick="Router.navigate('products')">
            <span class="nav-item-icon">📦</span> Products
          </div>
          <div class="nav-item" data-page="stock" onclick="Router.navigate('stock')">
            <span class="nav-item-icon">⚠️</span> Stock Alerts
            ${lowStock > 0 ? `<span class="nav-badge">${lowStock}</span>` : ''}
          </div>
          <div class="nav-item" data-page="suppliers" onclick="Router.navigate('suppliers')">
            <span class="nav-item-icon">🚚</span> Suppliers
          </div>
          <div class="nav-section-label">Finance</div>
          <div class="nav-item" data-page="reports" onclick="Router.navigate('reports')">
            <span class="nav-item-icon">📈</span> Reports
          </div>
          <div class="nav-item" data-page="expenses" onclick="Router.navigate('expenses')">
            <span class="nav-item-icon">💸</span> Expenses
          </div>
          <div class="nav-item" data-page="eod" onclick="Router.navigate('eod')">
            <span class="nav-item-icon">🌙</span> End of Day
          </div>
          <div class="nav-section-label">CRM</div>
          <div class="nav-item" data-page="customers" onclick="Router.navigate('customers')">
            <span class="nav-item-icon">👥</span> Customers
          </div>
          <div class="nav-section-label">System</div>
          <div class="nav-item" data-page="settings" onclick="Router.navigate('settings')">
            <span class="nav-item-icon">⚙️</span> Settings
          </div>
          <div class="nav-item" onclick="logout()">
            <span class="nav-item-icon">🚪</span> Logout
          </div>
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-plan">
            <div class="sidebar-plan-label">Current Plan</div>
            <div class="sidebar-plan-name">${settings.plan === 'pro' ? '⭐ Pro Plan' : '🆓 Free Plan'}</div>
          </div>
          <div style="font-size:0.65rem;color:rgba(255,255,255,0.3);text-align:center">
            Powered by <strong style="color:rgba(255,255,255,0.5)">SEMATECH DEVELOPERS</strong>
          </div>
        </div>
      </aside>

      <main class="main-content">
        <div class="topbar">
          <button class="btn btn-ghost btn-icon" id="sidebar-toggle" onclick="toggleSidebar()" style="display:none">☰</button>
          <h1 class="topbar-title" id="topbar-title">Point of Sale</h1>
          <div class="topbar-actions">
            <div class="topbar-time" id="topbar-time"></div>
            ${settings.plan === 'free' ? `<button class="btn btn-primary btn-sm" onclick="Router.navigate('settings')">⭐ Upgrade</button>` : ''}
          </div>
        </div>
        <div id="page-content" class="page-content"></div>
        <div class="footer">DukaPOS v2.0 · <span>SEMATECH DEVELOPERS</span> · All data stored locally on your device</div>
      </main>
    </div>
    <div id="toast-container" class="toast-container"></div>
  `;

  // Clock
  updateClock();
  setInterval(updateClock, 1000);

  // Render initial page
  Router.navigate('pos');

  // Responsive
  handleResponsive();
  window.addEventListener('resize', handleResponsive);
}

function updateClock() {
  const el = document.getElementById('topbar-time');
  if (el) el.textContent = new Date().toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function toggleSidebar() {
  document.getElementById('sidebar')?.classList.toggle('open');
}

function handleResponsive() {
  const toggle = document.getElementById('sidebar-toggle');
  if (toggle) toggle.style.display = window.innerWidth <= 900 ? 'flex' : 'none';
}

function logout() {
  Modal.confirm('Log out of DukaPOS?', () => {
    Store.logout();
    renderAuth();
  });
}

// ===== AUTH =====
function renderAuth() {
  const users = Store.getUsers();
  const settings = Store.getSettings();
  const isSetup = users.length === 0 || !settings.shopName;

  document.getElementById('app').innerHTML = `
    <div class="auth-bg">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">🛒</div>
          <div class="auth-logo-text">Duka<span>POS</span></div>
        </div>
        ${isSetup ? renderSetupForm() : renderLoginForm(settings.shopName)}
      </div>
    </div>
    <div id="toast-container" class="toast-container"></div>
  `;
}

function renderSetupForm() {
  return `
    <h2 class="auth-title">Set up your shop</h2>
    <p class="auth-subtitle">Get started in under 2 minutes. All your data stays on this device.</p>
    <div class="form-group">
      <label class="form-label">Shop Name *</label>
      <input class="form-control" id="s-shopname" placeholder="e.g. Mama Joyce's Shop" />
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Owner Name *</label>
        <input class="form-control" id="s-name" placeholder="Full name" />
      </div>
      <div class="form-group">
        <label class="form-label">Phone Number</label>
        <input class="form-control" id="s-phone" placeholder="07XX XXX XXX" type="tel" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Location / Address</label>
      <input class="form-control" id="s-address" placeholder="e.g. Nakawa Market, Kampala" />
    </div>
    <div class="form-group">
      <label class="form-label">Currency</label>
      <select class="form-control" id="s-currency">
        <option value="UGX">UGX — Ugandan Shilling</option>
        <option value="KES">KES — Kenyan Shilling</option>
        <option value="TZS">TZS — Tanzanian Shilling</option>
        <option value="RWF">RWF — Rwandan Franc</option>
        <option value="USD">USD — US Dollar</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Password *</label>
      <input class="form-control" id="s-password" type="password" placeholder="Choose a password" />
    </div>
    <button class="btn btn-primary btn-lg btn-block" onclick="handleSetup()">Create My Shop 🚀</button>
    <p style="text-align:center;margin-top:1rem;font-size:0.8rem;color:var(--gray-400)">Free plan: up to 50 products. Upgrade anytime.</p>
  `;
}

function renderLoginForm(shopName) {
  return `
    <h2 class="auth-title">Welcome back!</h2>
    <p class="auth-subtitle">${shopName || 'Sign in to your shop'}</p>
    <div class="form-group">
      <label class="form-label">Cashier / Owner Name</label>
      <select class="form-control" id="l-user">
        ${Store.getUsers().map(u => `<option value="${u.id}">${u.name} (${u.role})</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Password</label>
      <input class="form-control" id="l-password" type="password" placeholder="Enter password" onkeydown="if(event.key==='Enter')handleLogin()" />
    </div>
    <button class="btn btn-primary btn-lg btn-block" onclick="handleLogin()">Sign In →</button>
    <button class="btn btn-ghost btn-block mt-1" onclick="switchToSetup()" style="font-size:0.8rem">Different shop? Add cashier account</button>
  `;
}

function handleSetup() {
  const shopName = document.getElementById('s-shopname')?.value.trim();
  const name = document.getElementById('s-name')?.value.trim();
  const phone = document.getElementById('s-phone')?.value.trim();
  const address = document.getElementById('s-address')?.value.trim();
  const currency = document.getElementById('s-currency')?.value;
  const password = document.getElementById('s-password')?.value;

  if (!shopName || !name || !password) { Toast.error('Please fill in all required fields'); return; }

  Store.saveSettings({ shopName, ownerName: name, phone, address, currency, plan: 'free', lowStockAlert: 5, taxRate: 0, receiptMessage: 'Thank you for shopping with us!' });
  const user = Store.addUser({ name, role: 'owner', password, phone });
  Store.setCurrentUser(user);
  seedDemoData();
  Toast.success('Shop created! Welcome to DukaPOS 🎉');
  setTimeout(() => renderApp(), 400);
}

function handleLogin() {
  const userId = document.getElementById('l-user')?.value;
  const password = document.getElementById('l-password')?.value;
  const users = Store.getUsers();
  const user = users.find(u => u.id === userId);
  if (!user || user.password !== password) { Toast.error('Incorrect password'); return; }
  Store.setCurrentUser(user);
  Toast.success(`Welcome back, ${user.name}! 👋`);
  setTimeout(() => renderApp(), 300);
}

function switchToSetup() {
  document.getElementById('app').innerHTML = `
    <div class="auth-bg">
      <div class="auth-card">
        <div class="auth-logo"><div class="auth-logo-icon">🛒</div><div class="auth-logo-text">Duka<span>POS</span></div></div>
        <h2 class="auth-title">Add Cashier Account</h2>
        <p class="auth-subtitle">Add a new staff account to this shop</p>
        <div class="form-group"><label class="form-label">Full Name *</label><input class="form-control" id="c-name" placeholder="Cashier name" /></div>
        <div class="form-group"><label class="form-label">Role</label>
          <select class="form-control" id="c-role"><option value="cashier">Cashier</option><option value="manager">Manager</option></select>
        </div>
        <div class="form-group"><label class="form-label">Password *</label><input class="form-control" id="c-pw" type="password" /></div>
        <button class="btn btn-primary btn-lg btn-block" onclick="addCashier()">Add Account</button>
        <button class="btn btn-ghost btn-block mt-1" onclick="renderAuth()">← Back to login</button>
      </div>
    </div>
    <div id="toast-container" class="toast-container"></div>
  `;
}

function addCashier() {
  const name = document.getElementById('c-name')?.value.trim();
  const role = document.getElementById('c-role')?.value;
  const password = document.getElementById('c-pw')?.value;
  if (!name || !password) { Toast.error('Fill in all fields'); return; }
  Store.addUser({ name, role, password });
  Toast.success('Account added!');
  setTimeout(() => renderAuth(), 400);
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  Toast.init();
  const user = Store.getCurrentUser();
  if (user) renderApp();
  else renderAuth();
});
