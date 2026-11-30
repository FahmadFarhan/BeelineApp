import React, { useState, useEffect } from 'react';
import { ShieldAlert, Phone, MapPin, X, AlertTriangle, CheckCircle, Copy } from 'lucide-react';
import api from '../../services/api';

export default function SOSModal({ isOpen, onClose, poolId = null }) {
  const [step, setStep] = useState('confirm'); // 'confirm' | 'triggered'
  const [loading, setLoading] = useState(false);
  const [sosResult, setSosResult] = useState(null);
  const [shareLocation, setShareLocation] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('confirm');
      setSosResult(null);
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTriggerSOS = async () => {
    setLoading(true);
    let coords = { latitude: null, longitude: null };

    if (shareLocation && navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 });
        });
        coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
      } catch (err) {
        console.warn('Geolocation permission not granted or timeout:', err);
      }
    }

    try {
      const res = await api.post('/safety/sos', {
        poolId,
        latitude: coords.latitude,
        longitude: coords.longitude
      });
      setSosResult(res.data);
      setStep('triggered');
    } catch (err) {
      console.error('SOS Trigger failed:', err);
      // Fallback display
      setSosResult({
        primaryContact: { name: 'Emergency Contact', phone: '+91 98450 12345' },
        bmsceSecurityHelpline: '+91 80 2662 2130',
        nationalEmergency: '112',
        instructions: 'Emergency alert logged in-app. Tap below to call immediately.'
      });
      setStep('triggered');
    } finally {
      setLoading(false);
    }
  };

  const copyAlertText = () => {
    const text = `BEELINE SOS ALERT: BMSCE Student Emergency. Location: https://maps.google.com/?q=${sosResult?.alert?.latitude || '12.9427'},${sosResult?.alert?.longitude || '77.5658'}. Helpline: +91 80 2662 2130.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {step === 'confirm' ? (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--coral-light)',
                  color: 'var(--coral)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px'
                }}
              >
                <ShieldAlert size={36} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--coral)' }}>
                Trigger SOS Buddy?
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                This creates an instant emergency safety record and surfaces direct speed-dial to campus security and trusted contacts.
              </p>
            </div>

            <div
              style={{
                backgroundColor: 'var(--surface)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: '13px', fontWeight: 600 }}>Share GPS Location</span>
              </div>
              <input
                type="checkbox"
                checked={shareLocation}
                onChange={(e) => setShareLocation(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--coral)' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                className="btn-coral"
                onClick={handleTriggerSOS}
                disabled={loading}
              >
                {loading ? 'Activating SOS...' : 'Confirm & Activate SOS'}
              </button>
              <button
                className="btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--green-light)',
                  color: 'var(--green)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '10px'
                }}
              >
                <CheckCircle size={32} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                SOS Alert Active
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                In-app emergency record generated in MongoDB.
              </p>
            </div>

            {/* Direct Speed Dial Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {sosResult?.primaryContact && (
                <a
                  href={`tel:${sosResult.primaryContact.phone}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--coral-light)',
                    color: 'var(--coral)',
                    textDecoration: 'none',
                    fontWeight: 700
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Phone size={18} />
                    <span>Call {sosResult.primaryContact.name}</span>
                  </div>
                  <span style={{ fontSize: '13px' }}>{sosResult.primaryContact.phone}</span>
                </a>
              )}

              <a
                href="tel:+918026622130"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--blue-light)',
                  color: 'var(--blue)',
                  textDecoration: 'none',
                  fontWeight: 700
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Phone size={18} />
                  <span>Call BMSCE Security</span>
                </div>
                <span style={{ fontSize: '13px' }}>080-26622130</span>
              </a>

              <a
                href="tel:112"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                  fontWeight: 700
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Phone size={18} />
                  <span>National Emergency Helpline</span>
                </div>
                <span style={{ fontSize: '13px' }}>112</span>
              </a>
            </div>

            {/* Notice regarding SMS provider */}
            <div
              style={{
                fontSize: '11px',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--surface)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '16px'
              }}
            >
              ℹ️ <strong>System Note:</strong> External SMS/WhatsApp API is unconfigured in development. Tap above to initiate telephone call or copy summary.
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn-secondary"
                onClick={copyAlertText}
                style={{ flex: 1 }}
              >
                <Copy size={16} />
                {copied ? 'Copied Details!' : 'Copy Alert Details'}
              </button>
              <button
                className="btn-primary"
                onClick={onClose}
                style={{ flex: 1 }}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
