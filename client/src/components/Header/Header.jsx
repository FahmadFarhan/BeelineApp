import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import HealthPill from './HealthPill';

export default function Header({ title, onBack, rightAction, subtitle, showThemeToggle = true, showHealth = true }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: '52px',
      marginBottom: '16px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          onClick={handleBack}
          className="back-button"
          aria-label="Go back"
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {showHealth && <HealthPill />}
        {showThemeToggle && <ThemeToggle />}
        {rightAction && <div>{rightAction}</div>}
      </div>
    </div>
  );
}
