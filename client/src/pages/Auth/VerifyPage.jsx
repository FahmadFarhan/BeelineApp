import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Mail, ExternalLink, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function VerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verify, resendVerification } = useAuth();

  const registeredEmail = location.state?.email || 'dhanush@bmsce.ac.in';
  const studentName = location.state?.name || 'Dhanush Pai';
  const initialDevCode = location.state?.devCode || '123456';

  const [code, setCode] = useState(initialDevCode);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e?.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);

    try {
      await verify(registeredEmail, code.trim());
      navigate('/verified-success', {
        state: {
          email: registeredEmail,
          name: studentName
        }
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid verification code. Try entering 123456 in development.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await resendVerification(registeredEmail);
      if (res.devVerificationCode) {
        setCode(res.devVerificationCode);
        setInfoMsg(`New code generated: ${res.devVerificationCode}`);
      } else {
        setInfoMsg('Verification code resent to your college inbox.');
      }
    } catch (err) {
      setError('Could not resend code. Please try again.');
    }
  };

  return (
    <div className="screen no-bottom-nav">
      {/* Back button */}
      <div style={{ marginBottom: '20px' }}>
        <button className="back-button" onClick={() => navigate('/register')}>
          <ArrowLeft size={22} />
        </button>
      </div>

      {/* Blue Envelope Illustration matching Screen 3 */}
      <div style={{ textAlign: 'center', margin: '20px auto 24px auto' }}>
        <div style={{
          width: '90px',
          height: '90px',
          borderRadius: '50%',
          backgroundColor: '#EBF3FF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}>
          <div style={{
            width: '54px',
            height: '40px',
            backgroundColor: '#1677FF',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(22, 119, 255, 0.3)'
          }}>
            <Mail size={26} color="#FFFFFF" />
          </div>
          <div style={{ position: 'absolute', top: '10px', right: '12px' }}>
            <Sparkles size={18} color="#1677FF" />
          </div>
        </div>
      </div>

      {/* Main Copy */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em', color: '#111216', marginBottom: '8px' }}>
          Check your inbox 📬
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          We sent a verification link to
        </p>
        <div style={{
          display: 'inline-block',
          padding: '8px 16px',
          backgroundColor: '#F0F2F5',
          borderRadius: 'var(--radius-full)',
          fontSize: '14px',
          fontWeight: 600,
          color: 'var(--text-primary)'
        }}>
          {registeredEmail}
        </div>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '12px' }}>
          Click the link or enter the verification code below to verify your college account.
        </p>
      </div>

      {/* Dev Mode Notification Box */}
      <div style={{
        padding: '12px 14px',
        backgroundColor: '#E9F9F0',
        border: '1px solid #B7EB8F',
        borderRadius: 'var(--radius-md)',
        marginBottom: '20px',
        textAlign: 'center'
      }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--green)' }}>
          🛠️ Academic Review Mode:
        </span>
        <div style={{ fontSize: '13px', color: '#135200', marginTop: '2px' }}>
          Code <strong>{code || '123456'}</strong> pre-filled for offline demonstration.
        </div>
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
          marginBottom: '16px',
          fontSize: '13px'
        }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {infoMsg && (
        <div style={{
          padding: '10px 14px',
          backgroundColor: 'var(--blue-light)',
          color: 'var(--blue)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '16px',
          fontSize: '13px',
          textAlign: 'center'
        }}>
          {infoMsg}
        </div>
      )}

      {/* Code Input */}
      <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="form-group">
          <label className="input-label" style={{ textAlign: 'center' }}>
            6-Digit Verification Code
          </label>
          <input
            type="text"
            className="input-field text-center"
            style={{ fontSize: '22px', letterSpacing: '6px', fontWeight: 700 }}
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
          <ExternalLink size={18} />
        </button>
      </form>

      {/* Links */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '24px' }}>
        <button
          onClick={handleResend}
          style={{ background: 'none', border: 'none', color: 'var(--blue)', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
        >
          Resend email
        </button>
        <button
          onClick={() => navigate('/register')}
          style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}
        >
          Wrong email? <span style={{ textDecoration: 'underline' }}>Change it</span>
        </button>
      </div>
    </div>
  );
}
