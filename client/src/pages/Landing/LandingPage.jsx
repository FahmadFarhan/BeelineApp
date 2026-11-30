import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Users, Lock, ArrowRight } from 'lucide-react';
import Logo from '../../components/Logo/Logo';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="screen no-bottom-nav" style={{ justifyContent: 'space-between', padding: '24px 20px 20px 20px' }}>
      {/* Top Logo */}
      <div style={{ textAlign: 'center', marginTop: '16px' }}>
        <Logo size="large" showText={true} />
      </div>

      {/* Hero Illustration: Auto Rickshaw with Students at Metro Stop */}
      <div style={{ margin: '20px auto 10px auto', textAlign: 'center', width: '100%', maxWidth: '300px' }}>
        <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto' }}>
          {/* Ground */}
          <rect y="160" width="320" height="20" fill="#F0F2F5" rx="4" />
          
          {/* Metro shelter pole */}
          <rect x="250" y="50" width="6" height="110" fill="#9BA0AA" />
          <rect x="240" y="45" width="26" height="24" rx="4" fill="#1677FF" />
          <circle cx="253" cy="57" r="7" fill="#FFFFFF" />
          <path d="M250 54 H256 V60 H250 Z" fill="#1677FF" />

          {/* Auto Rickshaw */}
          <g transform="translate(20, 70)">
            {/* Auto Body */}
            <path d="M15 65 H85 C88 65 90 62 88 59 L80 30 C78 26 73 24 68 24 H30 C22 24 18 30 15 38 L12 60 C12 63 13 65 15 65 Z" fill="#20B26B" />
            {/* Yellow Top Hood */}
            <path d="M22 24 H72 C76 24 78 20 75 16 L70 8 C68 5 64 4 60 4 H25 C20 4 16 7 15 12 L14 18 C13 22 17 24 22 24 Z" fill="#FACC15" />
            {/* Front windshield */}
            <path d="M68 26 L76 44 H62 L60 26 Z" fill="#EBF3FF" />
            {/* Side open cabin */}
            <path d="M25 32 H54 V60 H22 Z" fill="#111216" />
            {/* Driver outline */}
            <circle cx="38" cy="42" r="6" fill="#D1D5DB" />
            <path d="M32 58 C32 50 44 50 44 58 Z" fill="#70747D" />
            {/* Wheels */}
            <circle cx="28" cy="68" r="10" fill="#111216" />
            <circle cx="28" cy="68" r="4" fill="#FFFFFF" />
            <circle cx="75" cy="68" r="10" fill="#111216" />
            <circle cx="75" cy="68" r="4" fill="#FFFFFF" />
            {/* Headlight */}
            <circle cx="86" cy="52" r="3" fill="#FACC15" />
          </g>

          {/* Students Group with Backpacks */}
          <g transform="translate(130, 75)">
            {/* Student 1 (Facing right, backpack) */}
            <circle cx="20" cy="20" r="7" fill="#F3C6A5" />
            <path d="M15 15 Q20 10 25 15 Q27 20 22 22 Z" fill="#111216" />
            <rect x="13" y="27" width="14" height="34" rx="4" fill="#1677FF" />
            <path d="M8 32 H14 V48 H8 Z" fill="#FF6B6B" rx="2" /> {/* Red Backpack */}
            <rect x="14" y="61" width="5" height="24" fill="#111216" />
            <rect x="21" y="61" width="5" height="24" fill="#111216" />

            {/* Student 2 (Center) */}
            <circle cx="42" cy="18" r="7" fill="#E8B48F" />
            <path d="M36 14 Q42 9 48 14 Q50 19 44 21 Z" fill="#4B382A" />
            <rect x="35" y="25" width="14" height="36" rx="4" fill="#FFFFFF" />
            <rect x="36" y="61" width="5" height="24" fill="#2E384D" />
            <rect x="43" y="61" width="5" height="24" fill="#2E384D" />

            {/* Student 3 (Right) */}
            <circle cx="64" cy="22" r="7" fill="#F3C6A5" />
            <path d="M58 17 Q64 12 70 17 Q72 22 66 24 Z" fill="#111216" />
            <rect x="57" y="29" width="14" height="32" rx="4" fill="#20B26B" />
            <path d="M68 33 H74 V47 H68 Z" fill="#1677FF" rx="2" /> {/* Blue Backpack */}
            <rect x="58" y="61" width="5" height="24" fill="#111216" />
            <rect x="65" y="61" width="5" height="24" fill="#111216" />
          </g>
        </svg>
      </div>

      {/* Main Copy */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.03em', color: '#111216', marginBottom: '6px' }}>
          Going somewhere?
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
          Chances are someone else is too. 👀
        </p>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
        <button
          className="btn-primary"
          onClick={() => navigate('/register')}
        >
          <span>Get me a ride</span>
          <ArrowRight size={18} />
        </button>

        <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <span
            onClick={() => navigate('/login')}
            style={{ color: 'var(--blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            Log in
          </span>
        </p>
      </div>

      {/* Three Bottom Feature Badges matching Screen 1 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border)'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--blue)'
          }}>
            <ShieldCheck size={18} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Verified students
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--blue)'
          }}>
            <Users size={18} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Shared rides
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--blue)'
          }}>
            <Lock size={18} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Privacy-first
          </span>
        </div>
      </div>
    </div>
  );
}
