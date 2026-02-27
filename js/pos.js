// ===== POS PAGE =====
let posCart = [];
let posSearch = '';
let posCategory = 'All';
let posDiscount = 0;
let posPayment = 'cash';
let posCustomer = null;

function renderPOS(container) {
  const products = Store.getProducts();
  const categories = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];
  container.innerHTML = `
    <div class="pos-layout">
      <div class="pos-products">
        <div class="search-bar">
          <div class="search-input-wrap" style="flex:1">
            <span class="search-icon">🔍</span>
            <input class="form-control" id="pos-search" placeholder="Search by name or barcode…" oninput="posFilterProducts(this.value)" />
          </div>
          <select class="form-control" id="pos-customer-select" style="max-width:160px" onchange="posSelectCustomer(this.value)">
            <option value="">👤 Walk-in</option>
            ${Store.getCustomers().map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="category-tabs" id="pos-cats">
          ${categories.map(c => `<div class="cat-tab${c==='All'?' active':''}" onclick="posFilterCategory('${c}',this)">${c}</div>`).join('')}
        </div>
        <div class="products-grid" id="pos-grid"></div>
      </div>
      <div class="pos-cart">
        <div class="cart-card">
          <div class="cart-header">
            <span class="cart-title">🛒 Cart</span>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="cart-count" id="cart-count">0 items</span>
              <button class="btn btn-ghost btn-sm btn-icon" onclick="posClearCart()">✕</button>
            </div>
          </div>
          <div class="cart-items" id="cart-items">
            <div class="cart-empty"><div class="cart-empty-icon">🛒</div><div>Tap a product to add it</div></div>
          </div>
          <div class="cart-footer">
            <div class="cart-totals">
              <div class="cart-row"><span>Subtotal</span><span id="c-subtotal">UGX 0</span></div>
              <div class="cart-row" style="align-items:center;">
                <span>Discount (%)</span>
                <input class="form-control discount-input" id="pos-discount" type="number" min="0" max="100" value="0" oninput="posUpdateDiscount(this.value)" />
              </div>
              <div class="cart-row"><span>Discount Amt</span><span id="c-disc-amt">UGX 0</span></div>
              <div class="cart-row total"><span>TOTAL</span><span id="c-total">UGX 0</span></div>
            </div>
            <div style="margin-bottom:0.5rem">
              <div style="font-size:0.72rem;font-weight:700;color:var(--gray-500);margin-bottom:0.35rem;text-transform:uppercase;letter-spacing:0.05em">Payment Method</div>
              <div class="payment-methods">
                <div class="pay-method active" data-method="cash" onclick="posSetPayment('cash',this)"><span class="pay-method-icon">💵</span>Cash</div>
                <div class="pay-method" data-method="mtn_momo" onclick="posSetPayment('mtn_momo',this)"><span class="pay-method-icon">📱</span>MTN MoMo</div>
                <div class="pay-method" data-method="airtel" onclick="posSetPayment('airtel',this)"><span class="pay-method-icon">📲</span>Airtel Money</div>
                <div class="pay-method" data-method="card" onclick="posSetPayment('card',this)"><span class="pay-method-icon">💳</span>Card</div>
              </div>
            </div>
            <button class="btn btn-success btn-lg btn-block" onclick="posCompleteSale()" id="checkout-btn" disabled>Complete Sale →</button>
          </div>
        </div>
      </div>
    </div>
    <div id="receipt-overlay" class="receipt-overlay hidden" onclick="if(event.target===this)closeReceipt()">
      <div class="receipt-modal"><div id="receipt-content"></div>
        <div class="receipt-actions">
          <button class="btn btn-ghost" onclick="closeReceipt()">Close</button>
          <button class="btn btn-primary" onclick="window.print()">🖨 Print</button>
          <button class="btn btn-success" onclick="posNewSale()">New Sale →</button>
        </div>
      </div>
    </div>
  `;
  posCart=[]; posSearch=''; posCategory='All'; posDiscount=0; posPayment='cash';
  posRenderProducts();
}

function posRenderProducts() {
  const products = Store.getProducts();
  const filtered = products.filter(p => {
    const ms = !posSearch || p.name.toLowerCase().includes(posSearch.toLowerCase()) || (p.barcode||'').includes(posSearch);
    const mc = posCategory==='All' || p.category===posCategory;
    return ms && mc;
  });
  const grid = document.getElementById('pos-grid');
  if (!grid) return;
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-state-icon">🔍</div><div class="empty-state-title">No products found</div><div class="empty-state-sub">Try a different search or <a href="#" onclick="Router.navigate('products');return false">add products</a></div></div>`;
    return;
  }
  grid.innerHTML = filtered.map(p => {
    const status = Utils.stockStatus(p.stock, p.minStock);
    const isOut = !p.stock || p.stock <= 0;
    return `<div class="product-card${isOut?' out-of-stock':''}" onclick="${isOut?'':` posAddToCart('${p.id}')`}">
      <div class="stock-dot ${status}"></div>
      <span class="product-card-emoji">${Utils.categoryEmoji(p.category)}</span>
      <div class="product-card-name">${p.name}</div>
      <div class="product-card-price">${Utils.fmt(p.sellPrice)}</div>
      <div class="product-card-unit">${p.stock||0} ${p.unit||'pcs'}${isOut?' · OUT':''}  </div>
    </div>`;
  }).join('');
}

function posFilterProducts(q) { posSearch=q; posRenderProducts(); }
function posFilterCategory(cat,el) { posCategory=cat; document.querySelectorAll('.cat-tab').forEach(t=>t.classList.remove('active')); el?.classList.add('active'); posRenderProducts(); }
function posSelectCustomer(id) { posCustomer=id||null; }

function posAddToCart(productId) {
  const p = Store.getProducts().find(pr=>pr.id===productId);
  if (!p) return;
  const existing = posCart.find(i=>i.productId===productId);
  if (existing) { if(existing.qty>=p.stock){Toast.warning(`Only ${p.stock} in stock`);return;} existing.qty++; }
  else posCart.push({productId,name:p.name,price:p.sellPrice,buyPrice:p.buyPrice,qty:1,maxStock:p.stock});
  posRenderCart();
  if(navigator.vibrate) navigator.vibrate(30);
}

function posUpdateQty(pid,delta) {
  const item = posCart.find(i=>i.productId===pid);
  if(!item) return;
  item.qty+=delta;
  if(item.qty<=0) posCart=posCart.filter(i=>i.productId!==pid);
  posRenderCart();
}
function posRemoveItem(pid) { posCart=posCart.filter(i=>i.productId!==pid); posRenderCart(); }
function posUpdateDiscount(val) { posDiscount=Math.min(100,Math.max(0,parseFloat(val)||0)); posRenderCartTotals(); }
function posSetPayment(method,el) { posPayment=method; document.querySelectorAll('.pay-method').forEach(m=>m.classList.remove('active')); el?.classList.add('active'); }

function posRenderCart() {
  const itemsEl=document.getElementById('cart-items');
  const countEl=document.getElementById('cart-count');
  const btn=document.getElementById('checkout-btn');
  if(!itemsEl) return;
  if(posCart.length===0){
    itemsEl.innerHTML=`<div class="cart-empty"><div class="cart-empty-icon">🛒</div><div>Tap a product to add it</div></div>`;
    if(countEl) countEl.textContent='0 items';
    if(btn) btn.disabled=true;
    posRenderCartTotals(); return;
  }
  const total=posCart.reduce((s,i)=>s+i.qty,0);
  if(countEl) countEl.textContent=`${total} item${total!==1?'s':''}`;
  if(btn) btn.disabled=false;
  itemsEl.innerHTML=posCart.map(item=>`
    <div class="cart-item">
      <div style="flex:1;min-width:0"><div class="cart-item-name">${item.name}</div><div style="font-size:0.72rem;color:var(--gray-400)">${Utils.fmt(item.price)} each</div></div>
      <div class="qty-control">
        <button class="qty-btn" onclick="posUpdateQty('${item.productId}',-1)">−</button>
        <span class="qty-value">${item.qty}</span>
        <button class="qty-btn" onclick="posUpdateQty('${item.productId}',1)">+</button>
      </div>
      <div class="cart-item-price">${Utils.fmt(item.price*item.qty)}</div>
      <button class="btn btn-ghost btn-icon btn-sm" onclick="posRemoveItem('${item.productId}')" style="color:var(--red-500)">×</button>
    </div>`).join('');
  posRenderCartTotals();
}

function posRenderCartTotals() {
  const sub=posCart.reduce((s,i)=>s+i.price*i.qty,0);
  const disc=sub*(posDiscount/100);
  const tot=sub-disc;
  const el=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  el('c-subtotal',Utils.fmt(sub)); el('c-disc-amt',`−${Utils.fmt(disc)}`); el('c-total',Utils.fmt(tot));
}

function posClearCart() {
  if(posCart.length===0) return;
  Modal.confirm('Clear the cart?',()=>{ posCart=[]; posDiscount=0; const d=document.getElementById('pos-discount'); if(d)d.value=0; posRenderCart(); });
}

function posCompleteSale() {
  if(posCart.length===0) return;
  const sub=posCart.reduce((s,i)=>s+i.price*i.qty,0);
  const discAmt=sub*(posDiscount/100);
  const total=sub-discAmt;
  const profit=posCart.reduce((s,i)=>s+(i.price-i.buyPrice)*i.qty,0)-discAmt;
  const user=Store.getCurrentUser();
  const customer=posCustomer?Store.getCustomers().find(c=>c.id===posCustomer):null;
  const sale=Store.addSale({
    items:posCart.map(i=>({productId:i.productId,name:i.name,price:i.price,buyPrice:i.buyPrice,qty:i.qty})),
    subtotal:sub,discount:posDiscount,discountAmt:discAmt,total,profit,
    paymentMethod:posPayment,cashier:user?.name||'Cashier',
    customerId:posCustomer||null,customerName:customer?.name||''
  });
  showReceipt(sale);
  Toast.success('Sale completed! 🎉');
  setTimeout(()=>posRenderProducts(),100);
}

function showReceipt(sale) {
  const s=Store.getSettings();
  const payNames={cash:'Cash',mtn_momo:'MTN MoMo',airtel:'Airtel Money',card:'Card'};
  document.getElementById('receipt-content').innerHTML=`
    <div style="padding:1.5rem 1.5rem 0">
      <div class="receipt-shop-name">${s.shopName}</div>
      <div class="receipt-tagline">${s.address||''}</div>
      ${s.phone?`<div style="font-size:0.7rem;color:var(--gray-500);text-align:center;margin-bottom:0.25rem">${s.phone}</div>`:''}
      <hr class="receipt-divider"/>
      <div class="receipt-row"><span>Receipt #</span><span>${sale.id.slice(-8).toUpperCase()}</span></div>
      <div class="receipt-row"><span>Date</span><span>${Utils.datetime(sale.timestamp)}</span></div>
      <div class="receipt-row"><span>Cashier</span><span>${sale.cashier}</span></div>
      ${sale.customerName?`<div class="receipt-row"><span>Customer</span><span>${sale.customerName}</span></div>`:''}
      <hr class="receipt-divider"/>
      ${sale.items.map(i=>`<div class="receipt-row"><span>${i.name}</span><span>${Utils.fmt(i.price*i.qty)}</span></div><div class="receipt-row" style="color:var(--gray-400);font-size:0.72rem;margin-top:-0.2rem"><span>${i.qty} × ${Utils.fmt(i.price)}</span></div>`).join('')}
      <hr class="receipt-divider"/>
      <div class="receipt-row"><span>Subtotal</span><span>${Utils.fmt(sale.subtotal)}</span></div>
      ${sale.discount>0?`<div class="receipt-row"><span>Discount (${sale.discount}%)</span><span>−${Utils.fmt(sale.discountAmt)}</span></div>`:''}
      <div class="receipt-total-box">
        <div style="font-size:0.72rem;color:var(--indigo-500);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px">Total Paid</div>
        <div class="receipt-total-amount">${Utils.fmt(sale.total)}</div>
        <div style="font-size:0.75rem;color:var(--indigo-500);margin-top:4px">via ${payNames[sale.paymentMethod]||sale.paymentMethod}</div>
      </div>
      <div class="receipt-footer-text">${s.receiptMessage||'Thank you!'}</div>
      <div class="receipt-footer-text" style="margin-top:0.4rem">DukaPOS · SEMATECH DEVELOPERS</div>
    </div>`;
  document.getElementById('receipt-overlay').classList.remove('hidden');
}
function closeReceipt() { document.getElementById('receipt-overlay').classList.add('hidden'); }
function posNewSale() { closeReceipt(); posCart=[]; posDiscount=0; const d=document.getElementById('pos-discount'); if(d)d.value=0; posRenderCart(); posRenderProducts(); }
