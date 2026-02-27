// ============================================
//  DukaPOS — Settings Module
// ============================================

const Settings = {
  load() {
    const shop = DB.getShop();
    const rs = DB.getReceiptSettings();
    const plan = DB.getPlan();

    document.getElementById('s-shop-name').value = shop.name || '';
    document.getElementById('s-owner').value = shop.owner || '';
    document.getElementById('s-location').value = shop.location || '';
    document.getElementById('s-currency').value = shop.currency || 'UGX';
    document.getElementById('s-phone').value = shop.phone || '';
    document.getElementById('s-receipt-msg').value = rs.footer || '';
    document.getElementById('s-show-logo').value = rs.showLogo || 'yes';

    // Plan display
    const planBadgeEl = document.getElementById('plan-current-display');
    if (plan === 'pro') {
      planBadgeEl.innerHTML = `<span class="plan-icon">✨</span><div><strong>Pro Plan Active</strong><p>Unlimited products · All features unlocked</p></div>`;
    } else {
      planBadgeEl.innerHTML = `<span class="plan-icon">🆓</span><div><strong>Free Plan</strong><p>Up to 50 products · Basic reports</p></div>`;
    }
  },

  saveShop() {
    const shop = DB.getShop();
    const updated = {
      ...shop,
      name: document.getElementById('s-shop-name').value.trim() || shop.name,
      owner: document.getElementById('s-owner').value.trim() || shop.owner,
      location: document.getElementById('s-location').value.trim(),
      currency: document.getElementById('s-currency').value,
      phone: document.getElementById('s-phone').value.trim()
    };
    DB.setShop(updated);
    // Update sidebar
    document.getElementById('sb-shop-name').textContent = updated.name;
    document.getElementById('sb-location').textContent = updated.location || '—';
    document.getElementById('sb-cashier').textContent = '👤 ' + updated.owner;
    Toast.show('Settings saved!', 'success');
  },

  saveReceipt() {
    DB.setReceiptSettings({
      footer: document.getElementById('s-receipt-msg').value.trim(),
      showLogo: document.getElementById('s-show-logo').value
    });
    Toast.show('Receipt settings saved!', 'success');
  },

  upgradePro() {
    // Simulate upgrade flow
    const confirmed = confirm('Upgrade to DukaPOS Pro?\n\nUGX 50,000/month or UGX 300,000/year\n\nFor payments, contact:\n📞 SEMATECH DEVELOPERS\n\nFor demo, click OK to activate Pro (demo mode).');
    if (confirmed) {
      DB.setPlan('pro');
      document.getElementById('plan-badge').textContent = 'PRO PLAN ✨';
      Settings.load();
      Toast.show('Pro Plan activated! 🎉 All features unlocked.', 'success', 4000);
    }
  },

  exportData() {
    const data = {
      shop: DB.getShop(),
      products: DB.getProducts(),
      sales: DB.getSales(),
      expenses: DB.getExpenses(),
      customers: DB.getCustomers(),
      suppliers: DB.getSuppliers(),
      exportedAt: new Date().toISOString(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dukapos-backup-${DB.todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    Toast.show('Data exported!', 'success');
  },

  exportCSV() {
    const sales = DB.getSales();
    if (!sales.length) { Toast.show('No sales to export', 'warn'); return; }
    const rows = [['Date', 'Time', 'Items', 'Subtotal', 'Discount %', 'Total', 'Payment', 'Cashier', 'Customer']];
    sales.forEach(s => {
      const d = new Date(s.timestamp);
      rows.push([
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        s.items.map(i => `${i.name} x${i.qty}`).join('; '),
        s.subtotal,
        s.discount,
        s.total,
        s.payment,
        s.cashier,
        s.customerId ? (DB.getCustomers().find(c => c.id === s.customerId)?.name || '') : 'Walk-in'
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dukapos-sales-${DB.todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    Toast.show('Sales CSV exported!', 'success');
  },

  clearData() {
    const shop = DB.getShop();
    const confirm1 = confirm(`⚠️ WARNING: This will delete ALL data for "${shop.name}".\n\nThis includes all products, sales, expenses, and customers.\n\nThis CANNOT be undone!\n\nType OK to confirm.`);
    if (confirm1) {
      const confirm2 = prompt('Type DELETE to confirm data reset:');
      if (confirm2 === 'DELETE') {
        DB.clearAll();
        Toast.show('All data cleared. Redirecting to setup...', 'info', 2000);
        setTimeout(() => {
          document.getElementById('screen-app').classList.add('hidden');
          document.getElementById('screen-setup').classList.remove('hidden');
          document.getElementById('screen-setup').classList.add('active');
          document.getElementById('setup-form').classList.remove('hidden');
          document.getElementById('login-form').classList.add('hidden');
        }, 2000);
      } else {
        Toast.show('Data reset cancelled', 'info');
      }
    }
  }
};
