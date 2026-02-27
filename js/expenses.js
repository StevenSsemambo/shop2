// ============================================
//  DukaPOS — Expenses Module
// ============================================

const Expenses = {
  render() {
    const expenses = DB.getExpenses().sort((a, b) => b.date.localeCompare(a.date));

    // Stats
    const today = DB.todayStr();
    const monthStart = DB.monthStart();
    const todayTotal = expenses.filter(e => e.date === today).reduce((s, e) => s + e.amount, 0);
    const monthTotal = expenses.filter(e => e.date >= monthStart).reduce((s, e) => s + e.amount, 0);
    const allTotal = expenses.reduce((s, e) => s + e.amount, 0);

    // Category breakdown
    const byCat = {};
    expenses.forEach(e => { byCat[e.category] = (byCat[e.category] || 0) + e.amount; });
    const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

    document.getElementById('expense-stats').innerHTML = `
      <div class="stat-card danger"><div class="sc-icon">📅</div><div class="sc-label">Today</div><div class="sc-value">${DB.formatCurrency(todayTotal)}</div></div>
      <div class="stat-card amber"><div class="sc-icon">📆</div><div class="sc-label">This Month</div><div class="sc-value">${DB.formatCurrency(monthTotal)}</div></div>
      <div class="stat-card indigo"><div class="sc-icon">📊</div><div class="sc-label">All Time</div><div class="sc-value">${DB.formatCurrency(allTotal)}</div></div>
      <div class="stat-card emerald"><div class="sc-icon">🏷️</div><div class="sc-label">Top Category</div><div class="sc-value" style="font-size:1rem">${topCat ? topCat[0] : '—'}</div></div>
    `;

    const tbody = document.getElementById('expenses-tbody');
    if (!expenses.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No expenses recorded yet</td></tr>`;
      return;
    }

    tbody.innerHTML = expenses.map(e => `<tr>
      <td>${new Date(e.date + 'T12:00:00').toLocaleDateString()}</td>
      <td><span class="badge-low">${e.category}</span></td>
      <td>${e.description || '—'}</td>
      <td><strong>${DB.formatCurrency(e.amount)}</strong></td>
      <td><div class="tbl-actions">
        <button class="tbl-btn" onclick="Expenses.openModal('${e.id}')">✏️ Edit</button>
        <button class="tbl-btn danger" onclick="Expenses.delete('${e.id}')">🗑️</button>
      </div></td>
    </tr>`).join('');
  },

  openModal(id) {
    if (!id) {
      document.getElementById('modal-expense-title').textContent = 'Add Expense';
      document.getElementById('e-id').value = '';
      document.getElementById('e-cat').value = 'Rent';
      document.getElementById('e-desc').value = '';
      document.getElementById('e-amount').value = '';
      document.getElementById('e-date').value = DB.todayStr();
    } else {
      const e = DB.getExpenses().find(x => x.id === id);
      if (!e) return;
      document.getElementById('modal-expense-title').textContent = 'Edit Expense';
      document.getElementById('e-id').value = e.id;
      document.getElementById('e-cat').value = e.category;
      document.getElementById('e-desc').value = e.description;
      document.getElementById('e-amount').value = e.amount;
      document.getElementById('e-date').value = e.date;
    }
    Modal.open('modal-expense');
  },

  save() {
    const id = document.getElementById('e-id').value;
    const amount = parseFloat(document.getElementById('e-amount').value);
    if (!amount || amount <= 0) { Toast.show('Enter a valid amount', 'error'); return; }

    const expense = {
      id: id || DB.generateId(),
      category: document.getElementById('e-cat').value,
      description: document.getElementById('e-desc').value.trim(),
      amount,
      date: document.getElementById('e-date').value
    };

    if (id) {
      DB.updateExpense(expense);
      Toast.show('Expense updated!', 'success');
    } else {
      DB.addExpense(expense);
      Toast.show('Expense added!', 'success');
    }

    Modal.close('modal-expense');
    Expenses.render();
  },

  delete(id) {
    if (confirm('Delete this expense?')) {
      DB.deleteExpense(id);
      Toast.show('Expense deleted', 'info');
      Expenses.render();
    }
  }
};
