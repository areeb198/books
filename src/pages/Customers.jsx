import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

const emptyCustomer = {
  name: '', phone: '', email: '', address: '',
  customer_type: 'student', class_grade: '', board: '', credit_limit: ''
};

const classOptions = ['Nursery', 'KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '1st Year', '2nd Year'];

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ ...emptyCustomer });

  useEffect(() => { loadCustomers(); loadBoards(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadCustomers(), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCustomers = async () => {
    setLoading(true);
    try { setCustomers(await api.customers.search({ search })); }
    catch (err) { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const loadBoards = async () => { setBoards(await api.boards.all()); };

  const handleOpenNew = () => {
    setEditingCustomer(null);
    setForm({ ...emptyCustomer });
    setShowModal(true);
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name || '', phone: customer.phone || '',
      email: customer.email || '', address: customer.address || '',
      customer_type: customer.customer_type || 'student',
      class_grade: customer.class_grade || '', board: customer.board || '',
      credit_limit: customer.credit_limit || ''
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    try {
      if (editingCustomer) {
        await api.customers.update(editingCustomer.id, form);
        toast.success('Customer updated');
      } else {
        await api.customers.create(form);
        toast.success('Customer added');
      }
      setShowModal(false);
      loadCustomers();
    } catch (err) { toast.error('Failed to save'); }
  };

  const updateField = (field, value) => setForm(p => ({ ...p, [field]: value }));

  return (
    <>
      <div className="page-header">
        <h2>Customers</h2>
        <div className="page-header-actions">
          <div className="search-box">
            <Search />
            <input type="text" placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 240 }} />
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleOpenNew}>
            <Plus size={14} /> Add Customer
          </button>
        </div>
      </div>

      <div className="page-body">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Type</th>
                <th>Class</th>
                <th>Board</th>
                <th className="text-right">Credit Limit</th>
                <th className="text-right">Balance</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>Loading...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 40 }}>No customers found</td></tr>
              ) : customers.map(c => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td>{c.phone || '-'}</td>
                  <td><span className={`tag ${c.customer_type === 'student' ? 'tag-blue' : c.customer_type === 'school' ? 'tag-purple' : 'tag-cyan'}`}>{c.customer_type}</span></td>
                  <td>{c.class_grade || '-'}</td>
                  <td>{c.board || '-'}</td>
                  <td className="text-right">Rs. {Number(c.credit_limit || 0).toLocaleString()}</td>
                  <td className="text-right">
                    <span className={c.balance > 0 ? 'tag tag-red' : ''}>
                      Rs. {Number(c.balance || 0).toLocaleString()}
                    </span>
                  </td>
                  <td className="text-center">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(c)}><Edit size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="Customer name" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => updateField('phone', e.target.value)} placeholder="Phone number" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" value={form.email} onChange={e => updateField('email', e.target.value)} placeholder="Email" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.customer_type} onChange={e => updateField('customer_type', e.target.value)}>
                    <option value="student">Student</option>
                    <option value="parent">Parent</option>
                    <option value="school">School</option>
                    <option value="library">Library</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class</label>
                  <select className="form-select" value={form.class_grade} onChange={e => updateField('class_grade', e.target.value)}>
                    <option value="">Select</option>
                    {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Board</label>
                  <select className="form-select" value={form.board} onChange={e => updateField('board', e.target.value)}>
                    <option value="">Select</option>
                    {boards.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address} onChange={e => updateField('address', e.target.value)} rows={2} placeholder="Address" />
              </div>
              <div className="form-group">
                <label className="form-label">Credit Limit (Rs.)</label>
                <input className="form-input" type="number" value={form.credit_limit} onChange={e => updateField('credit_limit', e.target.value)} placeholder="0" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editingCustomer ? 'Update' : 'Add Customer'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
