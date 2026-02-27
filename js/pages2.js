// ===== EXPENSES PAGE =====
function renderExpenses(container) {
  const expenses = Store.getExpenses();
  const categories = ['Rent','Electricity','Water','Internet','Staff Wages','Transport','Supplies','Marketing','Maintenance','Other'];

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem">
      <div>
        <div style="font-size:0.8rem;color:var(--gray-500)">Track all shop expenses for accurate profit reporting</div>
      </div>
      <button class="btn btn-primary" onclick="Modal.show('expense-modal')">+ Add Expense</button>
    </div>
    ${renderExpenseStats(expenses)}
    <div class="card">
      <div class="card-header"><span class="card-title">📋 Expense History</span></div>
      <div class="table-wrap" id="expense-table"></div>
    </div>

    <!-- Expense Modal -->
    <div id="expense-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:440px">
        <div class="modal-header"><h3 class="modal-title">Add Expense</h3><button class="modal-close" onclick="Modal.hide('expense-modal')">✕</button></div>
        <div class="modal-body">
          <div class="form-group"><label class="form-label">Category</label>
            <select class="form-control" id="exp-cat">${categories.map(c=>`<option>${c}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">Description *</label><input class="form-control" id="exp-desc" placeholder="e.g. Monthly rent payment" /></div>
          <div class="form-group"><label class="form-label">Amount *</label><input class="form-control" id="exp-amt" type="number" placeholder="0" /></div>
          <div class="form-group"><label class="form-label">Date</label><input class="form-control" id="exp-date" type="date" value="${Utils.today()}" /></div>
          <div class="form-group"><label class="form-label">Receipt / Note</label><input class="form-control" id="exp-note" placeholder="Optional notes" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('expense-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="saveExpense()">Save Expense</button>
        </div>
      </div>
    </div>
  `;
  renderExpenseTable();
}

function renderExpenseStats(expenses) {
  const thisMonth = Utils.filterByPeriod(expenses, 'month', 'date');
  const today = Utils.filterByPeriod(expenses, 'today', 'date');
  const totalMonth = thisMonth.reduce((s,e)=>s+e.amount,0);
  const totalToday = today.reduce((s,e)=>s+e.amount,0);
  const byCat = {};
  thisMonth.forEach(e => { byCat[e.category] = (byCat[e.category]||0) + e.amount; });
  const topCat = Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0];

  return `<div class="stats-grid" style="margin-bottom:1rem">
    <div class="stat-card red"><div class="stat-icon red">💸</div><div class="stat-value">${Utils.fmt(totalToday)}</div><div class="stat-label">Today's Expenses</div></div>
    <div class="stat-card amber"><div class="stat-icon amber">📅</div><div class="stat-value">${Utils.fmt(totalMonth)}</div><div class="stat-label">This Month</div></div>
    <div class="stat-card indigo"><div class="stat-icon indigo">📊</div><div class="stat-value">${topCat?topCat[0]:'—'}</div><div class="stat-label">Top Category</div></div>
  </div>`;
}

function renderExpenseTable() {
  const expenses = Store.getExpenses().slice().reverse();
  const el = document.getElementById('expense-table');
  if (!el) return;
  if (expenses.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">💸</div><div class="empty-state-title">No expenses recorded</div><div class="empty-state-sub">Track rent, electricity, wages and more</div></div>`;
    return;
  }
  el.innerHTML = `<table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Action</th></tr></thead><tbody>
    ${expenses.map(e => `<tr>
      <td>${Utils.date(e.date)}</td>
      <td><span class="badge badge-indigo">${e.category}</span></td>
      <td>${e.description}${e.note?`<div style="font-size:0.72rem;color:var(--gray-400)">${e.note}</div>`:''}</td>
      <td style="font-weight:700;color:var(--red-500)">−${Utils.fmt(e.amount)}</td>
      <td><button class="btn btn-ghost btn-sm" onclick="deleteExpense('${e.id}')" style="color:var(--red-500)">🗑</button></td>
    </tr>`).join('')}
  </tbody></table>`;
}

function saveExpense() {
  const desc = document.getElementById('exp-desc')?.value.trim();
  const amt = parseFloat(document.getElementById('exp-amt')?.value);
  if (!desc || !amt || amt <= 0) { Toast.error('Fill in description and amount'); return; }
  Store.addExpense({
    category: document.getElementById('exp-cat')?.value,
    description: desc, amount: amt,
    date: new Date(document.getElementById('exp-date')?.value || Utils.today()).toISOString(),
    note: document.getElementById('exp-note')?.value.trim()
  });
  Toast.success('Expense recorded');
  Modal.hide('expense-modal');
  renderExpenseTable();
  const statsEl = document.querySelector('.stats-grid');
  if (statsEl) { const s = renderExpenseStats(Store.getExpenses()); statsEl.outerHTML = s; }
}

function deleteExpense(id) {
  Modal.confirm('Delete this expense?', () => {
    Store.deleteExpense(id);
    Toast.success('Expense deleted');
    renderExpenses(document.getElementById('page-content'));
  });
}

// ===== CUSTOMERS PAGE =====
function renderCustomers(container) {
  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem">
      <div><div style="font-size:0.8rem;color:var(--gray-500)">Manage customers and track credit/debt</div></div>
      <button class="btn btn-primary" onclick="openCustomerModal()">+ Add Customer</button>
    </div>
    ${renderCustomerStats()}
    <div class="card">
      <div class="card-header"><span class="card-title">👥 Customer List</span></div>
      <div class="table-wrap" id="customer-table"></div>
    </div>

    <!-- Customer Modal -->
    <div id="customer-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:440px">
        <div class="modal-header"><h3 class="modal-title" id="cust-modal-title">Add Customer</h3><button class="modal-close" onclick="Modal.hide('customer-modal')">✕</button></div>
        <div class="modal-body">
          <input type="hidden" id="cust-id" />
          <div class="form-group"><label class="form-label">Full Name *</label><input class="form-control" id="cust-name" placeholder="Customer name" /></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="cust-phone" placeholder="07XX XXX XXX" /></div>
          <div class="form-group"><label class="form-label">Notes</label><input class="form-control" id="cust-notes" placeholder="Any notes about this customer" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('customer-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="saveCustomer()">Save Customer</button>
        </div>
      </div>
    </div>

    <!-- Credit Modal -->
    <div id="credit-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:440px">
        <div class="modal-header"><h3 class="modal-title" id="credit-modal-title">Record Transaction</h3><button class="modal-close" onclick="Modal.hide('credit-modal')">✕</button></div>
        <div class="modal-body">
          <input type="hidden" id="credit-cust-id" />
          <div class="form-group"><label class="form-label">Transaction Type</label>
            <select class="form-control" id="credit-type">
              <option value="credit">Give Credit (Customer takes goods, pays later)</option>
              <option value="payment">Record Payment (Customer paying debt)</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">Amount *</label><input class="form-control" id="credit-amt" type="number" placeholder="0" /></div>
          <div class="form-group"><label class="form-label">Description</label><input class="form-control" id="credit-desc" placeholder="e.g. Sugar and bread on credit" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('credit-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="saveCreditEntry()">Save</button>
        </div>
      </div>
    </div>

    <!-- Ledger Modal -->
    <div id="ledger-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:500px">
        <div class="modal-header"><h3 class="modal-title" id="ledger-title">Transaction History</h3><button class="modal-close" onclick="Modal.hide('ledger-modal')">✕</button></div>
        <div class="modal-body p-0"><div id="ledger-content"></div></div>
        <div class="modal-footer"><button class="btn btn-ghost" onclick="Modal.hide('ledger-modal')">Close</button></div>
      </div>
    </div>
  `;
  renderCustomerTable();
}

function renderCustomerStats() {
  const customers = Store.getCustomers();
  const withDebt = customers.filter(c => c.creditBalance < 0);
  const totalDebt = withDebt.reduce((s,c)=>s+Math.abs(c.creditBalance),0);
  const totalCustomers = customers.length;
  return `<div class="stats-grid" style="margin-bottom:1rem">
    <div class="stat-card indigo"><div class="stat-icon indigo">👥</div><div class="stat-value">${totalCustomers}</div><div class="stat-label">Total Customers</div></div>
    <div class="stat-card red"><div class="stat-icon red">💳</div><div class="stat-value">${withDebt.length}</div><div class="stat-label">With Outstanding Debt</div></div>
    <div class="stat-card amber"><div class="stat-icon amber">💰</div><div class="stat-value">${Utils.fmt(totalDebt)}</div><div class="stat-label">Total Owed to Shop</div></div>
  </div>`;
}

function renderCustomerTable() {
  const customers = Store.getCustomers();
  const el = document.getElementById('customer-table');
  if (!el) return;
  if (customers.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-title">No customers yet</div><div class="empty-state-sub">Add customers to track credit and purchase history</div></div>`;
    return;
  }
  el.innerHTML = `<table><thead><tr><th>Customer</th><th>Phone</th><th>Credit Balance</th><th>Actions</th></tr></thead><tbody>
    ${customers.map(c => {
      const bal = c.creditBalance || 0;
      const balLabel = bal < 0 ? `<span class="credit-negative">Owes ${Utils.fmt(Math.abs(bal))}</span>` : bal > 0 ? `<span class="credit-positive">Credit ${Utils.fmt(bal)}</span>` : `<span style="color:var(--gray-400)">Settled</span>`;
      return `<tr>
        <td><div style="font-weight:600">${c.name}</div>${c.notes?`<div style="font-size:0.72rem;color:var(--gray-400)">${c.notes}</div>`:''}</td>
        <td>${c.phone||'-'}</td>
        <td>${balLabel}</td>
        <td>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" onclick="openCreditModal('${c.id}')">💳 Transaction</button>
            <button class="btn btn-ghost btn-sm" onclick="showLedger('${c.id}')">📋 History</button>
            <button class="btn btn-ghost btn-sm" onclick="openCustomerModal('${c.id}')">✏️</button>
          </div>
        </td>
      </tr>`;
    }).join('')}
  </tbody></table>`;
}

function openCustomerModal(id = null) {
  if (id) {
    const c = Store.getCustomers().find(cu=>cu.id===id);
    if (!c) return;
    document.getElementById('cust-modal-title').textContent = 'Edit Customer';
    document.getElementById('cust-id').value = c.id;
    document.getElementById('cust-name').value = c.name || '';
    document.getElementById('cust-phone').value = c.phone || '';
    document.getElementById('cust-notes').value = c.notes || '';
  } else {
    document.getElementById('cust-modal-title').textContent = 'Add Customer';
    ['cust-id','cust-name','cust-phone','cust-notes'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
  }
  Modal.show('customer-modal');
}

function saveCustomer() {
  const id = document.getElementById('cust-id')?.value;
  const name = document.getElementById('cust-name')?.value.trim();
  if (!name) { Toast.error('Name is required'); return; }
  const data = { name, phone: document.getElementById('cust-phone')?.value.trim(), notes: document.getElementById('cust-notes')?.value.trim() };
  if (id) Store.updateCustomer(id, data);
  else Store.addCustomer(data);
  Toast.success(id ? 'Customer updated' : 'Customer added');
  Modal.hide('customer-modal');
  renderCustomerTable();
}

function openCreditModal(customerId) {
  const c = Store.getCustomers().find(cu=>cu.id===customerId);
  if (!c) return;
  document.getElementById('credit-modal-title').textContent = `Transaction — ${c.name}`;
  document.getElementById('credit-cust-id').value = customerId;
  document.getElementById('credit-amt').value = '';
  document.getElementById('credit-desc').value = '';
  Modal.show('credit-modal');
}

function saveCreditEntry() {
  const customerId = document.getElementById('credit-cust-id')?.value;
  const type = document.getElementById('credit-type')?.value;
  const amt = parseFloat(document.getElementById('credit-amt')?.value);
  const desc = document.getElementById('credit-desc')?.value.trim();
  if (!amt || amt <= 0) { Toast.error('Enter a valid amount'); return; }
  // Credit = negative (owes us), payment = positive
  const amount = type === 'credit' ? -amt : amt;
  Store.addCreditEntry({ customerId, amount, type, description: desc || (type === 'credit' ? 'Goods on credit' : 'Payment received') });
  Toast.success(type === 'credit' ? 'Credit recorded' : 'Payment recorded');
  Modal.hide('credit-modal');
  renderCustomers(document.getElementById('page-content'));
}

function showLedger(customerId) {
  const c = Store.getCustomers().find(cu=>cu.id===customerId);
  if (!c) return;
  const ledger = Store.getCreditLedger().filter(e=>e.customerId===customerId).reverse();
  document.getElementById('ledger-title').textContent = `${c.name} — Transaction History`;
  const content = document.getElementById('ledger-content');
  if (ledger.length === 0) {
    content.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><div>No transactions yet</div></div>`;
  } else {
    content.innerHTML = `<table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Amount</th></tr></thead><tbody>
      ${ledger.map(e => `<tr>
        <td>${Utils.datetime(e.date)}</td>
        <td><span class="badge ${e.type==='credit'?'badge-red':'badge-green'}">${e.type==='credit'?'Credit':'Payment'}</span></td>
        <td>${e.description||'-'}</td>
        <td class="${e.amount<0?'credit-negative':'credit-positive'}">${e.amount<0?'-':'+'}${Utils.fmt(Math.abs(e.amount))}</td>
      </tr>`).join('')}
    </tbody></table>
    <div style="padding:0.75rem 1rem;border-top:1px solid var(--gray-100);display:flex;justify-content:space-between;font-weight:700">
      <span>Balance (${c.creditBalance<0?'Owes you':'Your credit'})</span>
      <span class="${c.creditBalance<0?'credit-negative':'credit-positive'}">${Utils.fmt(Math.abs(c.creditBalance||0))}</span>
    </div>`;
  }
  Modal.show('ledger-modal');
}

// ===== SUPPLIERS PAGE =====
function renderSuppliers(container) {
  container.innerHTML = `
    <div class="tabs" id="supplier-tabs">
      <button class="tab-btn active" onclick="supplierTab('suppliers',this)">🚚 Suppliers</button>
      <button class="tab-btn" onclick="supplierTab('orders',this)">📋 Purchase Orders</button>
    </div>
    <div id="supplier-tab-content"></div>
    <!-- Supplier Modal -->
    <div id="supplier-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:480px">
        <div class="modal-header"><h3 class="modal-title" id="sup-modal-title">Add Supplier</h3><button class="modal-close" onclick="Modal.hide('supplier-modal')">✕</button></div>
        <div class="modal-body">
          <input type="hidden" id="sup-id" />
          <div class="form-group"><label class="form-label">Business Name *</label><input class="form-control" id="sup-name" placeholder="e.g. Mukwano Industries" /></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Contact Person</label><input class="form-control" id="sup-contact" placeholder="Name" /></div>
            <div class="form-group"><label class="form-label">Phone *</label><input class="form-control" id="sup-phone" placeholder="07XX XXX XXX" /></div>
          </div>
          <div class="form-group"><label class="form-label">Products Supplied</label><input class="form-control" id="sup-products" placeholder="e.g. Sugar, Flour, Rice" /></div>
          <div class="form-group"><label class="form-label">Location / Address</label><input class="form-control" id="sup-location" placeholder="e.g. Kikuubo, Kampala" /></div>
          <div class="form-group"><label class="form-label">Notes</label><textarea class="form-control" id="sup-notes" rows="2" placeholder="Payment terms, delivery days, etc."></textarea></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('supplier-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="saveSupplier()">Save Supplier</button>
        </div>
      </div>
    </div>
    <!-- PO Modal -->
    <div id="po-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width:560px">
        <div class="modal-header"><h3 class="modal-title">Create Purchase Order</h3><button class="modal-close" onclick="Modal.hide('po-modal')">✕</button></div>
        <div class="modal-body">
          <div class="form-group"><label class="form-label">Supplier *</label>
            <select class="form-control" id="po-supplier">
              ${Store.getSuppliers().map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
            </select>
          </div>
          <div id="po-items-list">
            <div style="font-size:0.78rem;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:0.5rem">Items to Order</div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="addPOItem()" style="margin-bottom:0.75rem">+ Add Item</button>
          <div class="form-group"><label class="form-label">Expected Delivery Date</label><input class="form-control" id="po-date" type="date" value="${Utils.today()}" /></div>
          <div class="form-group"><label class="form-label">Notes</label><input class="form-control" id="po-notes" placeholder="Any special instructions" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.hide('po-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="savePurchaseOrder()">Create Order</button>
        </div>
      </div>
    </div>
  `;
  supplierTab('suppliers', container.querySelector('[onclick*="suppliers"]'));
}

let currentSupplierTab = 'suppliers';
function supplierTab(tab, el) {
  currentSupplierTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  el?.classList.add('active');
  const content = document.getElementById('supplier-tab-content');
  if (tab === 'suppliers') renderSuppliersContent(content);
  else renderPOContent(content);
}

function renderSuppliersContent(el) {
  const suppliers = Store.getSuppliers();
  const topBar = `<div style="display:flex;justify-content:flex-end;margin-bottom:1rem"><button class="btn btn-primary" onclick="openSupplierModal()">+ Add Supplier</button></div>`;
  if (suppliers.length === 0) {
    el.innerHTML = topBar + `<div class="empty-state"><div class="empty-state-icon">🚚</div><div class="empty-state-title">No suppliers yet</div><div class="empty-state-sub">Add your suppliers to create purchase orders</div></div>`;
    return;
  }
  el.innerHTML = topBar + `<div class="supplier-grid">${suppliers.map(s => `
    <div class="supplier-card">
      <div style="display:flex;justify-content:space-between;align-items:start">
        <div style="font-weight:700;font-size:0.95rem">${s.name}</div>
        <div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm btn-icon" onclick="openSupplierModal('${s.id}')">✏️</button>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="deleteSupplier('${s.id}')" style="color:var(--red-500)">🗑</button>
        </div>
      </div>
      <div style="font-size:0.8rem;color:var(--gray-500);margin-top:4px">📞 ${s.phone||'-'} ${s.contact?`· ${s.contact}`:''}</div>
      ${s.products?`<div style="font-size:0.8rem;color:var(--indigo-600);margin-top:4px">📦 ${s.products}</div>`:''}
      ${s.location?`<div style="font-size:0.78rem;color:var(--gray-400)">📍 ${s.location}</div>`:''}
      ${s.notes?`<div style="font-size:0.78rem;color:var(--gray-500);margin-top:4px;font-style:italic">${s.notes}</div>`:''}
      <button class="btn btn-outline btn-sm" style="margin-top:8px;width:100%" onclick="openPOForSupplier('${s.id}')">Create Order →</button>
    </div>`).join('')}</div>`;
}

function renderPOContent(el) {
  const orders = Store.getPurchaseOrders().slice().reverse();
  const topBar = `<div style="display:flex;justify-content:flex-end;margin-bottom:1rem"><button class="btn btn-primary" onclick="openPOForSupplier()">+ Create Order</button></div>`;
  if (orders.length === 0) {
    el.innerHTML = topBar + `<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-title">No purchase orders</div><div class="empty-state-sub">Create orders to track incoming stock</div></div>`;
    return;
  }
  el.innerHTML = topBar + `<div class="card"><div class="table-wrap"><table><thead><tr><th>PO Number</th><th>Supplier</th><th>Items</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
    ${orders.map(po => {
      const sup = Store.getSuppliers().find(s=>s.id===po.supplierId);
      const statusMap = { pending: 'badge-amber', received: 'badge-green', cancelled: 'badge-red' };
      return `<tr>
        <td style="font-weight:700;font-family:'Syne',sans-serif">${po.id}</td>
        <td>${sup?.name||'Unknown'}</td>
        <td>${(po.items||[]).length} items</td>
        <td>${Utils.date(po.expectedDate||po.createdAt)}</td>
        <td><span class="badge ${statusMap[po.status]||'badge-indigo'}">${po.status}</span></td>
        <td>
          ${po.status==='pending'?`<button class="btn btn-success btn-sm" onclick="markPOReceived('${po.id}')">✓ Received</button>`:''}
        </td>
      </tr>`;
    }).join('')}
  </tbody></table></div></div>`;
}

let poItems = [];
function openPOForSupplier(supplierId = null) {
  poItems = [];
  if (supplierId) document.getElementById('po-supplier').value = supplierId;
  document.getElementById('po-notes').value = '';
  renderPOItems();
  addPOItem();
  Modal.show('po-modal');
}

function addPOItem() {
  poItems.push({ productId: '', qty: 1, notes: '' });
  renderPOItems();
}

function renderPOItems() {
  const products = Store.getProducts();
  const list = document.getElementById('po-items-list');
  if (!list) return;
  const html = poItems.map((item, i) => `
    <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;align-items:center">
      <select class="form-control" style="flex:2" onchange="poItems[${i}].productId=this.value">
        <option value="">Select product</option>
        ${products.map(p=>`<option value="${p.id}"${p.id===item.productId?' selected':''}>${p.name} (${p.stock||0} in stock)</option>`).join('')}
      </select>
      <input class="form-control" style="width:80px" type="number" value="${item.qty}" min="1" placeholder="Qty" onchange="poItems[${i}].qty=parseInt(this.value)||1" />
      <button class="btn btn-ghost btn-icon btn-sm" onclick="poItems.splice(${i},1);renderPOItems()" style="color:var(--red-500)">×</button>
    </div>
  `).join('');
  list.innerHTML = `<div style="font-size:0.78rem;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:0.5rem">Items to Order</div>${html}`;
}

function openSupplierModal(id=null) {
  if(id) {
    const s=Store.getSuppliers().find(su=>su.id===id);
    if(!s) return;
    document.getElementById('sup-modal-title').textContent='Edit Supplier';
    document.getElementById('sup-id').value=s.id;
    document.getElementById('sup-name').value=s.name||'';
    document.getElementById('sup-contact').value=s.contact||'';
    document.getElementById('sup-phone').value=s.phone||'';
    document.getElementById('sup-products').value=s.products||'';
    document.getElementById('sup-location').value=s.location||'';
    document.getElementById('sup-notes').value=s.notes||'';
  } else {
    document.getElementById('sup-modal-title').textContent='Add Supplier';
    ['sup-id','sup-name','sup-contact','sup-phone','sup-products','sup-location','sup-notes'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  }
  Modal.show('supplier-modal');
}

function saveSupplier() {
  const id=document.getElementById('sup-id')?.value;
  const name=document.getElementById('sup-name')?.value.trim();
  const phone=document.getElementById('sup-phone')?.value.trim();
  if(!name||!phone){Toast.error('Name and phone are required');return;}
  const data={name,contact:document.getElementById('sup-contact')?.value.trim(),phone,products:document.getElementById('sup-products')?.value.trim(),location:document.getElementById('sup-location')?.value.trim(),notes:document.getElementById('sup-notes')?.value.trim()};
  if(id) Store.updateSupplier(id,data);
  else Store.addSupplier(data);
  Toast.success(id?'Supplier updated':'Supplier added');
  Modal.hide('supplier-modal');
  const content=document.getElementById('supplier-tab-content');
  if(content) renderSuppliersContent(content);
}

function deleteSupplier(id) {
  Modal.confirm('Delete this supplier?',()=>{ Store.deleteSupplier(id); Toast.success('Deleted'); const c=document.getElementById('supplier-tab-content'); if(c) renderSuppliersContent(c); });
}

function savePurchaseOrder() {
  const supplierId=document.getElementById('po-supplier')?.value;
  const validItems=poItems.filter(i=>i.productId);
  if(!supplierId){Toast.error('Select a supplier');return;}
  if(validItems.length===0){Toast.error('Add at least one item');return;}
  const po=Store.addPurchaseOrder({supplierId,items:validItems,expectedDate:new Date(document.getElementById('po-date')?.value||Utils.today()).toISOString(),notes:document.getElementById('po-notes')?.value.trim()});
  Toast.success(`Purchase Order ${po.id} created!`);
  Modal.hide('po-modal');
  const content=document.getElementById('supplier-tab-content');
  if(content) renderPOContent(content);
}

function markPOReceived(id) {
  Modal.confirm('Mark this order as received? Stock will be updated automatically.',()=>{
    Store.updatePO(id,{status:'received'});
    Toast.success('Order marked as received. Stock updated!');
    const content=document.getElementById('supplier-tab-content');
    if(content) renderPOContent(content);
  });
}

// ===== SETTINGS PAGE =====
function renderSettings(container) {
  const settings = Store.getSettings();
  const users = Store.getUsers();

  container.innerHTML = `
    <div style="max-width:640px">
      <!-- Plan Banner -->
      <div class="plan-banner mb-3">
        <div class="plan-banner-text">
          <div class="plan-banner-title">${settings.plan==='pro'?'⭐ You are on Pro Plan':'🆓 Free Plan'}</div>
          <div class="plan-banner-sub">${settings.plan==='pro'?'Unlimited products & features unlocked':'50 products max · Upgrade for unlimited access'}</div>
        </div>
        ${settings.plan!=='pro'?`<button class="btn btn-success" onclick="upgradePlan()">Upgrade to Pro ⭐</button>`:`<span style="color:var(--emerald-400);font-weight:700">✓ Active</span>`}
      </div>

      <div class="card mb-2">
        <div class="card-header"><span class="card-title">🏪 Shop Information</span></div>
        <div class="card-body">
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Shop Name</label><input class="form-control" id="set-shopname" value="${settings.shopName||''}" /></div>
            <div class="form-group"><label class="form-label">Owner Name</label><input class="form-control" id="set-owner" value="${settings.ownerName||''}" /></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="set-phone" value="${settings.phone||''}" /></div>
            <div class="form-group"><label class="form-label">Currency</label>
              <select class="form-control" id="set-currency">
                <option value="UGX"${settings.currency==='UGX'?' selected':''}>UGX — Uganda</option>
                <option value="KES"${settings.currency==='KES'?' selected':''}>KES — Kenya</option>
                <option value="TZS"${settings.currency==='TZS'?' selected':''}>TZS — Tanzania</option>
                <option value="RWF"${settings.currency==='RWF'?' selected':''}>RWF — Rwanda</option>
                <option value="USD"${settings.currency==='USD'?' selected':''}>USD — Dollar</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">Address</label><input class="form-control" id="set-address" value="${settings.address||''}" /></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Tax Rate (%)</label><input class="form-control" id="set-tax" type="number" value="${settings.taxRate||0}" /></div>
            <div class="form-group"><label class="form-label">Low Stock Alert Level</label><input class="form-control" id="set-lowstock" type="number" value="${settings.lowStockAlert||5}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Receipt Footer Message</label><input class="form-control" id="set-receipt" value="${settings.receiptMessage||'Thank you for shopping with us!'}" /></div>
          <button class="btn btn-primary" onclick="saveSettings()">Save Changes</button>
        </div>
      </div>

      <div class="card mb-2">
        <div class="card-header"><span class="card-title">👤 Staff Accounts</span><button class="btn btn-outline btn-sm" onclick="switchToSetup()">+ Add Cashier</button></div>
        <div class="table-wrap">
          <table><thead><tr><th>Name</th><th>Role</th><th>Joined</th></tr></thead><tbody>
            ${users.map(u=>`<tr><td style="font-weight:600">${u.name}</td><td><span class="badge badge-indigo">${u.role||'cashier'}</span></td><td>${Utils.date(u.createdAt)}</td></tr>`).join('')}
          </tbody></table>
        </div>
      </div>

      <div class="card mb-2">
        <div class="card-header"><span class="card-title">🔧 Data Management</span></div>
        <div class="card-body">
          <div class="settings-row">
            <div><div class="settings-label">Export All Data</div><div class="settings-sub">Download a backup of all your shop data</div></div>
            <button class="btn btn-ghost btn-sm" onclick="exportData()">📥 Export JSON</button>
          </div>
          <div class="settings-row">
            <div><div class="settings-label">Clear All Sales Data</div><div class="settings-sub">Permanently delete all transaction history</div></div>
            <button class="btn btn-ghost btn-sm" onclick="clearSales()" style="color:var(--amber-500)">⚠ Clear Sales</button>
          </div>
          <div class="settings-row">
            <div><div class="settings-label" style="color:var(--red-500)">Factory Reset</div><div class="settings-sub">Delete ALL data and start fresh</div></div>
            <button class="btn btn-ghost btn-sm" onclick="factoryReset()" style="color:var(--red-500)">🗑 Reset Everything</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><span class="card-title">ℹ About DukaPOS</span></div>
        <div class="card-body">
          <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1rem">
            <div style="width:48px;height:48px;background:linear-gradient(135deg,var(--indigo-600),var(--emerald-500));border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.5rem">🛒</div>
            <div><div style="font-weight:800;font-size:1.1rem;font-family:'Syne',sans-serif">DukaPOS v2.0</div><div style="font-size:0.82rem;color:var(--gray-500)">Professional Point of Sale for African Shops</div></div>
          </div>
          <div style="font-size:0.82rem;color:var(--gray-600);line-height:1.6">
            Built with ❤ by <strong>SEMATECH DEVELOPERS</strong><br/>
            All data is stored locally on your device — no internet required, no monthly fees on the free plan.<br/>
            <span style="color:var(--indigo-600)">Pro Plan: UGX 50,000/month or UGX 300,000/year</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function saveSettings() {
  const settings = Store.getSettings();
  Store.saveSettings({
    ...settings,
    shopName: document.getElementById('set-shopname')?.value.trim(),
    ownerName: document.getElementById('set-owner')?.value.trim(),
    phone: document.getElementById('set-phone')?.value.trim(),
    currency: document.getElementById('set-currency')?.value,
    address: document.getElementById('set-address')?.value.trim(),
    taxRate: parseFloat(document.getElementById('set-tax')?.value)||0,
    lowStockAlert: parseInt(document.getElementById('set-lowstock')?.value)||5,
    receiptMessage: document.getElementById('set-receipt')?.value.trim()
  });
  Toast.success('Settings saved!');
  renderApp(); // refresh sidebar
}

function upgradePlan() {
  Modal.confirm('Upgrade to Pro Plan?\n\nUGX 50,000/month or UGX 300,000/year\nUnlimited products, priority support, advanced reports.\n\nDEMO: Click OK to simulate upgrade.', () => {
    const s = Store.getSettings();
    s.plan = 'pro';
    Store.saveSettings(s);
    Toast.success('Upgraded to Pro Plan! 🎉');
    renderSettings(document.getElementById('page-content'));
    renderApp();
  });
}

function exportData() {
  const data = {
    settings: Store.getSettings(), products: Store.getProducts(),
    sales: Store.getSales(), expenses: Store.getExpenses(),
    customers: Store.getCustomers(), suppliers: Store.getSuppliers(),
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `dukapos-backup-${Utils.today()}.json`;
  a.click(); URL.revokeObjectURL(url);
  Toast.success('Data exported!');
}

function clearSales() {
  Modal.confirm('Delete all sales history? This cannot be undone.', () => {
    Store.saveSales([]);
    Toast.success('Sales history cleared');
  });
}

function factoryReset() {
  const input = prompt('Type RESET to confirm factory reset:');
  if (input === 'RESET') {
    ['settings','users','currentUser','products','sales','expenses','customers','creditLedger','suppliers','purchaseOrders'].forEach(k => DB.remove(k));
    Toast.success('Reset complete. Reloading...');
    setTimeout(() => window.location.reload(), 1000);
  }
}

// ===== END OF DAY REPORT =====
function renderEOD(container) {
  const sales = Utils.filterByPeriod(Store.getSales(), 'today');
  const expenses = Utils.filterByPeriod(Store.getExpenses(), 'today', 'date');
  const revenue = sales.reduce((s,sale)=>s+sale.total,0);
  const profit = sales.reduce((s,sale)=>s+sale.profit,0);
  const totalExpenses = expenses.reduce((s,e)=>s+e.amount,0);
  const netProfit = profit - totalExpenses;
  const settings = Store.getSettings();
  const user = Store.getCurrentUser();

  const payBreakdown = {};
  sales.forEach(s => {
    const m = s.paymentMethod||'cash';
    payBreakdown[m] = (payBreakdown[m]||0) + s.total;
  });
  const payNames = { cash: '💵 Cash', mtn_momo: '📱 MTN MoMo', airtel: '📲 Airtel Money', card: '💳 Card' };

  container.innerHTML = `
    <div style="max-width:720px">
      <div class="alert alert-info mb-2">
        <span class="alert-icon">🌙</span>
        <div>This is your end-of-day summary for <strong>${Utils.date(new Date().toISOString())}</strong>. Print or screenshot to keep a physical record.</div>
      </div>

      <div id="eod-printable">
        <div style="text-align:center;padding:1rem;border-bottom:2px dashed var(--gray-200);margin-bottom:1.5rem">
          <div style="font-family:'Syne',sans-serif;font-size:1.4rem;font-weight:800">${settings.shopName}</div>
          <div style="color:var(--gray-500);font-size:0.85rem">${settings.address||''} ${settings.phone?`· ${settings.phone}`:''}</div>
          <div style="color:var(--indigo-600);font-weight:700;margin-top:4px">END OF DAY REPORT — ${Utils.date(new Date().toISOString())}</div>
          <div style="font-size:0.8rem;color:var(--gray-500)">Prepared by: ${user?.name||'Cashier'}</div>
        </div>

        <div class="stats-grid mb-2">
          <div class="stat-card indigo"><div class="stat-icon indigo">💰</div><div class="stat-value">${Utils.fmt(revenue)}</div><div class="stat-label">Total Revenue</div></div>
          <div class="stat-card emerald"><div class="stat-icon emerald">📈</div><div class="stat-value">${Utils.fmt(profit)}</div><div class="stat-label">Gross Profit</div></div>
          <div class="stat-card amber"><div class="stat-icon amber">🧾</div><div class="stat-value">${sales.length}</div><div class="stat-label">Transactions</div></div>
          <div class="stat-card ${netProfit>=0?'emerald':'red'}"><div class="stat-icon ${netProfit>=0?'emerald':'red'}">${netProfit>=0?'🏆':'📉'}</div><div class="stat-value">${Utils.fmt(Math.abs(netProfit))}</div><div class="stat-label">Net Profit</div></div>
        </div>

        <div class="card mb-2">
          <div class="card-header"><span class="card-title">💳 Payment Collection Summary</span></div>
          <div class="card-body" style="padding:0">
            ${Object.keys(payBreakdown).length===0?'<div class="empty-state" style="padding:1.5rem">No sales today</div>':
              `<table><thead><tr><th>Method</th><th class="text-right">Amount to Reconcile</th></tr></thead><tbody>
              ${Object.entries(payBreakdown).map(([m,v])=>`<tr><td>${payNames[m]||m}</td><td class="text-right" style="font-weight:700;font-size:1rem;font-family:'Syne',sans-serif">${Utils.fmt(v)}</td></tr>`).join('')}
              <tr style="background:var(--indigo-50)"><td style="font-weight:700">TOTAL COLLECTED</td><td class="text-right" style="font-weight:800;font-size:1.1rem;font-family:'Syne',sans-serif;color:var(--indigo-700)">${Utils.fmt(revenue)}</td></tr>
              </tbody></table>`}
          </div>
        </div>

        <div class="card mb-2">
          <div class="card-header"><span class="card-title">📋 Profit & Loss</span></div>
          <div class="card-body" style="padding:0.5rem">
            <div class="pl-row"><span>Gross Revenue</span><span style="font-weight:700">${Utils.fmt(revenue)}</span></div>
            <div class="pl-row"><span>Cost of Goods</span><span style="color:var(--red-500)">−${Utils.fmt(revenue-profit)}</span></div>
            <div class="pl-row"><span style="font-weight:700">Gross Profit</span><span style="color:var(--emerald-600);font-weight:700">${Utils.fmt(profit)}</span></div>
            <div class="pl-row"><span>Total Expenses</span><span style="color:var(--red-500)">−${Utils.fmt(totalExpenses)}</span></div>
            <div class="pl-row net"><span>NET PROFIT</span><span style="color:${netProfit>=0?'var(--emerald-400)':'#f87171'}">${netProfit>=0?'+':''}${Utils.fmt(netProfit)}</span></div>
          </div>
        </div>

        <div style="text-align:center;padding:1rem;color:var(--gray-400);font-size:0.75rem;border-top:1px dashed var(--gray-200)">
          Generated by DukaPOS · SEMATECH DEVELOPERS · ${Utils.datetime(new Date().toISOString())}
        </div>
      </div>

      <div style="display:flex;gap:0.75rem;margin-top:1rem">
        <button class="btn btn-primary" onclick="window.print()">🖨 Print Report</button>
        <button class="btn btn-ghost" onclick="Router.navigate('pos')">Start New Day →</button>
      </div>
    </div>
  `;
}
