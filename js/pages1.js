// ===== PRODUCTS PAGE =====
function renderProducts(container) {
  const settings = Store.getSettings();
  const products = Store.getProducts();
  const isPro = settings.plan === 'pro';
  const canAdd = isPro || products.length < 50;

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem">
      <div>
        <div style="font-size:0.8rem;color:var(--gray-500)">${products.length} products${!isPro?` (${50-products.length} free slots remaining)`:''}</div>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <input class="form-control" id="prod-search" placeholder="🔍 Search products…" oninput="renderProductsTable()" style="width:200px" />
        ${canAdd ? `<button class="btn btn-primary" onclick="openProductModal()">+ Add Product</button>` :
          `<button class="btn btn-warning" onclick="Router.navigate('settings')">⭐ Upgrade to Add More</button>`}
      </div>
    </div>
    <div class="card">
      <div class="table-wrap" id="products-table"></div>
    </div>
    <!-- Product Modal -->
    <div id="product-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:620px">
        <div class="modal-header">
          <h3 class="modal-title" id="prod-modal-title">Add Product</h3>
          <button class="modal-close" onclick="Modal.hide('product-modal')">✕</button>
        </div>
        <div class="modal-body">
          <input type="hidden" id="prod-id" />
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Product Name *</label><input class="form-control" id="prod-name" placeholder="e.g. Bread White" /></div>
            <div class="form-group"><label class="form-label">Category</label>
              <select class="form-control" id="prod-cat">
                <option>Food</option><option>Drinks</option><option>Bakery</option><option>Dairy</option>
                <option>Grains</option><option>Electronics</option><option>Clothing</option><option>Household</option>
                <option>Health</option><option>Beauty</option><option>Stationery</option><option>Other</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Buy Price (Cost) *</label>
              <input class="form-control" id="prod-buy" type="number" placeholder="0" oninput="updateProfitIndicator()" />
            </div>
            <div class="form-group">
              <label class="form-label">Sell Price *</label>
              <input class="form-control" id="prod-sell" type="number" placeholder="0" oninput="updateProfitIndicator()" />
            </div>
          </div>
          <div id="profit-indicator-wrap" style="margin-bottom:1rem;padding:0.75rem;background:var(--gray-50);border-radius:8px;display:none">
            <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;margin-bottom:4px">
              <span>Profit Margin</span><span id="profit-pct">0%</span>
            </div>
            <div class="profit-indicator"><div class="profit-bar" id="profit-bar" style="width:0%;background:var(--emerald-500)"></div></div>
            <div style="font-size:0.75rem;color:var(--gray-500);margin-top:4px" id="profit-hint"></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Stock Quantity</label><input class="form-control" id="prod-stock" type="number" placeholder="0" /></div>
            <div class="form-group"><label class="form-label">Min Stock Alert</label><input class="form-control" id="prod-minstock" type="number" placeholder="5" /></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Unit</label>
              <select class="form-control" id="prod-unit">
                <option value="piece">Piece</option><option value="kg">Kg</option><option value="g">Gram</option>
                <option value="litre">Litre</option><option value="ml">ml</option><option value="pack">Pack</option>
                <option value="box">Box</option><option value="bottle">Bottle</option><option value="bag">Bag</option>
                <option value="loaf">Loaf</option><option value="dozen">Dozen</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Barcode</label>
              <div style="display:flex;gap:0.4rem">
                <input class="form-control" id="prod-barcode" placeholder="Barcode" />
                <button class="btn btn-ghost btn-sm" onclick="document.getElementById('prod-barcode').value=Utils.generateBarcode()" title="Generate">⚡</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('product-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="saveProduct()">Save Product</button>
        </div>
      </div>
    </div>
  `;
  renderProductsTable();
}

function renderProductsTable() {
  const query = document.getElementById('prod-search')?.value.toLowerCase() || '';
  const products = Store.getProducts().filter(p => !query || p.name.toLowerCase().includes(query) || (p.barcode||'').includes(query));
  const el = document.getElementById('products-table');
  if (!el) return;
  if (products.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📦</div><div class="empty-state-title">${query?'No products found':'No products yet'}</div><div class="empty-state-sub">${query?'Try different search':'Click "Add Product" to get started'}</div></div>`;
    return;
  }
  el.innerHTML = `<table><thead><tr>
    <th>Product</th><th>Category</th><th>Buy Price</th><th>Sell Price</th><th>Margin</th><th>Stock</th><th>Status</th><th>Actions</th>
  </tr></thead><tbody>
  ${products.map(p => {
    const margin = Utils.profitMargin(p.buyPrice, p.sellPrice);
    const status = Utils.stockStatus(p.stock, p.minStock);
    const statusMap = { green: ['badge-green','In Stock'], amber: ['badge-amber','Low Stock'], red: ['badge-red','Out of Stock'] };
    const [badgeClass, label] = statusMap[status];
    const marginColor = margin >= 20 ? 'var(--emerald-600)' : margin >= 10 ? 'var(--amber-500)' : 'var(--red-500)';
    return `<tr>
      <td><div style="font-weight:600">${Utils.categoryEmoji(p.category)} ${p.name}</div><div style="font-size:0.72rem;color:var(--gray-400)">${p.barcode||'No barcode'} · ${p.unit||'piece'}</div></td>
      <td><span class="badge badge-indigo">${p.category||'-'}</span></td>
      <td>${Utils.fmt(p.buyPrice)}</td>
      <td style="font-weight:700">${Utils.fmt(p.sellPrice)}</td>
      <td style="color:${marginColor};font-weight:700">${margin.toFixed(1)}%</td>
      <td style="font-weight:700">${p.stock||0}</td>
      <td><span class="badge ${badgeClass}">● ${label}</span></td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm" onclick="openProductModal('${p.id}')">✏️ Edit</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteProduct('${p.id}')" style="color:var(--red-500)">🗑</button>
        </div>
      </td>
    </tr>`;
  }).join('')}
  </tbody></table>`;
}

function updateProfitIndicator() {
  const buy = parseFloat(document.getElementById('prod-buy')?.value) || 0;
  const sell = parseFloat(document.getElementById('prod-sell')?.value) || 0;
  const wrap = document.getElementById('profit-indicator-wrap');
  if (!wrap) return;
  if (!buy || !sell) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'block';
  const margin = Utils.profitMargin(buy, sell);
  const color = margin >= 25 ? 'var(--emerald-500)' : margin >= 10 ? 'var(--amber-500)' : 'var(--red-500)';
  const hint = margin >= 25 ? '✓ Good margin' : margin >= 10 ? '⚠ Low margin' : '✕ Selling at loss or break-even';
  document.getElementById('profit-pct').textContent = margin.toFixed(1) + '%';
  document.getElementById('profit-pct').style.color = color;
  document.getElementById('profit-bar').style.width = Math.min(100, Math.max(0, margin)) + '%';
  document.getElementById('profit-bar').style.background = color;
  document.getElementById('profit-hint').textContent = hint;
}

function openProductModal(id = null) {
  const modal = document.getElementById('product-modal');
  const title = document.getElementById('prod-modal-title');
  const wrap = document.getElementById('profit-indicator-wrap');
  if (wrap) wrap.style.display = 'none';

  if (id) {
    const p = Store.getProducts().find(pr => pr.id === id);
    if (!p) return;
    title.textContent = 'Edit Product';
    document.getElementById('prod-id').value = p.id;
    document.getElementById('prod-name').value = p.name || '';
    document.getElementById('prod-cat').value = p.category || 'Food';
    document.getElementById('prod-buy').value = p.buyPrice || '';
    document.getElementById('prod-sell').value = p.sellPrice || '';
    document.getElementById('prod-stock').value = p.stock || 0;
    document.getElementById('prod-minstock').value = p.minStock || 5;
    document.getElementById('prod-unit').value = p.unit || 'piece';
    document.getElementById('prod-barcode').value = p.barcode || '';
    setTimeout(updateProfitIndicator, 50);
  } else {
    title.textContent = 'Add Product';
    ['prod-id','prod-name','prod-buy','prod-sell','prod-stock','prod-minstock','prod-barcode'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
    document.getElementById('prod-cat').value = 'Food';
    document.getElementById('prod-unit').value = 'piece';
    document.getElementById('prod-stock').value = 0;
    document.getElementById('prod-minstock').value = 5;
  }
  Modal.show('product-modal');
}

function saveProduct() {
  const id = document.getElementById('prod-id')?.value;
  const name = document.getElementById('prod-name')?.value.trim();
  const buyPrice = parseFloat(document.getElementById('prod-buy')?.value) || 0;
  const sellPrice = parseFloat(document.getElementById('prod-sell')?.value) || 0;
  if (!name) { Toast.error('Product name is required'); return; }
  if (!buyPrice || !sellPrice) { Toast.error('Enter buy and sell prices'); return; }

  const data = {
    name, category: document.getElementById('prod-cat')?.value,
    buyPrice, sellPrice,
    stock: parseInt(document.getElementById('prod-stock')?.value) || 0,
    minStock: parseInt(document.getElementById('prod-minstock')?.value) || 5,
    unit: document.getElementById('prod-unit')?.value,
    barcode: document.getElementById('prod-barcode')?.value.trim()
  };

  if (id) { Store.updateProduct(id, data); Toast.success('Product updated!'); }
  else {
    const result = Store.addProduct(data);
    if (!result) { Toast.error('Free plan limit reached. Upgrade to add more products.'); return; }
    Toast.success('Product added!');
  }
  Modal.hide('product-modal');
  renderProductsTable();
}

function deleteProduct(id) {
  Modal.confirm('Delete this product? This cannot be undone.', () => {
    Store.deleteProduct(id);
    Toast.success('Product deleted');
    renderProductsTable();
  });
}

// ===== REPORTS PAGE =====
let reportPeriod = 'today';

function renderReports(container) {
  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem;flex-wrap:wrap;gap:0.5rem">
      <h2 style="font-size:1.1rem">Analytics Overview</h2>
      <div style="display:flex;gap:0.4rem">
        ${['today','week','month','all'].map(p => `<button class="btn btn-sm${reportPeriod===p?' btn-primary':' btn-ghost'}" onclick="setReportPeriod('${p}',this)">${p==='today'?'Today':p==='week'?'7 Days':p==='month'?'This Month':'All Time'}</button>`).join('')}
      </div>
    </div>
    <div id="report-body"></div>
  `;
  renderReportBody();
}

function setReportPeriod(period, el) {
  reportPeriod = period;
  document.querySelectorAll('[onclick*="setReportPeriod"]').forEach(b => { b.className = b.className.replace('btn-primary','btn-ghost'); });
  el.className = el.className.replace('btn-ghost','btn-primary');
  renderReportBody();
}

function renderReportBody() {
  const sales = Store.getSales();
  const expenses = Store.getExpenses();
  const analytics = Utils.salesAnalytics(sales, reportPeriod);
  const filteredExpenses = Utils.filterByPeriod(expenses, reportPeriod, 'date');
  const totalExpenses = filteredExpenses.reduce((s,e)=>s+e.amount,0);
  const netProfit = analytics.grossProfit - totalExpenses;
  const settings = Store.getSettings();

  const el = document.getElementById('report-body');
  if (!el) return;

  const maxBar = Math.max(...analytics.last7.map(d=>d.value), 1);

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card indigo">
        <div class="stat-icon indigo">💰</div>
        <div class="stat-value">${Utils.fmt(analytics.revenue)}</div>
        <div class="stat-label">Total Revenue</div>
      </div>
      <div class="stat-card emerald">
        <div class="stat-icon emerald">📈</div>
        <div class="stat-value">${Utils.fmt(analytics.grossProfit)}</div>
        <div class="stat-label">Gross Profit</div>
      </div>
      <div class="stat-card amber">
        <div class="stat-icon amber">🧾</div>
        <div class="stat-value">${analytics.count}</div>
        <div class="stat-label">Transactions</div>
      </div>
      <div class="stat-card red">
        <div class="stat-icon red">📦</div>
        <div class="stat-value">${analytics.itemsSold}</div>
        <div class="stat-label">Items Sold</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem">
      <!-- 7-Day Chart -->
      <div class="card">
        <div class="card-header"><span class="card-title">📊 Daily Sales (Last 7 Days)</span></div>
        <div class="card-body">
          <div class="bar-chart">
            ${analytics.last7.map(d => `
              <div class="bar-group">
                <div class="bar-value">${d.value>0?Math.round(d.value/1000)+'K':''}</div>
                <div class="bar-wrap"><div class="bar" style="height:${maxBar>0?(d.value/maxBar*100):0}%;min-height:4px" title="${Utils.fmt(d.value)}"></div></div>
                <div class="bar-label">${d.label}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Top Products -->
      <div class="card">
        <div class="card-header"><span class="card-title">🏆 Top Products</span></div>
        <div class="card-body" style="padding:0">
          ${analytics.topProducts.length === 0 ? '<div class="empty-state" style="padding:1.5rem"><div class="empty-state-icon">📊</div><div>No sales yet</div></div>' :
            `<table><thead><tr><th>Product</th><th>Qty</th><th>Revenue</th></tr></thead><tbody>
            ${analytics.topProducts.map((p,i) => `<tr><td>${['🥇','🥈','🥉','4️⃣','5️⃣'][i]} ${p.name}</td><td>${p.qty}</td><td style="font-weight:700;color:var(--indigo-700)">${Utils.fmt(p.revenue)}</td></tr>`).join('')}
            </tbody></table>`}
        </div>
      </div>
    </div>

    <!-- P&L Summary -->
    <div class="card mb-2">
      <div class="card-header"><span class="card-title">📋 Profit & Loss Statement</span></div>
      <div class="card-body" style="padding:0.75rem">
        <div class="pl-row section"><span>INCOME</span><span></span></div>
        <div class="pl-row"><span>Gross Revenue</span><span style="font-weight:700">${Utils.fmt(analytics.revenue)}</span></div>
        <div class="pl-row"><span>Cost of Goods Sold</span><span style="color:var(--red-500)">−${Utils.fmt(analytics.revenue - analytics.grossProfit)}</span></div>
        <div class="pl-row"><span style="font-weight:700">Gross Profit</span><span style="color:var(--emerald-600);font-weight:700">${Utils.fmt(analytics.grossProfit)}</span></div>
        <div class="pl-row section" style="margin-top:8px"><span>EXPENSES</span><span></span></div>
        ${filteredExpenses.length === 0 ? `<div class="pl-row"><span style="color:var(--gray-400)">No expenses recorded</span><span>UGX 0</span></div>` :
          filteredExpenses.map(e => `<div class="pl-row"><span>${e.category}: ${e.description}</span><span style="color:var(--red-500)">−${Utils.fmt(e.amount)}</span></div>`).join('')}
        <div class="pl-row"><span style="font-weight:700">Total Expenses</span><span style="color:var(--red-500);font-weight:700">−${Utils.fmt(totalExpenses)}</span></div>
        <div class="pl-row net"><span>NET PROFIT / LOSS</span><span style="color:${netProfit>=0?'var(--emerald-400)':'#f87171'}">${netProfit>=0?'+':''}${Utils.fmt(netProfit)}</span></div>
      </div>
    </div>

    <!-- Payment Methods Breakdown -->
    <div class="card">
      <div class="card-header"><span class="card-title">💳 Payment Methods Breakdown</span></div>
      <div class="card-body" style="padding:0">
        ${renderPaymentBreakdown(sales, reportPeriod)}
      </div>
    </div>
  `;
}

function renderPaymentBreakdown(allSales, period) {
  const sales = Utils.filterByPeriod(allSales, period);
  const methods = {};
  sales.forEach(s => {
    const m = s.paymentMethod || 'cash';
    if (!methods[m]) methods[m] = { count: 0, total: 0 };
    methods[m].count++; methods[m].total += s.total;
  });
  const total = Object.values(methods).reduce((s,m)=>s+m.total, 0);
  const payNames = { cash: '💵 Cash', mtn_momo: '📱 MTN MoMo', airtel: '📲 Airtel Money', card: '💳 Card' };
  if (Object.keys(methods).length === 0) return '<div class="empty-state" style="padding:1.5rem"><div>No sales yet</div></div>';
  return `<table><thead><tr><th>Method</th><th>Transactions</th><th>Amount</th><th>Share</th></tr></thead><tbody>
    ${Object.entries(methods).map(([m,d]) => `<tr>
      <td>${payNames[m]||m}</td><td>${d.count}</td>
      <td style="font-weight:700">${Utils.fmt(d.total)}</td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <div style="flex:1;height:6px;background:var(--gray-100);border-radius:3px"><div style="height:100%;background:var(--indigo-500);border-radius:3px;width:${total?((d.total/total)*100).toFixed(0):0}%"></div></div>
          <span style="font-size:0.75rem;font-weight:700;color:var(--gray-600)">${total?((d.total/total)*100).toFixed(0):0}%</span>
        </div>
      </td>
    </tr>`).join('')}
  </tbody></table>`;
}

// ===== STOCK PAGE =====
function renderStock(container) {
  const products = Store.getProducts();
  const outOfStock = products.filter(p => !p.stock || p.stock <= 0);
  const lowStock = products.filter(p => p.stock > 0 && p.stock <= (p.minStock || 5));
  const sorted = [...products].sort((a, b) => (a.stock || 0) - (b.stock || 0));

  container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:1.25rem">
      <div class="stat-card red"><div class="stat-icon red">❌</div><div class="stat-value">${outOfStock.length}</div><div class="stat-label">Out of Stock</div></div>
      <div class="stat-card amber"><div class="stat-icon amber">⚠️</div><div class="stat-value">${lowStock.length}</div><div class="stat-label">Low Stock</div></div>
      <div class="stat-card emerald"><div class="stat-icon emerald">✅</div><div class="stat-value">${products.filter(p=>p.stock>(p.minStock||5)).length}</div><div class="stat-label">Well Stocked</div></div>
    </div>

    ${outOfStock.length > 0 ? `
    <div class="alert alert-danger mb-2">
      <span class="alert-icon">⛔</span>
      <div><strong>${outOfStock.length} product${outOfStock.length!==1?'s':''} are out of stock</strong> and cannot be sold. Restock immediately.</div>
    </div>` : ''}

    ${lowStock.length > 0 ? `
    <div class="alert alert-warning mb-2">
      <span class="alert-icon">⚠️</span>
      <div><strong>${lowStock.length} product${lowStock.length!==1?'s':''} are running low.</strong> Consider restocking soon.</div>
    </div>` : ''}

    <div class="card">
      <div class="card-header">
        <span class="card-title">📦 Full Inventory (sorted by stock level)</span>
        <button class="btn btn-primary btn-sm" onclick="openRestockAll()">Restock All Low →</button>
      </div>
      <div class="table-wrap">
        <table><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Min Level</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${sorted.map(p => {
            const status = Utils.stockStatus(p.stock, p.minStock);
            const statusMap = { green: ['badge-green','✅ Good'], amber: ['badge-amber','⚠ Low'], red: ['badge-red','❌ Out'] };
            const [bc, label] = statusMap[status];
            return `<tr>
              <td style="font-weight:600">${Utils.categoryEmoji(p.category)} ${p.name}</td>
              <td>${p.category||'-'}</td>
              <td style="font-weight:800;font-family:'Syne',sans-serif;color:${status==='red'?'var(--red-500)':status==='amber'?'var(--amber-500)':'var(--gray-800)'}">${p.stock||0} ${p.unit||'pcs'}</td>
              <td style="color:var(--gray-500)">${p.minStock||5}</td>
              <td><span class="badge ${bc}">${label}</span></td>
              <td><button class="btn btn-ghost btn-sm" onclick="restockProduct('${p.id}')">➕ Restock</button></td>
            </tr>`;
          }).join('')}
        </tbody></table>
      </div>
    </div>

    <!-- Restock Modal -->
    <div id="restock-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:400px">
        <div class="modal-header"><h3 class="modal-title">Restock Product</h3><button class="modal-close" onclick="Modal.hide('restock-modal')">✕</button></div>
        <div class="modal-body">
          <p style="color:var(--gray-600);margin-bottom:1rem" id="restock-product-name"></p>
          <div class="form-group"><label class="form-label">Quantity to Add</label><input class="form-control" id="restock-qty" type="number" placeholder="Enter quantity" min="1" /></div>
          <div class="form-group"><label class="form-label">Note (optional)</label><input class="form-control" id="restock-note" placeholder="e.g. Bought from supplier" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('restock-modal')">Cancel</button>
          <button class="btn btn-success" onclick="confirmRestock()">Add Stock ✓</button>
        </div>
      </div>
    </div>
  `;
}

let restockProductId = null;
function restockProduct(id) {
  const p = Store.getProducts().find(pr=>pr.id===id);
  if (!p) return;
  restockProductId = id;
  document.getElementById('restock-product-name').textContent = `Adding stock to: ${p.name} (current: ${p.stock||0} ${p.unit||'pcs'})`;
  document.getElementById('restock-qty').value = '';
  document.getElementById('restock-note').value = '';
  Modal.show('restock-modal');
}

function confirmRestock() {
  const qty = parseInt(document.getElementById('restock-qty')?.value) || 0;
  if (!qty || qty <= 0) { Toast.error('Enter a valid quantity'); return; }
  const p = Store.getProducts().find(pr=>pr.id===restockProductId);
  if (!p) return;
  Store.updateProduct(restockProductId, { stock: (p.stock || 0) + qty });
  Toast.success(`Added ${qty} units to ${p.name}`);
  Modal.hide('restock-modal');
  renderStock(document.getElementById('page-content'));
}

function openRestockAll() {
  const products = Store.getProducts();
  const lowItems = products.filter(p => Utils.stockStatus(p.stock, p.minStock) !== 'green');
  if (lowItems.length === 0) { Toast.success('All products are well stocked!'); return; }
  Toast.warning(`${lowItems.length} items need restocking. Editing each one individually.`);
  restockProduct(lowItems[0].id);
}
