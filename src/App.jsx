import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import {
  LayoutDashboard, Package, Search, Layers, ShoppingCart,
  Warehouse, Users, BarChart3, Settings, Minus, Square, X
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import POS from './pages/POS';
import BookSets from './pages/BookSets';
import Inventory from './pages/Inventory';
import Customers from './pages/Customers';
import SalesHistory from './pages/SalesHistory';
import Reports from './pages/Reports';
import SettingsPage from './pages/Settings';

const navItems = [
  { section: 'Main' },
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/pos', label: 'POS / Billing', icon: ShoppingCart },
  { section: 'Inventory' },
  { path: '/products', label: 'Products', icon: Package },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/sets', label: 'Book Sets', icon: Layers },
  { path: '/inventory', label: 'Stock', icon: Warehouse },
  { section: 'Business' },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/sales', label: 'Sales History', icon: BarChart3 },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
  { section: 'System' },
  { path: '/settings', label: 'Settings', icon: Settings },
];

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [lowStockCount, setLowStockCount] = React.useState(0);

  React.useEffect(() => {
    if (window.api) {
      window.api.reports.lowStock().then(items => {
        setLowStockCount(items.length);
      }).catch(() => {});
    }
  }, []);

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h1>Kitab Wala</h1>
        <span>Books & Stationery POS</span>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item, i) => {
          if (item.section) return <div key={i} className="nav-section">{item.section}</div>;
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <Icon />
              {item.label}
              {item.path === '/inventory' && lowStockCount > 0 && <span className="badge">{lowStockCount}</span>}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function TitleBar() {
  return (
    <div className="title-bar">
      <span className="title-bar-text">KITAB WALA POS</span>
      <div className="title-bar-controls">
        <button className="title-btn" onClick={() => window.api?.window?.minimize()}><Minus size={14} /></button>
        <button className="title-btn" onClick={() => window.api?.window?.maximize()}><Square size={12} /></button>
        <button className="title-btn close" onClick={() => window.api?.window?.close()}><X size={14} /></button>
      </div>
    </div>
  );
}

function Layout() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F1') { e.preventDefault(); navigate('/pos'); }
      if (e.key === 'F2') { e.preventDefault(); navigate('/products'); }
      if (e.key === 'F3') { e.preventDefault(); navigate('/search'); }
      if (e.key === 'F4') { e.preventDefault(); navigate('/customers'); }
      if (e.key === 'F5' && window.api) { e.preventDefault(); navigate('/'); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  return (
    <>
      <TitleBar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/products" element={<Products />} />
            <Route path="/search" element={<Products />} />
            <Route path="/sets" element={<BookSets />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/sales" element={<SalesHistory />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a2540',
            color: '#e8edf5',
            border: '1px solid #1e2d4a',
            fontSize: '13px',
          },
        }}
      />
    </BrowserRouter>
  );
}
