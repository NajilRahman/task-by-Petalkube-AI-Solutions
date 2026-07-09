import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login, register } = useAuth();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('shopper');
  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegisterMode) {
        await register(username, password, role);
      } else {
        await login(username, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setError(null);
    setUsername('');
    setPassword('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>{isRegisterMode ? 'Create Account' : 'Welcome'}</h2>
        <p className="subtitle">
          {isRegisterMode 
            ? 'Sign up to manage and view multi-store inventory' 
            : 'Login to view and update stock levels'}
        </p>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              placeholder="Username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Password"
            />
          </div>

          {isRegisterMode && (
            <div className="form-group">
              <label>Role</label>
              <div className="role-group">
                <div
                  className={`role-option ${role === 'shopper' ? 'selected' : ''}`}
                  onClick={() => setRole('shopper')}
                >
                  Shopper
                </div>
                <div
                  className={`role-option ${role === 'admin' ? 'selected' : ''}`}
                  onClick={() => setRole('admin')}
                >
                  Admin
                </div>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Processing...' : isRegisterMode ? 'Sign Up' : 'Log In'}
          </button>
        </form>

        <div className="auth-toggle">
          {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={toggleMode}>
            {isRegisterMode ? 'Log In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
