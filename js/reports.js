// ============================================
//  DukaPOS — Reports Module
// ============================================

const Reports = {
  period: 'today',

  setPeriod(btn) {
    document.querySelectorAll('.pp').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    this.period = btn.dataset.period;
    this.render();
  },

  getDateFilter() {
    const today = DB.todayStr();
    if (this.period === 'today') return s => s.timestamp.slice(0, 10) === today;
    if (this.period === 'week') return s => s.timestamp.slice(0, 10) >= DB.weekStart();
    if (this.period === 'month') return s => s.timestamp.slice(0, 10) >= DB.monthStart();
    return () => true;
  },

  render() {
    const allSales = DB.getSales();
    const filterFn = this.getDateFilter();
    const sales = allSales.filter(filterFn);
    const expenses = DB.getExpenses().filter(e => filterFn({ timestamp: e.date + 'T00:00:00' }));

    const revenue = sales.reduce((s, x) => s + x.total, 0);
    const costOfGoods = sales.reduce((s, sale) => s + sale.items.reduce((ss, item) => ss + (item.buyPrice || 0) * item.qty, 0), 0);
    const grossProfit = revenue - costOfGoods;
    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = grossProfit - totalExpenses;
    const txCount = sales.length;
    const itemsSold = sales.reduce((s, x) => s + x.items.reduce((ss, i) => ss + i.qty, 0), 0);

    // Stats cards
    document.getElementById('reports-stats').innerHTML = `
      <div class="stat-card indigo"><div class="sc-icon">💰</div><div class="sc-label">Revenue</div><div class="sc-value">${DB.formatCurrency(revenue)}</div></div>
      <div class="stat-card emerald"><div class="sc-icon">📈</div><div class="sc-label">Gross Profit</div><div class="sc-value">${DB.formatCurrency(grossProfit)}</div></div>
      <div class="stat-card ${netProfit >= 0 ? 'emerald' : 'danger'}"><div class="sc-icon">🏦</div><div class="sc-label">Net Profit</div><div class="sc-value">${DB.formatCurrency(netProfit)}</div></div>
      <div class="stat-card amber"><div class="sc-icon">🧾</div><div class="sc-label">Transactions</div><div class="sc-value">${txCount}</div></div>
      <div class="stat-card indigo"><div class="sc-icon">📦</div><div class="sc-label">Items Sold</div><div class="sc-value">${itemsSold}</div></div>
      <div class="stat-card amber"><div class="sc-icon">💸</div><div class="sc-label">Expenses</div><div class="sc-value">${DB.formatCurrency(totalExpenses)}</div></div>
    `;

    this.renderBarChart();
    this.renderPaymentBreakdown(sales);
    this.renderTopSellers(sales);
    this.renderPnL(revenue, costOfGoods, grossProfit, totalExpenses, netProfit);
    this.renderTransactions(sales);
  },

  renderBarChart() {
    const container = document.getElementById('bar-chart');
    const allSales = DB.getSales();

    // Last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }

    const dayTotals = days.map(day => ({
      day,
      label: new Date(day).toLocaleDateString('en', { weekday: 'short' }),
      total: allSales.filter(s => s.timestamp.slice(0, 10) === day).reduce((s, x) => s + x.total, 0)
    }));

    const maxVal = Math.max(...dayTotals.map(d => d.total), 1);

    container.innerHTML = dayTotals.map(d => {
      const pct = (d.total / maxVal) * 100;
      return `
        <div class="bar-group">
          <div class="bar-val">${d.total > 0 ? DB.formatCurrency(d.total).replace(/[^0-9K,]/g, '').slice(0, 6) : ''}</div>
          <div class="bar" style="height:${Math.max(pct, d.total > 0 ? 5 : 0)}%"></div>
          <div class="bar-label">${d.label}</div>
        </div>`;
    }).join('');
  },

  renderPaymentBreakdown(sales) {
    const methods = {};
    sales.forEach(s => {
      methods[s.payment] = (methods[s.payment] || 0) + s.total;
    });
    const total = Object.values(methods).reduce((s, v) => s + v, 0) || 1;
    const icons = { 'Cash': '💵', 'MTN MoMo': '📱', 'Airtel Money': '📲', 'Card': '💳' };

    document.getElementById('payment-breakdown').innerHTML = Object.entries(methods).length ?
      Object.entries(methods).map(([method, amount]) => {
        const pct = ((amount / total) * 100).toFixed(0);
        return `
          <div class="payment-breakdown-item">
            <span>${icons[method] || '💰'} ${method}</span>
            <div class="pb-bar-outer"><div class="pb-bar-inner" style="width:${pct}%"></div></div>
            <span style="font-weight:700;min-width:40px;text-align:right">${pct}%</span>
          </div>`;
      }).join('') : '<p style="color:var(--text-muted);font-size:.85rem">No sales data</p>';
  },

  renderTopSellers(sales) {
    const counts = {};
    sales.forEach(s => s.items.forEach(i => {
      counts[i.name] = counts[i.name] || { qty: 0, revenue: 0 };
      counts[i.name].qty += i.qty;
      counts[i.name].revenue += i.price * i.qty;
    }));

    const top5 = Object.entries(counts)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5);

    document.getElementById('top-sellers').innerHTML = top5.length ?
      top5.map(([name, data], idx) => `
        <div class="top-seller-row">
          <div class="ts-rank">${idx + 1}</div>
          <div><div class="ts-name">${name}</div><div class="ts-qty">${data.qty} units sold</div></div>
          <div class="ts-revenue">${DB.formatCurrency(data.revenue)}</div>
        </div>`).join('') :
      '<p style="color:var(--text-muted);font-size:.85rem">No sales yet</p>';
  },

  renderPnL(revenue, cogs, gross, expenses, net) {
    const rows = [
      { label: 'Revenue', val: revenue, cls: 'pnl-positive' },
      { label: 'Cost of Goods', val: -cogs, cls: 'pnl-negative' },
      { label: 'Gross Profit', val: gross, cls: gross >= 0 ? 'pnl-positive' : 'pnl-negative', total: true },
      { label: 'Operating Expenses', val: -expenses, cls: 'pnl-negative' },
      { label: 'NET PROFIT', val: net, cls: net >= 0 ? 'pnl-positive' : 'pnl-negative', total: true },
    ];
    document.getElementById('pnl-summary').innerHTML = rows.map(r =>
      `<div class="pnl-row ${r.total ? 'total' : ''}">
        <span>${r.label}</span>
        <span class="${r.cls}">${r.val < 0 ? '-' : ''}${DB.formatCurrency(Math.abs(r.val))}</span>
      </div>`).join('');
  },

  renderTransactions(sales) {
    const sorted = [...sales].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 50);
    document.getElementById('transactions-tbody').innerHTML = sorted.length ?
      sorted.map(s => {
        const d = new Date(s.timestamp);
        return `<tr>
          <td>${d.toLocaleDateString()} ${d.toLocaleTimeString()}</td>
          <td>${s.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</td>
          <td><strong>${DB.formatCurrency(s.total)}</strong>${s.discount > 0 ? ` <small style="color:var(--text-muted)">(${s.discount}% off)</small>` : ''}</td>
          <td>${s.payment}</td>
          <td>${s.cashier}</td>
          <td><button class="tbl-btn" onclick="Reports.viewReceipt('${s.id}')">🧾 View</button></td>
        </tr>`;
      }).join('') :
      `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted)">No transactions for this period</td></tr>`;
  },

  viewReceipt(saleId) {
    const sale = DB.getSales().find(s => s.id === saleId);
    if (!sale) return;
    POS.lastReceipt = sale;
    POS.showReceipt(sale);
  }
};
