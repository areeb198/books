import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

const emptyProduct = {
  product_type: 'book', title: '', author: '', publisher: '', isbn: '', sku: '',
  barcode: '', board: '', class_grade: '', subject: '', edition: '', brand: '',
  category_id: '', purchase_price: '', sale_price: '', stock: '', min_stock: '5', unit: 'piece'
};

const classOptions = [
  'Nursery', 'KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
  '1st Year', '2nd Year', '1st Semester', '2nd Semester', '3rd Semester', '4th Semester',
  '5th Semester', '6th Semester', '7th Semester', '8th Semester'
];

const subjectOptions = [
  'Mathematics', 'English', 'Urdu', 'Science', 'Social Studies', 'Islamiyat',
  'Computer Science', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Accounting',
  'Business Studies', 'Pakistan Studies', 'General Knowledge', 'Arabic', 'Others'
];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ ...emptyProduct });
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ product_type: '', board: '', class_grade: '' });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadCategories();
    loadBoards();
    searchProducts();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchProducts(), 300);
    return () => clearTimeout(timer);
  }, [search, filters]);

  const loadCategories = async () => {
    const cats = await api.categories.all();
    setCategories(cats);
  };

  const loadBoards = async () => {
    const b = await api.boards.all();
    setBoards(b);
  };

  const searchProducts = async () => {
    setLoading(true);
    try {
      const params = { search };
      if (filters.product_type) params.product_type = filters.product_type;
      if (filters.board) params.board = filters.board;
      if (filters.class_grade) params.class_grade = filters.class_grade;
      const results = await api.products.search(params);
      setProducts(results);
    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNew = () => {
    setEditingProduct(null);
    setForm({ ...emptyProduct });
    setShowModal(true);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setForm({
      product_type: product.product_type || 'book',
      title: product.title || '', author: product.author || '',
      publisher: product.publisher || '', isbn: product.isbn || '',
      sku: product.sku || '', barcode: product.barcode || '',
      board: product.board || '', class_grade: product.class_grade || '',
      subject: product.subject || '', edition: product.edition || '',
      brand: product.brand || '', category_id: product.category_id || '',
      purchase_price: product.purchase_price || '',
      sale_price: product.sale_price || '', stock: product.stock || '',
      min_stock: product.min_stock || '5', unit: product.unit || 'piece'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return toast.error('Title is required');
    if (!form.sale_price) return toast.error('Sale price is required');

    try {
      if (editingProduct) {
        await api.products.update(editingProduct.id, form);
        toast.success('Product updated');
      } else {
        await api.products.create(form);
        toast.success('Product added');
      }
      setShowModal(false);
      searchProducts();
    } catch (err) {
      toast.error('Failed to save product');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.products.delete(id);
      toast.success('Product deleted');
      searchProducts();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <>
      <div className="page-header">
        <h2>Products</h2>
        <div className="page-header-actions">
          <div className="search-box">
            <Search />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 260 }}
            />
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setShowFilters(!showFilters)}>
            <Filter size={14} /> Filters
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleOpenNew}>
            <Plus size={14} /> Add Product
          </button>
        </div>
      </div>

      <div className="page-body">
        {showFilters && (
          <div className="card mb-3 fade-in">
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={filters.product_type} onChange={e => setFilters(p => ({...p, product_type: e.target.value}))}>
                    <option value="">All Types</option>
                    <option value="book">Book</option>
                    <option value="stationery">Stationery</option>
                    <option value="notebook">Notebook</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Board</label>
                  <select className="form-select" value={filters.board} onChange={e => setFilters(p => ({...p, board: e.target.value}))}>
                    <option value="">All Boards</option>
                    {boards.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class</label>
                  <select className="form-select" value={filters.class_grade} onChange={e => setFilters(p => ({...p, class_grade: e.target.value}))}>
                    <option value="">All Classes</option>
                    {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Author / Brand</th>
                <th>Board</th>
                <th>Class</th>
                <th>Subject</th>
                <th className="text-right">Purchase</th>
                <th className="text-right">Sale</th>
                <th className="text-center">Stock</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={10} className="text-center text-muted" style={{ padding: 40 }}>No products found</td></tr>
              ) : products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="font-medium">{p.title}</div>
                    {p.sku && <div className="text-sm text-muted">SKU: {p.sku}</div>}
                  </td>
                  <td>
                    <span className={`tag ${p.product_type === 'book' ? 'tag-blue' : p.product_type === 'notebook' ? 'tag-purple' : 'tag-cyan'}`}>
                      {p.product_type}
                    </span>
                  </td>
                  <td>{p.product_type === 'book' ? (p.author || '-') : (p.brand || '-')}</td>
                  <td>{p.board || '-'}</td>
                  <td>{p.class_grade || '-'}</td>
                  <td>{p.subject || '-'}</td>
                  <td className="text-right">Rs. {Number(p.purchase_price || 0).toLocaleString()}</td>
                  <td className="text-right font-medium">Rs. {Number(p.sale_price || 0).toLocaleString()}</td>
                  <td className="text-center">
                    <span className={`tag ${p.stock <= 0 ? 'tag-red' : p.stock <= p.min_stock ? 'tag-orange' : 'tag-green'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="text-center">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(p)}><Edit size={14} /></button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(p.id)}><Trash2 size={14} style={{color:'var(--accent-red)'}} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row mb-3">
                <div className="form-group">
                  <label className="form-label">Product Type *</label>
                  <select className="form-select" value={form.product_type} onChange={e => updateField('product_type', e.target.value)}>
                    <option value="book">Book</option>
                    <option value="stationery">Stationery</option>
                    <option value="notebook">Notebook</option>
                    <option value="art">Art & Craft</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category_id} onChange={e => updateField('category_id', e.target.value)}>
                    <option value="">Select Category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Title / Name *</label>
                <input className="form-input" value={form.title} onChange={e => updateField('title', e.target.value)} placeholder="Enter product title" />
              </div>

              {form.product_type === 'book' ? (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Author</label>
                      <input className="form-input" value={form.author} onChange={e => updateField('author', e.target.value)} placeholder="Author name" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Publisher</label>
                      <input className="form-input" value={form.publisher} onChange={e => updateField('publisher', e.target.value)} placeholder="Publisher name" />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">ISBN</label>
                      <input className="form-input" value={form.isbn} onChange={e => updateField('isbn', e.target.value)} placeholder="ISBN number" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Edition / Year</label>
                      <input className="form-input" value={form.edition} onChange={e => updateField('edition', e.target.value)} placeholder="e.g. 2024-25" />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Board / University</label>
                      <select className="form-select" value={form.board} onChange={e => updateField('board', e.target.value)}>
                        <option value="">Select Board</option>
                        {boards.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class / Grade</label>
                      <select className="form-select" value={form.class_grade} onChange={e => updateField('class_grade', e.target.value)}>
                        <option value="">Select Class</option>
                        {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <select className="form-select" value={form.subject} onChange={e => updateField('subject', e.target.value)}>
                        <option value="">Select Subject</option>
                        {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Brand</label>
                    <input className="form-input" value={form.brand} onChange={e => updateField('brand', e.target.value)} placeholder="Brand name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={form.unit} onChange={e => updateField('unit', e.target.value)}>
                      <option value="piece">Piece</option>
                      <option value="dozen">Dozen</option>
                      <option value="box">Box</option>
                      <option value="pack">Pack</option>
                      <option value="ream">Ream</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SKU</label>
                  <input className="form-input" value={form.sku} onChange={e => updateField('sku', e.target.value)} placeholder="Stock keeping unit" />
                </div>
                <div className="form-group">
                  <label className="form-label">Barcode</label>
                  <input className="form-input" value={form.barcode} onChange={e => updateField('barcode', e.target.value)} placeholder="Barcode (optional)" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Purchase Price (Rs.) *</label>
                  <input className="form-input" type="number" value={form.purchase_price} onChange={e => updateField('purchase_price', e.target.value)} placeholder="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Sale Price (Rs.) *</label>
                  <input className="form-input" type="number" value={form.sale_price} onChange={e => updateField('sale_price', e.target.value)} placeholder="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock *</label>
                  <input className="form-input" type="number" value={form.stock} onChange={e => updateField('stock', e.target.value)} placeholder="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Stock</label>
                  <input className="form-input" type="number" value={form.min_stock} onChange={e => updateField('min_stock', e.target.value)} placeholder="5" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>
                {editingProduct ? 'Update Product' : 'Add Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
