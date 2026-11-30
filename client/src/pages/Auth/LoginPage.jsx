import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Lock, ArrowRight, AlertCircle, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!email || !password) {
      return setError('Please enter both email and password.');
    }

    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate('/routes');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail, demoPass = 'password123') => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="screen no-bottom-nav">
      {/* Back button */}
      <div style={{ marginBottom: '24px' }}>
        <button className="back-button" onClick={() => navigate('/landing')}>
          <ArrowLeft size={22} />
        </button>
      </div>

      {/* Heading */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', color: '#111216', marginBottom: '8px' }}>
          Welcome back 👋
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
          Log in with your official BMSCE college account.
        </p>
      </div>

      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 14px',
          backgroundColor: 'var(--coral-light)',
          color: 'var(--coral)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          fontSize: '13px',
          fontWeight: 500
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="form-group">
          <label className="input-label">College Email</label>
          <div className="input-wrapper">
            <GraduationCap size={18} className="input-icon" />
            <input
              type="email"
              className="input-field has-icon"
              placeholder="dhanush@bmsce.ac.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="input-label">Password</label>
          <div className="input-wrapper">
            <Lock size={18} className="input-icon" />
            <input
              type="password"
              className="input-field has-icon"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ marginTop: '12px' }}>
          <button type="submit" className="btn-primary" disabled={loading}>
            <span>{loading ? 'Logging in...' : 'Log in'}</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </form>

      {/* Academic Review Quick Demo Accounts */}
      <div style={{ marginTop: '28px', padding: '14px', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          <Zap size={14} color="var(--blue)" />
          <span>DEMO STUDENT ACCOUNTS (PASS: password123)</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {[
            { label: 'Dhanush Pai (Male)', email: 'dhanush@bmsce.ac.in' },
            { label: 'Aisha (Female)', email: 'aisha@bmsce.ac.in' },
            { label: 'Sneha (Female)', email: 'sneha@bmsce.ac.in' },
            { label: 'Rahul (Male)', email: 'rahul@bmsce.ac.in' }
          ].map(d => (
            <button
              key={d.email}
              type="button"
              onClick={() => quickFill(d.email)}
              style={{
                fontSize: '11px',
                padding: '5px 9px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-primary)',
                cursor: 'pointer'
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div style={{ marginTop: 'auto', paddingTop: '24px', textAlign: 'center' }}>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Don't have an account yet?{' '}
          <span
            onClick={() => navigate('/register')}
            style={{ color: 'var(--blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            Register
          </span>
        </p>
      </div>
    </div>
  );
}
