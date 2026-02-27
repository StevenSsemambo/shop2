// ============================================
//  DukaPOS — End of Day Module
// ============================================

const EOD = {
  reset() {
    document.getElementById('eod-content').innerHTML = `
      <div class="empty-state">
        <div style="font-size:4rem">🌙</div>
        <h3>End of Day Report</h3>
        <p>Click "Generate Report" to see today's full summary and reconcile cash</p>
      </div>`;
  },

  generate() {
    const today = DB.todayStr();
    const sales = DB.getSales().filter(s => s.timestamp.slice(0, 10) === today);
    const expenses = DB.getExpenses().filter(e => e.date === today);
    const shop = DB.getShop();

    const revenue = sales.reduce((s, x) => s + x.total, 0);
    const cogs = sales.reduce((s, sale) => s + sale.items.reduce((ss, item) => ss + (item.buyPrice || 0) * item.qty, 0), 0);
    const grossProfit = revenue - cogs;
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    const txCount = sales.length;
    const itemsSold = sales.reduce((s, x) => s + x.items.reduce((ss, i) => ss + i.qty, 0), 0);

    // Payment breakdown
    const payMethods = {};
    sales.forEach(s => { payMethods[s.payment] = (payMethods[s.payment] || 0) + s.total; });
    const cashInRegister = payMethods['Cash'] || 0;
    const momoTotal = (payMethods['MTN MoMo'] || 0) + (payMethods['Airtel Money'] || 0);

    // Category sales
    const catSales = {};
    sales.forEach(s => s.items.forEach(i => {
      const cat = DB.getProductById(i.productId)?.category || 'Unknown';
      catSales[cat] = (catSales[cat] || 0) + i.price * i.qty;
    }));

    const now = new Date();
    const html = `
      <div class="eod-card">
        <div class="eod-header">
          <h2>📋 Daily Closing Report</h2>
          <p style="color:var(--text-muted)">${shop.name} · ${new Date(today).toLocaleDateString('en', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <p style="font-size:.8rem;color:var(--text-light)">Generated at ${now.toLocaleTimeString()} by ${shop.owner}</p>
        </div>

        <div class="cash-rec-grid">
          <div class="cash-rec-item">
            <div class="cri-label">Total Revenue</div>
            <div class="cri-val" style="color:var(--indigo-light)">${DB.formatCurrency(revenue)}</div>
          </div>
          <div class="cash-rec-item">
            <div class="cri-label">Gross Profit</div>
            <div class="cri-val" style="color:var(--emerald)">${DB.formatCurrency(grossProfit)}</div>
          </div>
          <div class="cash-rec-item">
            <div class="cri-label">Net Profit</div>
            <div class="cri-val" style="color:${netProfit >= 0 ? 'var(--emerald)' : 'var(--danger)'}">${DB.formatCurrency(netProfit)}</div>
          </div>
        </div>

        <div class="cash-rec-grid">
          <div class="cash-rec-item">
            <div class="cri-label">Transactions</div>
            <div class="cri-val">${txCount}</div>
          </div>
          <div class="cash-rec-item">
            <div class="cri-label">Items Sold</div>
            <div class="cri-val">${itemsSold}</div>
          </div>
          <div class="cash-rec-item">
            <div class="cri-label">Expenses</div>
            <div class="cri-val" style="color:var(--danger)">${DB.formatCurrency(totalExpenses)}</div>
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">

        <div class="eod-card">
          <h3 style="font-size:.9rem;font-weight:700;margin-bottom:1rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">💵 Cash Reconciliation</h3>
          <div class="pnl-row"><span>Cash Sales</span><span class="pnl-positive">${DB.formatCurrency(cashInRegister)}</span></div>
          <div class="pnl-row"><span>Mobile Money (MoMo/Airtel)</span><span class="pnl-positive">${DB.formatCurrency(momoTotal)}</span></div>
          <div class="pnl-row"><span>Card Payments</span><span class="pnl-positive">${DB.formatCurrency(payMethods['Card'] || 0)}</span></div>
          <div class="pnl-row total"><span>Expected Cash in Till</span><span class="pnl-positive">${DB.formatCurrency(cashInRegister)}</span></div>
          <div style="margin-top:1rem;padding:1rem;background:var(--emerald-pale);border-radius:10px;">
            <label style="font-size:.78rem;font-weight:700;color:var(--text-muted);display:block;margin-bottom:.4rem">ACTUAL CASH IN TILL (count it now)</label>
            <input type="number" id="actual-cash" placeholder="0" oninput="EOD.calcVariance(${cashInRegister})"
              style="width:100%;padding:.6rem;border:1.5px solid var(--border);border-radius:8px;font-family:var(--font);font-size:1rem" />
            <div id="cash-variance" style="margin-top:.5rem;font-size:.9rem;font-weight:600"></div>
          </div>
        </div>

        <div class="eod-card">
          <h3 style="font-size:.9rem;font-weight:700;margin-bottom:1rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">📦 Sales by Category</h3>
          ${Object.entries(catSales).sort((a,b) => b[1]-a[1]).map(([cat, amt]) =>
            `<div class="pnl-row"><span>${cat}</span><span style="font-weight:600">${DB.formatCurrency(amt)}</span></div>`
          ).join('') || '<p style="color:var(--text-muted);font-size:.85rem">No sales today</p>'}
        </div>

      </div>

      <div class="eod-card" style="margin-top:1rem">
        <h3 style="font-size:.9rem;font-weight:700;margin-bottom:1rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">🧾 Today's Transactions (${txCount})</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Items</th><th>Total</th><th>Payment</th><th>Actions</th></tr></thead>
            <tbody>
              ${sales.sort((a,b) => b.timestamp.localeCompare(a.timestamp)).map(s => {
                const t = new Date(s.timestamp);
                return `<tr>
                  <td>${t.toLocaleTimeString()}</td>
                  <td>${s.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</td>
                  <td><strong>${DB.formatCurrency(s.total)}</strong></td>
                  <td>${s.payment}</td>
                  <td><button class="tbl-btn" onclick="Reports.viewReceipt('${s.id}')">🧾 View</button></td>
                </tr>`;
              }).join('') || `<tr><td colspan="5" style="text-align:center;padding:1.5rem;color:var(--text-muted)">No transactions today</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div style="margin-top:1rem;display:flex;gap:.75rem;justify-content:flex-end">
        <button class="btn-secondary" onclick="EOD.printReport()">🖨️ Print Report</button>
      </div>`;

    document.getElementById('eod-content').innerHTML = html;
  },

  calcVariance(expected) {
    const actual = parseFloat(document.getElementById('actual-cash').value) || 0;
    const variance = actual - expected;
    const div = document.getElementById('cash-variance');
    if (actual > 0) {
      div.textContent = `Variance: ${variance >= 0 ? '+' : ''}${DB.formatCurrency(variance)}`;
      div.style.color = variance === 0 ? 'var(--emerald)' : variance > 0 ? 'var(--amber)' : 'var(--danger)';
    }
  },

  printReport() {
    window.print();
  }
};
