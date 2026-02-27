// ============================================
//  DukaPOS — Suppliers Module
// ============================================

const Suppliers = {
  render() {
    const suppliers = DB.getSuppliers();
    const tbody = document.getElementById('suppliers-tbody');

    if (!suppliers.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No suppliers added yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = suppliers.map(s => `<tr>
      <td><strong>${s.name}</strong></td>
      <td>${s.contact || '—'}${s.phone ? `<br><small>${s.phone}</small>` : ''}</td>
      <td>${s.products || '—'}</td>
      <td>${s.lastOrder ? new Date(s.lastOrder).toLocaleDateString() : '—'}</td>
      <td><div class="tbl-actions">
        <button class="tbl-btn" onclick="Suppliers.openModal('${s.id}')">✏️ Edit</button>
        <button class="tbl-btn" onclick="Suppliers.createOrder('${s.id}')">📋 Order</button>
        <button class="tbl-btn danger" onclick="Suppliers.delete('${s.id}')">🗑️</button>
      </div></td>
    </tr>`).join('');
  },

  openModal(id) {
    if (!id) {
      document.getElementById('modal-supplier-title').textContent = 'Add Supplier';
      ['sup-id', 'sup-name', 'sup-contact', 'sup-phone', 'sup-products', 'sup-notes'].forEach(f => {
        document.getElementById(f).value = '';
      });
    } else {
      const s = DB.getSuppliers().find(x => x.id === id);
      if (!s) return;
      document.getElementById('modal-supplier-title').textContent = 'Edit Supplier';
      document.getElementById('sup-id').value = s.id;
      document.getElementById('sup-name').value = s.name;
      document.getElementById('sup-contact').value = s.contact || '';
      document.getElementById('sup-phone').value = s.phone || '';
      document.getElementById('sup-products').value = s.products || '';
      document.getElementById('sup-notes').value = s.notes || '';
    }
    Modal.open('modal-supplier');
  },

  save() {
    const id = document.getElementById('sup-id').value;
    const name = document.getElementById('sup-name').value.trim();
    if (!name) { Toast.show('Supplier name is required', 'error'); return; }

    const supplier = {
      id: id || DB.generateId(),
      name,
      contact: document.getElementById('sup-contact').value.trim(),
      phone: document.getElementById('sup-phone').value.trim(),
      products: document.getElementById('sup-products').value.trim(),
      notes: document.getElementById('sup-notes').value.trim(),
      lastOrder: id ? (DB.getSuppliers().find(x => x.id === id) || {}).lastOrder : null
    };

    if (id) {
      DB.updateSupplier(supplier);
      Toast.show('Supplier updated!', 'success');
    } else {
      DB.addSupplier(supplier);
      Toast.show('Supplier added!', 'success');
    }

    Modal.close('modal-supplier');
    Suppliers.render();
  },

  delete(id) {
    if (confirm('Delete this supplier?')) {
      DB.deleteSupplier(id);
      Toast.show('Supplier deleted', 'info');
      Suppliers.render();
    }
  },

  createOrder(id) {
    const s = DB.getSuppliers().find(x => x.id === id);
    if (!s) return;
    // Update last order date
    s.lastOrder = new Date().toISOString();
    DB.updateSupplier(s);
    // Simple: open WhatsApp or show order message
    const products = DB.getProducts().filter(p => p.stock <= p.minStock);
    let msg = `*Purchase Order — ${DB.getShop().name}*\n\nDear ${s.name},\n\nWe need to restock the following items:\n\n`;
    products.slice(0, 10).forEach(p => {
      msg += `• ${p.name}: ${p.minStock * 3} ${p.unit || 'units'}\n`;
    });
    msg += `\nPlease confirm availability and pricing.\n\nThank you.`;

    if (s.phone) {
      const phone = s.phone.replace(/\D/g, '');
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      navigator.clipboard.writeText(msg).then(() => Toast.show('Order copied to clipboard!', 'success'));
    }
    Suppliers.render();
  }
};
