import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Layers, Package } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

const classOptions = [
  'Nursery', 'KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
  '1st Year', '2nd Year'
];

export default function BookSets() {
  const [sets, setSets] = useState([]);
  const [products, setProducts] = useState([]);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [search, setSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const [form, setForm] = useState({
    name: '', board: '', class_grade: '', description: '',
    set_price: '', items: []
  });

  useEffect(() => {
    loadSets();
    loadProducts();
    loadBoards();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadSets(), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadSets = async () => {
    setLoading(true);
    try {
      const results = await api.sets.search({ search });
      setSets(results);
    } catch (err) { toast.error('Failed to load sets'); }
    finally { setLoading(false); }
  };

  const loadProducts = async () => {
    const p = await api.products.search({});
    setProducts(p);
  };

  const loadBoards = async () => {
    const b = await api.boards.all();
    setBoards(b);
  };

  const handleOpenNew = () => {
    setEditingSet(null);
    setForm({ name: '', board: '', class_grade: '', description: '', set_price: '', items: [] });
    setProductSearch('');
    setShowModal(true);
  };

  const handleEdit = async (set) => {
    try {
      const fullSet = await api.sets.getById(set.id);
      setEditingSet(fullSet);
      setForm({
        name: fullSet.name,
        board: fullSet.board || '',
        class_grade: fullSet.class_grade || '',
        description: fullSet.description || '',
        set_price: fullSet.set_price || '',
        items: fullSet.items?.map(i => ({
          product_id: i.product_id,
          product_name: i.title,
          quantity: i.quantity,
          unit_price: i.sale_price
        })) || []
      });
      setShowModal(true);
    } catch (err) { toast.error('Failed to load set details'); }
  };

  const addProductToSet = (product) => {
    if (form.items.find(i => i.product_id === product.id)) return toast.error('Already in set');
    setForm(prev => ({
      ...prev,
      items: [...prev.items, {
        product_id: product.id,
        product_name: product.title,
        quantity: 1,
        unit_price: product.sale_price
      }]
    }));
    setProductSearch('');
  };

  const updateSetItemQty = (productId, qty) => {
    if (qty <= 0) {
      setForm(prev => ({ ...prev, items: prev.items.filter(i => i.product_id !== productId) }));
    } else {
      setForm(prev => ({
        ...prev,
        items: prev.items.map(i => i.product_id === productId ? { ...i, quantity: qty } : i)
      }));
    }
  };

  const totalIndividual = form.items.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0);
  const filteredProducts = products.filter(p =>
    p.stock > 0 && (
      p.title.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.sku?.toLowerCase().includes(productSearch.toLowerCase())
    )
  ).slice(0, 10);

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Set name is required');
    if (form.items.length === 0) return toast.error('Add at least one item');

    const setData = {
      ...form,
      total_individual_price: totalIndividual,
      set_price: Number(form.set_price) || totalIndividual,
      discount_amount: totalIndividual - (Number(form.set_price) || totalIndividual)
    };

    try {
      if (editingSet) {
        await api.sets.update(editingSet.id, setData);
        toast.success('Set updated');
      } else {
        await api.sets.create(setData);
        toast.success('Set created');
      }
      setShowModal(false);
      loadSets();
    } catch (err) { toast.error('Failed to save set'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this set?')) return;
    try {
      await api.sets.delete(id);
      toast.success('Set deleted');
      loadSets();
    } catch (err) { toast.error('Failed to delete'); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Book Sets & Bundles</h2>
        <div className="page-header-actions">
          <div className="search-box">
            <Search />
            <input type="text" placeholder="Search sets..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 240 }} />
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleOpenNew}>
            <Plus size={14} /> Create Set
          </button>
        </div>
      </div>

      <div className="page-body">
        {loading ? (
          <p className="text-muted">Loading...</p>
        ) : sets.length === 0 ? (
          <div className="empty-state">
            <Layers />
            <h4>No book sets created</h4>
            <p>Create bundled sets for students</p>
          </div>
        ) : (
          <div className="grid-3">
            {sets.map(s => (
              <div key={s.id} className="card">
                <div className="card-header">
                  <h3 style={{ fontSize: 14 }}>{s.name}</h3>
                  <div className="flex gap-2">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(s)}><Edit size={13} /></button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(s.id)}><Trash2 size={13} style={{color:'var(--accent-red)'}} /></button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="flex gap-3 mb-2">
                    {s.board && <span className="tag tag-blue">{s.board}</span>}
                    {s.class_grade && <span className="tag tag-purple">{s.class_grade}</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                    <Package size={12} style={{ verticalAlign: -1, marginRight: 4 }} /> Items in set
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-sm text-muted">Individual: Rs. {Number(s.total_individual_price || 0).toLocaleString()}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-green)' }}>
                        Rs. {Number(s.set_price || 0).toLocaleString()}
                      </div>
                    </div>
                    {s.discount_amount > 0 && (
                      <span className="tag tag-green">Save Rs. {s.discount_amount}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingSet ? 'Edit Set' : 'Create Book Set'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Set Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="e.g. Class 5 Complete Set" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Board</label>
                  <select className="form-select" value={form.board} onChange={e => setForm(p => ({...p, board: e.target.value}))}>
                    <option value="">Select Board</option>
                    {boards.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class / Grade</label>
                  <select className="form-select" value={form.class_grade} onChange={e => setForm(p => ({...p, class_grade: e.target.value}))}>
                    <option value="">Select Class</option>
                    {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Set Price (Rs.)</label>
                  <input className="form-input" type="number" value={form.set_price} onChange={e => setForm(p => ({...p, set_price: e.target.value}))} placeholder={totalIndividual.toString()} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} placeholder="Set description..." rows={2} />
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14, marginTop: 8 }}>
                <label className="form-label" style={{ marginBottom: 8, display: 'block' }}>Add Products to Set</label>
                <div className="search-box mb-2">
                  <Search />
                  <input
                    type="text"
                    placeholder="Search products to add..."
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                  />
                </div>
                {productSearch && filteredProducts.length > 0 && (
                  <div className="card mb-2" style={{ maxHeight: 150, overflow: 'auto' }}>
                    {filteredProducts.map(p => (
                      <div
                        key={p.id}
                        style={{ padding: '6px 12px', cursor: 'pointer', fontSize: 12, borderBottom: '1px solid var(--border-color)' }}
                        className="fade-in"
                        onMouseEnter={e => e.target.style.background = 'var(--bg-tertiary)'}
                        onMouseLeave={e => e.target.style.background = ''}
                        onClick={() => addProductToSet(p)}
                      >
                        <span className="font-medium">{p.title}</span>
                        <span className="text-muted" style={{ marginLeft: 8 }}>Rs. {p.sale_price} | Stock: {p.stock}</span>
                      </div>
                    ))}
                  </div>
                )}

                {form.items.length > 0 && (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th className="text-right">Price</th>
                          <th className="text-center">Qty</th>
                          <th className="text-right">Total</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {form.items.map(item => (
                          <tr key={item.product_id}>
                            <td className="font-medium">{item.product_name}</td>
                            <td className="text-right">Rs. {item.unit_price}</td>
                            <td className="text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button className="qty-btn" onClick={() => updateSetItemQty(item.product_id, item.quantity - 1)} style={{ width: 22, height: 22 }}>-</button>
                                <span>{item.quantity}</span>
                                <button className="qty-btn" onClick={() => updateSetItemQty(item.product_id, item.quantity + 1)} style={{ width: 22, height: 22 }}>+</button>
                              </div>
                            </td>
                            <td className="text-right">Rs. {item.unit_price * item.quantity}</td>
                            <td><button className="btn btn-ghost btn-sm" onClick={() => updateSetItemQty(item.product_id, 0)}><Trash2 size={12} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex justify-between items-center mt-3" style={{ padding: '8px 0' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Individual Total:</span>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>Rs. {totalIndividual.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>
                {editingSet ? 'Update Set' : 'Create Set'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
