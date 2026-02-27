// ============================================
//  DukaPOS — Products Module
// ============================================

const Products = {
  csvData: [],

  render() {
    const products = DB.getProducts();
    const q = (document.getElementById('products-search').value || '').toLowerCase();
    const catFilter = document.getElementById('products-cat-filter').value;
    const stockFilter = document.getElementById('products-stock-filter').value;
    const plan = DB.getPlan();

    // Update count label
    const limit = plan === 'free' ? 50 : Infinity;
    document.getElementById('products-count-label').textContent =
      `${products.length} product${products.length !== 1 ? 's' : ''} ${plan === 'free' ? `(Free plan: ${Math.min(products.length, 50)}/50)` : ''}`;

    // Update category filter options
    const cats = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
    const catSel = document.getElementById('products-cat-filter');
    const currentCat = catSel.value;
    catSel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${c}" ${c === currentCat ? 'selected' : ''}>${c}</option>`).join('');

    // Update datalist in modal
    const dl = document.getElementById('cat-list');
    if (dl) dl.innerHTML = cats.map(c => `<option value="${c}">`).join('');

    let filtered = products.filter(p => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q) || (p.category || '').toLowerCase().includes(q);
      const matchCat = !catFilter || p.category === catFilter;
      const matchStock = !stockFilter ||
        (stockFilter === 'low' && p.stock > 0 && p.stock <= p.minStock) ||
        (stockFilter === 'out' && p.stock <= 0);
      return matchQ && matchCat && matchStock;
    });

    const tbody = document.getElementById('products-tbody');
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--text-muted)">No products found</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      const margin = p.buyPrice > 0 ? ((p.sellPrice - p.buyPrice) / p.sellPrice * 100).toFixed(0) : '—';
      const marginColor = !isNaN(margin) ? (margin >= 20 ? 'var(--emerald)' : margin >= 10 ? 'var(--amber)' : 'var(--danger)') : 'var(--text-muted)';
      const stockBadge = p.stock <= 0 ? '<span class="badge-out">Out</span>' : p.stock <= p.minStock ? '<span class="badge-low">Low</span>' : '<span class="badge-ok">OK</span>';

      return `<tr>
        <td><strong>${p.name}</strong>${p.barcode ? `<br><small style="color:var(--text-muted)">🔲 ${p.barcode}</small>` : ''}</td>
        <td>${p.category || '—'}</td>
        <td>${DB.formatCurrency(p.buyPrice)}</td>
        <td>${DB.formatCurrency(p.sellPrice)}</td>
        <td><span style="color:${marginColor};font-weight:700">${isNaN(margin) ? '—' : margin + '%'}</span></td>
        <td><strong>${p.stock}</strong> <small style="color:var(--text-muted)">${p.unit || ''}</small></td>
        <td>${stockBadge}</td>
        <td><div class="tbl-actions">
          <button class="tbl-btn" onclick="Products.openModal('${p.id}')">✏️ Edit</button>
          <button class="tbl-btn" onclick="Products.openRestock('${p.id}')">📦 Restock</button>
          <button class="tbl-btn danger" onclick="Products.delete('${p.id}')">🗑️</button>
        </div></td>
      </tr>`;
    }).join('');
  },

  openModal(id) {
    const plan = DB.getPlan();
    if (!id) {
      // New product — check limit
      if (plan === 'free' && DB.getProducts().length >= 50) {
        Toast.show('Free plan limit: 50 products. Upgrade to Pro for unlimited!', 'warn', 4000);
        return;
      }
      document.getElementById('modal-product-title').textContent = 'Add Product';
      document.getElementById('p-id').value = '';
      document.getElementById('p-name').value = '';
      document.getElementById('p-cat').value = '';
      document.getElementById('p-unit').value = 'piece';
      document.getElementById('p-buy').value = '';
      document.getElementById('p-sell').value = '';
      document.getElementById('p-stock').value = '';
      document.getElementById('p-min').value = '5';
      document.getElementById('p-barcode').value = '';
      document.getElementById('p-desc').value = '';
      document.getElementById('margin-indicator').style.display = 'none';
    } else {
      const p = DB.getProductById(id);
      if (!p) return;
      document.getElementById('modal-product-title').textContent = 'Edit Product';
      document.getElementById('p-id').value = p.id;
      document.getElementById('p-name').value = p.name;
      document.getElementById('p-cat').value = p.category || '';
      document.getElementById('p-unit').value = p.unit || 'piece';
      document.getElementById('p-buy').value = p.buyPrice;
      document.getElementById('p-sell').value = p.sellPrice;
      document.getElementById('p-stock').value = p.stock;
      document.getElementById('p-min').value = p.minStock || 5;
      document.getElementById('p-barcode').value = p.barcode || '';
      document.getElementById('p-desc').value = p.description || '';
      Products.calcMargin();
    }
    Modal.open('modal-product');
  },

  calcMargin() {
    const buy = parseFloat(document.getElementById('p-buy').value) || 0;
    const sell = parseFloat(document.getElementById('p-sell').value) || 0;
    const ind = document.getElementById('margin-indicator');
    if (buy > 0 && sell > 0) {
      const margin = ((sell - buy) / sell * 100).toFixed(1);
      ind.style.display = '';
      document.getElementById('margin-value').textContent = margin + '%';
      ind.className = 'margin-indicator';
      if (margin < 10) ind.classList.add('danger');
      else if (margin < 20) ind.classList.add('amber');
    } else {
      ind.style.display = 'none';
    }
  },

  save() {
    const id = document.getElementById('p-id').value;
    const name = document.getElementById('p-name').value.trim();
    if (!name) { Toast.show('Product name is required', 'error'); return; }

    const product = {
      id: id || DB.generateId(),
      name,
      category: document.getElementById('p-cat').value.trim(),
      unit: document.getElementById('p-unit').value,
      buyPrice: parseFloat(document.getElementById('p-buy').value) || 0,
      sellPrice: parseFloat(document.getElementById('p-sell').value) || 0,
      stock: parseInt(document.getElementById('p-stock').value) || 0,
      minStock: parseInt(document.getElementById('p-min').value) || 5,
      barcode: document.getElementById('p-barcode').value.trim(),
      description: document.getElementById('p-desc').value.trim()
    };

    if (id) {
      DB.updateProduct(product);
      Toast.show('Product updated!', 'success');
    } else {
      DB.addProduct(product);
      Toast.show('Product added!', 'success');
    }

    Modal.close('modal-product');
    Products.render();
    App.updateLowStockBadge();
  },

  delete(id) {
    if (confirm('Delete this product? This cannot be undone.')) {
      DB.deleteProduct(id);
      Toast.show('Product deleted', 'info');
      Products.render();
      App.updateLowStockBadge();
    }
  },

  openRestock(id) {
    const p = DB.getProductById(id);
    if (!p) return;
    document.getElementById('restock-product-id').value = p.id;
    document.getElementById('restock-product-name').textContent = p.name + ' (Current stock: ' + p.stock + ')';
    document.getElementById('restock-qty').value = '';
    document.getElementById('restock-price').value = p.buyPrice;
    Modal.open('modal-restock');
  },

  restock() {
    const id = document.getElementById('restock-product-id').value;
    const qty = parseInt(document.getElementById('restock-qty').value) || 0;
    const price = parseFloat(document.getElementById('restock-price').value) || 0;
    if (qty <= 0) { Toast.show('Enter a valid quantity', 'error'); return; }

    const p = DB.getProductById(id);
    p.stock += qty;
    if (price > 0) p.buyPrice = price;
    DB.updateProduct(p);
    Toast.show(`+${qty} units added to ${p.name}`, 'success');
    Modal.close('modal-restock');
    Products.render();
    App.updateLowStockBadge();
  },

  showImport() {
    document.getElementById('csv-file-input').value = '';
    document.getElementById('csv-preview').innerHTML = '';
    document.getElementById('btn-confirm-import').style.display = 'none';
    this.csvData = [];
    Modal.open('modal-import');
  },

  previewCSV(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.trim().split('\n');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      this.csvData = [];
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const row = {};
        headers.forEach((h, idx) => row[h] = vals[idx] || '');
        if (row.name) this.csvData.push({
          id: DB.generateId(),
          name: row.name,
          category: row.category || 'General',
          unit: row.unit || 'piece',
          buyPrice: parseFloat(row.buyprice || row['buy price'] || 0),
          sellPrice: parseFloat(row.sellprice || row['sell price'] || 0),
          stock: parseInt(row.stock || 0),
          minStock: parseInt(row.minstock || row['min stock'] || 5),
          barcode: row.barcode || '',
          description: ''
        });
      }
      const preview = document.getElementById('csv-preview');
      if (this.csvData.length > 0) {
        preview.innerHTML = `<p style="color:var(--emerald);font-weight:600">✅ Found ${this.csvData.length} products ready to import</p>
          <div style="max-height:200px;overflow:auto;margin-top:.75rem;font-size:.8rem;border:1px solid var(--border);border-radius:8px">
            <table style="width:100%;border-collapse:collapse">
              <tr style="background:var(--bg)">${headers.map(h => `<th style="padding:.4rem .7rem;text-align:left">${h}</th>`).join('')}</tr>
              ${this.csvData.slice(0, 5).map(r => `<tr><td style="padding:.3rem .7rem">${r.name}</td><td style="padding:.3rem .7rem">${r.category}</td><td style="padding:.3rem .7rem">${r.buyPrice}</td><td style="padding:.3rem .7rem">${r.sellPrice}</td><td style="padding:.3rem .7rem">${r.stock}</td></tr>`).join('')}
            </table>
          </div>`;
        document.getElementById('btn-confirm-import').style.display = '';
      } else {
        preview.innerHTML = '<p style="color:var(--danger)">No valid products found in CSV</p>';
      }
    };
    reader.readAsText(file);
  },

  confirmImport() {
    if (!this.csvData.length) return;
    const plan = DB.getPlan();
    const current = DB.getProducts().length;
    const limit = plan === 'free' ? 50 : Infinity;
    const canAdd = Math.min(this.csvData.length, limit - current);

    if (canAdd <= 0) {
      Toast.show('Product limit reached. Upgrade to Pro!', 'warn');
      return;
    }

    const existing = DB.getProducts();
    DB.setProducts([...existing, ...this.csvData.slice(0, canAdd)]);
    Toast.show(`${canAdd} products imported!`, 'success');
    if (canAdd < this.csvData.length) {
      Toast.show(`${this.csvData.length - canAdd} products skipped (free plan limit)`, 'warn', 4000);
    }
    Modal.close('modal-import');
    Products.render();
    App.updateLowStockBadge();
  }
};
