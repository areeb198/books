import React, { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Minus, Plus, Trash2, User, CreditCard, Banknote, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

export default function POS() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);
  const [loadingSale, setLoadingSale] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    loadProducts();
    loadCustomers();
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    if (search) {
      const q = search.toLowerCase();
      setSearchResults(products.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.author?.toLowerCase().includes(q) ||
        p.publisher?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q) ||
        p.subject?.toLowerCase().includes(q) ||
        p.board?.toLowerCase().includes(q)
      ).slice(0, 40));
    } else {
      setSearchResults(products.slice(0, 40));
    }
  }, [search, products]);

  const loadProducts = async () => {
    const p = await api.products.search({});
    setProducts(p);
  };

  const loadCustomers = async () => {
    const c = await api.customers.search({});
    setCustomers(c);
  };

  const addToCart = (product) => {
    if (product.stock <= 0) return toast.error('Out of stock!');
    const existing = cart.find(i => i.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) return toast.error('Not enough stock');
      setCart(prev => prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart(prev => [...prev, {
        product_id: product.id,
        product_name: product.title,
        unit_price: product.sale_price,
        quantity: 1,
        stock: product.stock,
        discount: 0
      }]);
    }
    toast.success(`${product.title} added`, { duration: 1000 });
  };

  const updateQty = (productId, delta) => {
    setCart(prev => prev.map(i => {
      if (i.product_id !== productId) return i;
      const newQty = i.quantity + delta;
      if (newQty <= 0) return null;
      if (newQty > i.stock) { toast.error('Not enough stock'); return i; }
      return { ...i, quantity: newQty };
    }).filter(Boolean));
  };

  const removeItem = (productId) => {
    setCart(prev => prev.filter(i => i.product_id !== productId));
  };

  const subtotal = cart.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0);
  const totalDiscount = cart.reduce((sum, i) => sum + i.discount, 0) + Number(discount);
  const grandTotal = Math.max(0, subtotal - totalDiscount);

  const handlePayment = async () => {
    if (cart.length === 0) return toast.error('Cart is empty');
    if (paymentMethod === 'credit' && !selectedCustomer) return toast.error('Select customer for credit sale');

    const paid = paymentMethod === 'credit' ? 0 : (Number(amountPaid) || grandTotal);
    const change = paid - grandTotal;

    if (paymentMethod !== 'credit' && change < 0) {
      return toast.error('Insufficient amount');
    }

    setLoadingSale(true);
    try {
      const sale = {
        customer_id: selectedCustomer?.id || null,
        subtotal, discount: totalDiscount, total: grandTotal,
        payment_method: paymentMethod,
        amount_paid: paid,
        change_amount: Math.max(0, change),
        is_credit: paymentMethod === 'credit' ? 1 : 0,
        notes: '',
        items: cart.map(i => ({
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount,
          total: (i.unit_price * i.quantity) - i.discount
        }))
      };

      const result = await api.sales.create(sale);
      toast.success(`Sale completed! Invoice: ${result.invoice_number}`);
      setCart([]);
      setDiscount(0);
      setAmountPaid('');
      setSelectedCustomer(null);
      setPaymentMethod('cash');
      setShowPayModal(false);
      const refreshedProducts = await api.products.search({});
      setProducts(refreshedProducts);
      if (search) {
        const q = search.toLowerCase();
        const filtered = refreshedProducts.filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.author?.toLowerCase().includes(q) ||
          p.publisher?.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q) ||
          p.subject?.toLowerCase().includes(q) ||
          p.board?.toLowerCase().includes(q)
        );
        setSearchResults(filtered.slice(0, 40));
      } else {
        setSearchResults(refreshedProducts.slice(0, 40));
      }
      searchRef.current?.focus();
    } catch (err) {
      toast.error('Failed to process sale');
    } finally {
      setLoadingSale(false);
    }
  };

  return (
    <div className="pos-layout">
      <div className="pos-products">
        <div className="pos-search-bar">
          <input
            ref={searchRef}
            type="text"
            placeholder="Search products by name, author, SKU, barcode..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ fontSize: 14 }}
          />
        </div>
        <div className="pos-product-grid">
          {searchResults.map(p => (
            <div key={p.id} className="pos-product-card" onClick={() => addToCart(p)}>
              <div className="name">{p.title}</div>
              <div className="meta">
                {p.product_type === 'book' ? (p.author || p.publisher || p.board || '') : (p.brand || p.subject || '')}
              </div>
              <div className="price">Rs. {Number(p.sale_price).toLocaleString()}</div>
              <div className="stock">Stock: {p.stock}</div>
            </div>
          ))}
          {searchResults.length === 0 && (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <ShoppingCart />
              <h4>No products found</h4>
              <p>Search or scan to add items</p>
            </div>
          )}
        </div>
      </div>

      <div className="pos-cart">
        <div className="pos-cart-header">
          <h3><ShoppingCart size={16} style={{ marginRight: 6, verticalAlign: -3 }} /> Cart ({cart.length})</h3>
          {cart.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={() => setCart([])}>
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>

        <div className="pos-cart-items">
          {cart.length === 0 ? (
            <div className="empty-state">
              <ShoppingCart />
              <h4>Cart is empty</h4>
              <p>Click products to add</p>
            </div>
          ) : cart.map(item => (
            <div key={item.product_id} className="pos-cart-item">
              <div className="item-info">
                <div className="item-name">{item.product_name}</div>
                <div className="item-price">Rs. {item.unit_price} each</div>
              </div>
              <div className="qty-controls">
                <button className="qty-btn" onClick={() => updateQty(item.product_id, -1)}><Minus size={12} /></button>
                <span className="qty-value">{item.quantity}</span>
                <button className="qty-btn" onClick={() => updateQty(item.product_id, 1)}><Plus size={12} /></button>
              </div>
              <div className="item-total">Rs. {(item.unit_price * item.quantity).toLocaleString()}</div>
              <span className="remove-btn" onClick={() => removeItem(item.product_id)}>
                <Trash2 size={13} />
              </span>
            </div>
          ))}
        </div>

        <div className="pos-cart-footer">
          <div className="pos-totals">
            <div className="pos-total-row">
              <span>Subtotal</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>
            <div className="pos-total-row">
              <span>Discount</span>
              <span>- Rs. {totalDiscount.toLocaleString()}</span>
            </div>
            <div className="pos-total-row grand-total">
              <span>Total</span>
              <span>Rs. {grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-2 mb-3">
            <input
              className="form-input"
              type="number"
              placeholder="Discount (Rs.)"
              value={discount}
              min={0}
              max={subtotal}
              onChange={e => setDiscount(Math.max(0, Math.min(subtotal, Number(e.target.value) || 0)))}
              style={{ fontSize: 12 }}
            />
          </div>

          <button
            className="pos-pay-btn"
            disabled={cart.length === 0}
            onClick={() => setShowPayModal(true)}
          >
            PAY Rs. {grandTotal.toLocaleString()}
          </button>
        </div>
      </div>

      {showPayModal && (
        <div className="modal-overlay" onClick={() => !loadingSale && setShowPayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Process Payment</h3>
              <button className="modal-close" onClick={() => setShowPayModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Customer (optional)</label>
                <select
                  className="form-select"
                  value={selectedCustomer?.id || ''}
                  onChange={e => {
                    const c = customers.find(c => c.id === Number(e.target.value));
                    setSelectedCustomer(c || null);
                  }}
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div className="flex gap-2">
                  {['cash', 'card', 'credit'].map(m => (
                    <button
                      key={m}
                      className={`btn ${paymentMethod === m ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setPaymentMethod(m)}
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      {m === 'cash' && <Banknote size={15} />}
                      {m === 'card' && <CreditCard size={15} />}
                      {m === 'credit' && <User size={15} />}
                      {m.charAt(0).toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod !== 'credit' && (
                <div className="form-group">
                  <label className="form-label">Amount Paid</label>
                  <input
                    className="form-input"
                    type="number"
                    value={amountPaid}
                    onChange={e => setAmountPaid(e.target.value)}
                    placeholder={grandTotal.toString()}
                    autoFocus
                  />
                  {Number(amountPaid) > grandTotal && (
                    <div style={{ color: 'var(--accent-green)', fontSize: 12, marginTop: 4 }}>
                      Change: Rs. {(Number(amountPaid) - grandTotal).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              <div style={{
                background: 'var(--bg-tertiary)', borderRadius: 8, padding: 16, marginTop: 8,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Total Amount</span>
                <span style={{ fontSize: 22, fontWeight: 700 }}>Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowPayModal(false)} disabled={loadingSale}>Cancel</button>
              <button className="btn btn-success btn-lg" onClick={handlePayment} style={{ flex: 1 }} disabled={loadingSale}>
                <Check size={16} /> {loadingSale ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
