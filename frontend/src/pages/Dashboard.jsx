import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, token, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [stocks, setStocks] = useState([]);
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [threshold, setThreshold] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [newProdName, setNewProdName] = useState('');
  const [newProdSku, setNewProdSku] = useState('');
  const [newStoreName, setNewStoreName] = useState('');

  const [adjProduct, setAdjProduct] = useState('');
  const [adjStore, setAdjStore] = useState('');
  const [adjQty, setAdjQty] = useState('');

  const [trProduct, setTrProduct] = useState('');
  const [trSource, setTrSource] = useState('');
  const [trDest, setTrDest] = useState('');
  const [trQty, setTrQty] = useState('');

  const fetchStocks = useCallback(async () => {
    try {
      const url = threshold !== '' ? `/api/stock?threshold=${threshold}` : '/api/stock';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStocks(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, [token, threshold]);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProducts(data);
        if (data.length > 0) {
          setAdjProduct(data[0]._id);
          setTrProduct(data[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const fetchStores = useCallback(async () => {
    try {
      const res = await fetch('/api/stores', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStores(data);
        if (data.length > 0) {
          setAdjStore(data[0]._id);
          setTrSource(data[0]._id);
          setTrDest(data[1]?._id || data[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchStocks(), fetchProducts(), fetchStores()]);
      setLoading(false);
    };
    loadAll();
  }, [fetchStocks, fetchProducts, fetchStores]);

  useEffect(() => {
    fetchStocks();
  }, [threshold, fetchStocks]);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 5000);
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newProdName, sku: newProdSku })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create product');

      showFeedback('success', `Product "${data.name}" added.`);
      setNewProdName('');
      setNewProdSku('');
      fetchProducts();
      fetchStocks();
    } catch (err) {
      showFeedback('danger', err.message);
    }
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newStoreName })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create store');

      showFeedback('success', `Store "${data.name}" added.`);
      setNewStoreName('');
      fetchStores();
      fetchStocks();
    } catch (err) {
      showFeedback('danger', err.message);
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/stock/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: adjProduct,
          storeId: adjStore,
          quantity: parseInt(adjQty, 10)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to adjust stock');

      showFeedback('success', 'Stock adjusted.');
      setAdjQty('');
      fetchStocks();
    } catch (err) {
      showFeedback('danger', err.message);
    }
  };

  const handleTransferStock = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/stock/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: trProduct,
          sourceStoreId: trSource,
          destStoreId: trDest,
          quantity: parseInt(trQty, 10)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to transfer stock');

      showFeedback('success', 'Stock transferred.');
      setTrQty('');
      fetchStocks();
    } catch (err) {
      showFeedback('danger', err.message);
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>Stock Movement Tracker</h1>
        <div className="user-info">
          <span>User: <strong>{user?.username}</strong> ({user?.role})</span>
          <button className="btn btn-secondary" onClick={logout} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}>
            Logout
          </button>
        </div>
      </header>

      <main className="content">
        {feedback.message && (
          <div className={`alert alert-${feedback.type}`}>
            {feedback.message}
          </div>
        )}

        <div className={isAdmin ? "dashboard-grid" : "dashboard-single"}>
          <div className="left-panel">
            <div className="card">
              <div className="table-controls">
                <h3>Stock Levels</h3>
                <div className="filter-group">
                  <label htmlFor="threshold-filter">Filter threshold:</label>
                  <input
                    id="threshold-filter"
                    type="number"
                    className="form-input filter-input"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    min="0"
                  />
                </div>
              </div>

              {loading ? (
                <p>Loading...</p>
              ) : stocks.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem' }}>
                  No stock records.
                </p>
              ) : (
                <div style={{ marginTop: '1rem' }}>
                  <table border="1" cellPadding="8" style={{ borderCollapse: 'collapse', width: '100%', border: '1px solid #d1d5db' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f3f4f6' }}>
                        <th style={{ textAlign: 'left' }}>Product</th>
                        <th style={{ textAlign: 'left' }}>SKU</th>
                        <th style={{ textAlign: 'left' }}>Store</th>
                        <th style={{ textAlign: 'left' }}>Quantity</th>
                        <th style={{ textAlign: 'left' }}>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stocks.map((stock) => (
                        <tr key={stock._id}>
                          <td>{stock.product?.name}</td>
                          <td>{stock.product?.sku}</td>
                          <td>{stock.store?.name}</td>
                          <td>{stock.quantity}</td>
                          <td>{new Date(stock.updatedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {isAdmin && (
            <div className="right-panel">
              <div className="card">
                <h3>Adjust Stock</h3>
                <form onSubmit={handleAdjustStock} className="admin-form">
                  <div className="form-group">
                    <label htmlFor="adj-product">Product</label>
                    <select
                      id="adj-product"
                      className="form-input"
                      value={adjProduct}
                      onChange={(e) => setAdjProduct(e.target.value)}
                      required
                    >
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="adj-store">Store</label>
                    <select
                      id="adj-store"
                      className="form-input"
                      value={adjStore}
                      onChange={(e) => setAdjStore(e.target.value)}
                      required
                    >
                      {stores.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="adj-qty">Quantity Change</label>
                    <input
                      id="adj-qty"
                      type="number"
                      className="form-input"
                      value={adjQty}
                      onChange={(e) => setAdjQty(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary">
                    Adjust
                  </button>
                </form>
              </div>

              <div className="card">
                <h3>Transfer Stock</h3>
                <form onSubmit={handleTransferStock} className="admin-form">
                  <div className="form-group">
                    <label htmlFor="tr-product">Product</label>
                    <select
                      id="tr-product"
                      className="form-input"
                      value={trProduct}
                      onChange={(e) => setTrProduct(e.target.value)}
                      required
                    >
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="tr-source">From</label>
                      <select
                        id="tr-source"
                        className="form-input"
                        value={trSource}
                        onChange={(e) => setTrSource(e.target.value)}
                        required
                      >
                        {stores.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="tr-dest">To</label>
                      <select
                        id="tr-dest"
                        className="form-input"
                        value={trDest}
                        onChange={(e) => setTrDest(e.target.value)}
                        required
                      >
                        {stores.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="tr-qty">Quantity</label>
                    <input
                      id="tr-qty"
                      type="number"
                      className="form-input"
                      value={trQty}
                      onChange={(e) => setTrQty(e.target.value)}
                      min="1"
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary">
                    Transfer
                  </button>
                </form>
              </div>

              <div className="card">
                <h3>Setup</h3>
                
                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Add Product</h4>
                <form onSubmit={handleCreateProduct} className="inline-form" style={{ marginBottom: '1rem' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Name"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="SKU"
                    value={newProdSku}
                    onChange={(e) => setNewProdSku(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-secondary">Add</button>
                </form>

                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Add Store</h4>
                <form onSubmit={handleCreateStore} className="inline-form">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Name"
                    value={newStoreName}
                    onChange={(e) => setNewStoreName(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-secondary">Add</button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
