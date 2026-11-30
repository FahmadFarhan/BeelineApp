import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState('female'); // for testing women-only easily
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      return setError('Please enter your full name.');
    }
    if (!email.trim() || !email.toLowerCase().endsWith('@bmsce.ac.in')) {
      return setError('Please enter your valid college email ending with @bmsce.ac.in');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const res = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        gender
      });

      // Navigate to verification screen with email and dev code
      navigate('/verify', {
        state: {
          email: email.trim().toLowerCase(),
          name: name.trim(),
          devCode: res.devVerificationCode
        }
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen no-bottom-nav">
      {/* Back button */}
      <div style={{ marginBottom: '24px' }}>
        <button className="back-button" onClick={() => navigate('/landing')}>
          <ArrowLeft size={22} />
        </button>
      </div>

      {/* Title */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', color: '#111216', marginBottom: '8px' }}>
          Welcome 👋
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
          Let's get you ready for your first shared ride.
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
          <label className="input-label">Full Name</label>
          <div className="input-wrapper">
            <User size={18} className="input-icon" />
            <input
              type="text"
              className="input-field has-icon"
              placeholder="e.g. Dhanush Pai"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>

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
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            We'll use your college email to verify you.
          </span>
        </div>

        <div className="form-group">
          <label className="input-label">Gender (Private — for Women-Only ride matching)</label>
          <select
            className="input-field"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            style={{ appearance: 'auto' }}
          >
            <option value="female">Female (Eligible for Women-Only pools)</option>
            <option value="male">Male</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>

        <div className="form-group">
          <label className="input-label">Password</label>
          <div className="input-wrapper">
            <Lock size={18} className="input-icon" />
            <input
              type="password"
              className="input-field has-icon"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="input-label">Confirm Password</label>
          <div className="input-wrapper">
            <Lock size={18} className="input-icon" />
            <input
              type="password"
              className="input-field has-icon"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ marginTop: '16px' }}>
          <button type="submit" className="btn-primary" disabled={loading}>
            <span>{loading ? 'Creating Account...' : 'Continue'}</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </form>

      {/* Footer */}
      <div style={{ marginTop: 'auto', paddingTop: '24px', textAlign: 'center' }}>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <span
            onClick={() => navigate('/login')}
            style={{ color: 'var(--blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            Log in
          </span>
        </p>
      </div>
    </div>
  );
}
