import React, { useState, useEffect } from 'react';
import { Search, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

export default function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);

  useEffect(() => { loadSales(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadSales(), 300);
    return () => clearTimeout(timer);
  }, [search, fromDate, toDate]);

  const loadSales = async () => {
    setLoading(true);
    try {
      const params = { search };
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      setSales(await api.sales.search(params));
    } catch (err) { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const viewSale = async (id) => {
    try {
      const sale = await api.sales.getById(id);
      setSelectedSale(sale);
    } catch (err) { toast.error('Failed to load sale details'); }
  };

  const totalSales = sales.reduce((sum, s) => sum + (s.total || 0), 0);

  return (
    <>
      <div className="page-header">
        <h2>Sales History</h2>
        <div className="page-header-actions">
          <div className="search-box">
            <Search />
            <input type="text" placeholder="Search invoice..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 220 }} />
          </div>
          <input className="form-input" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ width: 150, fontSize: 12 }} />
          <input className="form-input" type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ width: 150, fontSize: 12 }} />
        </div>
      </div>

      <div className="page-body">
        <div className="stats-grid" style={{ marginBottom: 16 }}>
          <div className="stat-card">
            <div className="stat-info">
              <div className="stat-label">Total Sales</div>
              <div className="stat-value">{sales.length}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-info">
              <div className="stat-label">Total Revenue</div>
              <div className="stat-value">Rs. {totalSales.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Customer</th>
                <th className="text-right">Subtotal</th>
                <th className="text-right">Discount</th>
                <th className="text-right">Total</th>
                <th>Payment</th>
                <th>Date</th>
                <th className="text-center">View</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 40 }}>No sales found</td></tr>
              ) : sales.map(s => (
                <tr key={s.id}>
                  <td className="font-medium">{s.invoice_number}</td>
                  <td>{s.customer_name || 'Walk-in'}</td>
                  <td className="text-right">Rs. {Number(s.subtotal || 0).toLocaleString()}</td>
                  <td className="text-right">- Rs. {Number(s.discount || 0).toLocaleString()}</td>
                  <td className="text-right font-medium">Rs. {Number(s.total || 0).toLocaleString()}</td>
                  <td>
                    <span className={`tag ${s.payment_method === 'cash' ? 'tag-green' : s.payment_method === 'credit' ? 'tag-red' : 'tag-blue'}`}>
                      {s.payment_method}
                    </span>
                  </td>
                  <td className="text-muted">{new Date(s.created_at).toLocaleDateString()}</td>
                  <td className="text-center">
                    <button className="btn btn-ghost btn-sm" onClick={() => viewSale(s.id)}><Eye size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSale && (
        <div className="modal-overlay" onClick={() => setSelectedSale(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invoice: {selectedSale.invoice_number}</h3>
              <button className="modal-close" onClick={() => setSelectedSale(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="flex gap-4 mb-3">
                <div>
                  <div className="text-sm text-muted">Customer</div>
                  <div className="font-medium">{selectedSale.customer_name || 'Walk-in'}</div>
                </div>
                <div>
                  <div className="text-sm text-muted">Date</div>
                  <div>{new Date(selectedSale.created_at).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-sm text-muted">Payment</div>
                  <span className={`tag ${selectedSale.payment_method === 'cash' ? 'tag-green' : 'tag-red'}`}>
                    {selectedSale.payment_method}
                  </span>
                </div>
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="text-right">Price</th>
                      <th className="text-center">Qty</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSale.items?.map((item, i) => (
                      <tr key={i}>
                        <td className="font-medium">{item.product_name}</td>
                        <td className="text-right">Rs. {item.unit_price}</td>
                        <td className="text-center">{item.quantity}</td>
                        <td className="text-right">Rs. {item.total?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 12, textAlign: 'right' }}>
                <div className="text-sm text-muted">Subtotal: Rs. {selectedSale.subtotal?.toLocaleString()}</div>
                <div className="text-sm text-muted">Discount: - Rs. {selectedSale.discount?.toLocaleString()}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>Total: Rs. {selectedSale.total?.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
