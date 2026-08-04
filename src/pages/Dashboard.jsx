import React, { useState, useEffect } from 'react';
import {
  Package, ShoppingCart, Users, AlertTriangle, TrendingUp, DollarSign
} from 'lucide-react';

const api = window.api;

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await api.dashboard.stats();
      setStats(data);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="page-body"><p className="text-muted">Loading...</p></div>;
  if (!stats) return <div className="page-body"><p className="text-muted">No data</p></div>;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <div className="page-header-actions">
          <span className="text-sm text-muted">
            {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
      </div>
      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><ShoppingCart /></div>
            <div className="stat-info">
              <div className="stat-label">Today Sales</div>
              <div className="stat-value">Rs. {(stats.todaySalesTotal || 0).toLocaleString()}</div>
              <div className="stat-sub">{stats.todaySalesCount} transactions</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><TrendingUp /></div>
            <div className="stat-info">
              <div className="stat-label">Monthly Sales</div>
              <div className="stat-value">Rs. {(stats.monthSalesTotal || 0).toLocaleString()}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><Package /></div>
            <div className="stat-info">
              <div className="stat-label">Total Products</div>
              <div className="stat-value">{stats.totalProducts}</div>
              <div className="stat-sub">{stats.totalStock} in stock</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><AlertTriangle /></div>
            <div className="stat-info">
              <div className="stat-label">Low Stock Items</div>
              <div className="stat-value">{stats.lowStock}</div>
              <div className="stat-sub">Need reorder</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><Users /></div>
            <div className="stat-info">
              <div className="stat-label">Customers</div>
              <div className="stat-value">{stats.totalCustomers}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><DollarSign /></div>
            <div className="stat-info">
              <div className="stat-label">Pending Credits</div>
              <div className="stat-value">Rs. {(stats.pendingCredits || 0).toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h3>Recent Sales</h3>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Customer</th>
                    <th className="text-right">Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentSales?.length > 0 ? stats.recentSales.map(sale => (
                    <tr key={sale.id}>
                      <td className="font-medium">{sale.invoice_number}</td>
                      <td>{sale.customer_name || 'Walk-in'}</td>
                      <td className="text-right font-medium">Rs. {sale.total?.toLocaleString()}</td>
                      <td className="text-muted">{new Date(sale.created_at).toLocaleDateString()}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} className="text-center text-muted" style={{ padding: 20 }}>No sales yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Top Selling Items (30 days)</h3>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="text-right">Qty Sold</th>
                    <th className="text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.topProducts?.length > 0 ? stats.topProducts.map((item, i) => (
                    <tr key={i}>
                      <td className="font-medium">{item.product_name}</td>
                      <td className="text-right">{item.total_qty}</td>
                      <td className="text-right font-medium">Rs. {item.total_amount?.toLocaleString()}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={3} className="text-center text-muted" style={{ padding: 20 }}>No sales data yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
