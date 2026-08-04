import React, { useState, useEffect } from 'react';
import { Search, AlertTriangle, Package } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');

  useEffect(() => {
    loadProducts();
    loadLowStock();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadProducts(), 300);
    return () => clearTimeout(timer);
  }, [search, stockFilter]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = { search };
      let results = await api.products.search(params);
      if (stockFilter === 'low') results = results.filter(p => p.stock <= p.min_stock && p.stock > 0);
      else if (stockFilter === 'out') results = results.filter(p => p.stock <= 0);
      else if (stockFilter === 'ok') results = results.filter(p => p.stock > p.min_stock);
      setProducts(results);
    } catch (err) { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const loadLowStock = async () => {
    try {
      const results = await api.reports.lowStock();
      setLowStock(results);
    } catch (err) { console.error(err); }
  };

  const totalValue = products.reduce((sum, p) => sum + (p.purchase_price * p.stock), 0);
  const totalRetail = products.reduce((sum, p) => sum + (p.sale_price * p.stock), 0);

  return (
    <>
      <div className="page-header">
        <h2>Inventory Management</h2>
        <div className="page-header-actions">
          <div className="search-box">
            <Search />
            <input type="text" placeholder="Search stock..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 240 }} />
          </div>
        </div>
      </div>

      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><Package /></div>
            <div className="stat-info">
              <div className="stat-label">Total Items</div>
              <div className="stat-value">{products.length}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><AlertTriangle /></div>
            <div className="stat-info">
              <div className="stat-label">Low Stock</div>
              <div className="stat-value">{lowStock.length}</div>
              <div className="stat-sub">Below minimum level</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><Package /></div>
            <div className="stat-info">
              <div className="stat-label">Stock Value (Cost)</div>
              <div className="stat-value">Rs. {totalValue.toLocaleString()}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><Package /></div>
            <div className="stat-info">
              <div className="stat-label">Stock Value (Retail)</div>
              <div className="stat-value">Rs. {totalRetail.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-3">
          {[
            { key: '', label: 'All' },
            { key: 'low', label: 'Low Stock' },
            { key: 'out', label: 'Out of Stock' },
            { key: 'ok', label: 'In Stock' }
          ].map(f => (
            <button
              key={f.key}
              className={`btn btn-sm ${stockFilter === f.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setStockFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Type</th>
                <th>SKU</th>
                <th className="text-center">Current Stock</th>
                <th className="text-center">Min Stock</th>
                <th>Status</th>
                <th className="text-right">Cost Value</th>
                <th className="text-right">Retail Value</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 40 }}>No products found</td></tr>
              ) : products.map(p => (
                <tr key={p.id}>
                  <td className="font-medium">{p.title}</td>
                  <td><span className={`tag ${p.product_type === 'book' ? 'tag-blue' : 'tag-cyan'}`}>{p.product_type}</span></td>
                  <td className="text-muted">{p.sku || '-'}</td>
                  <td className="text-center">
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{p.stock}</span>
                  </td>
                  <td className="text-center text-muted">{p.min_stock}</td>
                  <td>
                    {p.stock <= 0 ? (
                      <span className="tag tag-red">Out of Stock</span>
                    ) : p.stock <= p.min_stock ? (
                      <span className="tag tag-orange">Low Stock</span>
                    ) : (
                      <span className="tag tag-green">In Stock</span>
                    )}
                  </td>
                  <td className="text-right">Rs. {(p.purchase_price * p.stock).toLocaleString()}</td>
                  <td className="text-right">Rs. {(p.sale_price * p.stock).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
