import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const api = window.api;

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [boards, setBoards] = useState([]);
  const [publishers, setPublishers] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [newCatType, setNewCatType] = useState('stationery');
  const [newBoard, setNewBoard] = useState('');
  const [newPub, setNewPub] = useState({ name: '', contact: '', phone: '', address: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setCategories(await api.categories.all());
    setBoards(await api.boards.all());
    setPublishers(await api.publishers.all());
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    try {
      await api.categories.create({ name: newCat, type: newCatType });
      setNewCat('');
      loadData();
      toast.success('Category added');
    } catch (err) { toast.error('Failed to add category'); }
  };

  const addBoard = async () => {
    if (!newBoard.trim()) return;
    try {
      await api.boards.create({ name: newBoard });
      setNewBoard('');
      loadData();
      toast.success('Board added');
    } catch (err) { toast.error('Failed to add board'); }
  };

  const addPublisher = async () => {
    if (!newPub.name.trim()) return;
    try {
      await api.publishers.create(newPub);
      setNewPub({ name: '', contact: '', phone: '', address: '' });
      loadData();
      toast.success('Publisher added');
    } catch (err) { toast.error('Failed to add publisher'); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Settings</h2>
      </div>
      <div className="page-body">
        <div className="flex gap-2 mb-4">
          {[
            { key: 'categories', label: 'Categories' },
            { key: 'boards', label: 'Boards' },
            { key: 'publishers', label: 'Publishers' },
          ].map(t => (
            <button
              key={t.key}
              className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'categories' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3>Add Category</h3></div>
              <div className="card-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input className="form-input" value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="Category name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={newCatType} onChange={e => setNewCatType(e.target.value)}>
                      <option value="book">Book</option>
                      <option value="stationery">Stationery</option>
                      <option value="notebook">Notebook</option>
                    </select>
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={addCategory}><Plus size={14} /> Add</button>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3>Existing Categories</h3></div>
              <div className="table-container">
                <table className="table">
                  <thead><tr><th>Name</th><th>Type</th></tr></thead>
                  <tbody>
                    {categories.map(c => (
                      <tr key={c.id}>
                        <td className="font-medium">{c.name}</td>
                        <td><span className="tag tag-blue">{c.type}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'boards' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3>Add Board</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label className="form-label">Board Name</label>
                  <input className="form-input" value={newBoard} onChange={e => setNewBoard(e.target.value)} placeholder="e.g. Punjab Board" />
                </div>
                <button className="btn btn-primary btn-sm" onClick={addBoard}><Plus size={14} /> Add</button>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3>Existing Boards</h3></div>
              <div className="table-container">
                <table className="table">
                  <thead><tr><th>Name</th></tr></thead>
                  <tbody>
                    {boards.map(b => (
                      <tr key={b.id}><td className="font-medium">{b.name}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'publishers' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3>Add Publisher</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label className="form-label">Publisher Name *</label>
                  <input className="form-input" value={newPub.name} onChange={e => setNewPub(p => ({...p, name: e.target.value}))} placeholder="Publisher name" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input" value={newPub.contact} onChange={e => setNewPub(p => ({...p, contact: e.target.value}))} placeholder="Contact" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={newPub.phone} onChange={e => setNewPub(p => ({...p, phone: e.target.value}))} placeholder="Phone" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={newPub.address} onChange={e => setNewPub(p => ({...p, address: e.target.value}))} placeholder="Address" />
                </div>
                <button className="btn btn-primary btn-sm" onClick={addPublisher}><Plus size={14} /> Add</button>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3>Existing Publishers</h3></div>
              <div className="table-container">
                <table className="table">
                  <thead><tr><th>Name</th><th>Contact</th><th>Phone</th></tr></thead>
                  <tbody>
                    {publishers.map(p => (
                      <tr key={p.id}>
                        <td className="font-medium">{p.name}</td>
                        <td>{p.contact || '-'}</td>
                        <td>{p.phone || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
