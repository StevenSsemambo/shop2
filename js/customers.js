// ============================================
//  DukaPOS — Customers Module
// ============================================

const Customers = {
  render() {
    const customers = DB.getCustomers();
    const tbody = document.getElementById('customers-tbody');

    if (!customers.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted)">No customers yet. Add your first customer!</td></tr>`;
      return;
    }

    tbody.innerHTML = customers.map(c => {
      const totalSpent = c.totalSpent || 0;
      const creditBalance = c.creditBalance || 0;
      return `<tr>
        <td><strong>${c.name}</strong>${c.notes ? `<br><small style="color:var(--text-muted)">${c.notes}</small>` : ''}</td>
        <td>${c.phone || '—'}</td>
        <td>${DB.formatCurrency(totalSpent)}</td>
        <td>
          ${creditBalance > 0
            ? `<span class="badge-credit">${DB.formatCurrency(creditBalance)} owes</span>`
            : `<span class="badge-ok">Clear</span>`}
        </td>
        <td>
          ${creditBalance > 0
            ? `<span class="badge-low">Has Debt</span>`
            : `<span class="badge-ok">Good Standing</span>`}
        </td>
        <td><div class="tbl-actions">
          <button class="tbl-btn" onclick="Customers.openModal('${c.id}')">✏️ Edit</button>
          ${creditBalance > 0 ? `<button class="tbl-btn" onclick="Customers.openCredit('${c.id}')">💳 Pay Credit</button>` : ''}
          <button class="tbl-btn danger" onclick="Customers.delete('${c.id}')">🗑️</button>
        </div></td>
      </tr>`;
    }).join('');
  },

  openModal(id) {
    if (!id) {
      document.getElementById('modal-customer-title').textContent = 'Add Customer';
      document.getElementById('c-id').value = '';
      document.getElementById('c-name').value = '';
      document.getElementById('c-phone').value = '';
      document.getElementById('c-email').value = '';
      document.getElementById('c-credit-limit').value = '0';
      document.getElementById('c-notes').value = '';
    } else {
      const c = DB.getCustomers().find(x => x.id === id);
      if (!c) return;
      document.getElementById('modal-customer-title').textContent = 'Edit Customer';
      document.getElementById('c-id').value = c.id;
      document.getElementById('c-name').value = c.name;
      document.getElementById('c-phone').value = c.phone || '';
      document.getElementById('c-email').value = c.email || '';
      document.getElementById('c-credit-limit').value = c.creditLimit || 0;
      document.getElementById('c-notes').value = c.notes || '';
    }
    Modal.open('modal-customer');
  },

  save() {
    const id = document.getElementById('c-id').value;
    const name = document.getElementById('c-name').value.trim();
    if (!name) { Toast.show('Customer name is required', 'error'); return; }

    if (id) {
      const existing = DB.getCustomers().find(x => x.id === id);
      const customer = {
        ...existing,
        name,
        phone: document.getElementById('c-phone').value.trim(),
        email: document.getElementById('c-email').value.trim(),
        creditLimit: parseFloat(document.getElementById('c-credit-limit').value) || 0,
        notes: document.getElementById('c-notes').value.trim()
      };
      DB.updateCustomer(customer);
      Toast.show('Customer updated!', 'success');
    } else {
      const customer = {
        id: DB.generateId(),
        name,
        phone: document.getElementById('c-phone').value.trim(),
        email: document.getElementById('c-email').value.trim(),
        creditLimit: parseFloat(document.getElementById('c-credit-limit').value) || 0,
        notes: document.getElementById('c-notes').value.trim(),
        creditBalance: 0,
        totalSpent: 0,
        createdAt: new Date().toISOString()
      };
      DB.addCustomer(customer);
      Toast.show('Customer added!', 'success');
    }

    Modal.close('modal-customer');
    Customers.render();
  },

  delete(id) {
    if (confirm('Delete this customer?')) {
      DB.deleteCustomer(id);
      Toast.show('Customer deleted', 'info');
      Customers.render();
    }
  },

  openCredit(id) {
    const c = DB.getCustomers().find(x => x.id === id);
    if (!c) return;
    document.getElementById('credit-cust-id').value = c.id;
    document.getElementById('credit-customer-name').textContent = c.name;
    document.getElementById('credit-balance-display').textContent = DB.formatCurrency(c.creditBalance || 0);
    document.getElementById('credit-payment').value = '';
    document.getElementById('credit-note').value = '';
    Modal.open('modal-credit');
  },

  recordPayment() {
    const id = document.getElementById('credit-cust-id').value;
    const amount = parseFloat(document.getElementById('credit-payment').value) || 0;
    if (!amount || amount <= 0) { Toast.show('Enter a valid amount', 'error'); return; }

    const c = DB.getCustomers().find(x => x.id === id);
    if (!c) return;
    c.creditBalance = Math.max(0, (c.creditBalance || 0) - amount);
    DB.updateCustomer(c);
    Toast.show(`${DB.formatCurrency(amount)} payment recorded for ${c.name}`, 'success');
    Modal.close('modal-credit');
    Customers.render();
  }
};
