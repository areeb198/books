import React, { useState, useEffect } from 'react';
import { BarChart3, Calendar, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

export default function Reports() {
  const [activeTab, setActiveTab] = useState('overview');
  const [fromDate, setFromDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailySales, setDailySales] = useState([]);
  const [categorySales, setCategorySales] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadReport();
  }, [activeTab, fromDate, toDate]);

  const loadReport = async () => {
    setLoading(true);
    try {
      if (activeTab === 'daily') {
        setDailySales(await api.reports.salesByDate({ from_date: fromDate, to_date: toDate }));
      } else if (activeTab === 'category') {
        setCategorySales(await api.reports.salesByCategory({ from_date: fromDate, to_date: toDate }));
      } else if (activeTab === 'lowstock') {
        setLowStock(await api.reports.lowStock());
      }
    } catch (err) { toast.error('Failed to load report'); }
    finally { setLoading(false); }
  };

  const tabs = [
    { key: 'daily', label: 'Daily Sales', icon: Calendar },
    { key: 'category', label: 'Category Sales', icon: BarChart3 },
    { key: 'lowstock', label: 'Low Stock Alert', icon: AlertTriangle },
  ];

  return (
    <>
      <div className="page-header">
        <h2>Reports</h2>
        <div className="page-header-actions">
          <input className="form-input" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ width: 150, fontSize: 12 }} />
          <input className="form-input" type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ width: 150, fontSize: 12 }} />
        </div>
      </div>

      <div className="page-body">
        <div className="flex gap-2 mb-4">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setActiveTab(t.key)}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'daily' && (
          <div className="card">
            <div className="card-header"><h3>Daily Sales Report</h3></div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="text-center">Transactions</th>
                    <th className="text-right">Total Sales</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={3} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
                  ) : dailySales.length === 0 ? (
                    <tr><td colSpan={3} className="text-center text-muted" style={{ padding: 40 }}>No data for this period</td></tr>
                  ) : dailySales.map(d => (
                    <tr key={d.date}>
                      <td className="font-medium">{new Date(d.date).toLocaleDateString()}</td>
                      <td className="text-center">{d.count}</td>
                      <td className="text-right font-medium">Rs. {Number(d.total || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'category' && (
          <div className="card">
            <div className="card-header"><h3>Category-wise Sales</h3></div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="text-center">Items Sold</th>
                    <th className="text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={3} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
                  ) : categorySales.length === 0 ? (
                    <tr><td colSpan={3} className="text-center text-muted" style={{ padding: 40 }}>No data for this period</td></tr>
                  ) : categorySales.map(c => (
                    <tr key={c.category_id}>
                      <td className="font-medium">{c.category_name}</td>
                      <td className="text-center">{c.count}</td>
                      <td className="text-right font-medium">Rs. {Number(c.total || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'lowstock' && (
          <div className="card">
            <div className="card-header"><h3>Low Stock Items</h3></div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="text-center">Current Stock</th>
                    <th className="text-center">Min Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
                  ) : lowStock.length === 0 ? (
                    <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 40 }}>All items are well stocked!</td></tr>
                  ) : lowStock.map(p => (
                    <tr key={p.id}>
                      <td className="font-medium">{p.title}</td>
                      <td>{p.category_name || '-'}</td>
                      <td className="text-center">
                        <span style={{ fontSize: 14, fontWeight: 600, color: p.stock <= 0 ? 'var(--accent-red)' : 'var(--accent-orange)' }}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="text-center text-muted">{p.min_stock}</td>
                      <td>
                        {p.stock <= 0 ? (
                          <span className="tag tag-red">Out of Stock</span>
                        ) : (
                          <span className="tag tag-orange">Low Stock</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
