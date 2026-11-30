import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function VerifiedSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const name = location.state?.name || user?.name || 'Dhanush Pai';
  const college = user?.college || 'BMS College of Engineering';

  return (
    <div className="screen no-bottom-nav" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '32px 24px' }}>
      {/* Graduation Cap & Confetti Illustration matching Screen 4 */}
      <div style={{ position: 'relative', width: '120px', height: '120px', margin: '0 auto 28px auto' }}>
        {/* Confetti particles */}
        <div style={{ position: 'absolute', top: '10px', left: '15px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF6B6B' }} />
        <div style={{ position: 'absolute', top: '24px', right: '12px', width: '10px', height: '4px', backgroundColor: '#FACC15', transform: 'rotate(45deg)' }} />
        <div style={{ position: 'absolute', bottom: '15px', left: '10px', width: '7px', height: '7px', backgroundColor: '#1677FF' }} />
        <div style={{ position: 'absolute', bottom: '20px', right: '18px', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#20B26B' }} />
        <div style={{ position: 'absolute', top: '5px', right: '40px', width: '8px', height: '4px', backgroundColor: '#9333EA', transform: 'rotate(-25deg)' }} />

        {/* Central Cap Icon */}
        <div
          style={{
            width: '84px',
            height: '84px',
            borderRadius: '50%',
            backgroundColor: '#EBF3FF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '18px auto 0 auto'
          }}
        >
          <span style={{ fontSize: '42px' }}>🎓</span>
        </div>
      </div>

      {/* Heading */}
      <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#111216', marginBottom: '8px', letterSpacing: '-0.02em' }}>
        You're verified! 🎓
      </h1>
      <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
        {name}
      </h2>
      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '32px' }}>
        {college}
      </p>

      {/* Verified Student Badge Card matching Screen 4 */}
      <div
        style={{
          width: '100%',
          backgroundColor: 'var(--card-bg)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          padding: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '36px',
          textAlign: 'left'
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: 'var(--blue-light)',
            overflow: 'hidden',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.parentElement.innerText = name.charAt(0);
            }}
          />
        </div>

        <div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: '#111216' }}>
            {name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Verified student
            </span>
            <CheckCircle2 size={16} color="var(--green)" fill="#E9F9F0" />
          </div>
        </div>
      </div>

      {/* Continue Button */}
      <button
        className="btn-primary"
        onClick={() => navigate('/routes')}
      >
        <span>Continue</span>
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
