import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';

export default function CorridorAlertToast() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [activeAlert, setActiveAlert] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const socket = getSocket();
    if (!socket) return;

    // Ensure socket knows current user id
    socket.emit('register_user', { userId: user._id || user.id });

    const handleNewPool = (alertData) => {
      if (!alertData) return;
      setActiveAlert(alertData);
    };

    socket.on('new_pool_available', handleNewPool);

    return () => {
      socket.off('new_pool_available', handleNewPool);
    };
  }, [isAuthenticated, user]);

  // Auto-dismiss after 10 seconds
  useEffect(() => {
    if (!activeAlert) return;
    const timer = setTimeout(() => {
      setActiveAlert(null);
    }, 10000);
    return () => clearTimeout(timer);
  }, [activeAlert]);

  if (!activeAlert) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: '430px',
        zIndex: 9999,
        backgroundColor: 'var(--card-bg, #FFFFFF)',
        borderRadius: 'var(--radius-lg, 16px)',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        border: '1.5px solid var(--blue, #2563EB)',
        padding: '12px 14px',
        animation: 'slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'var(--blue-light, #EFF6FF)',
            color: 'var(--blue, #2563EB)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <Bell size={18} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--blue, #2563EB)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            New Pool Available
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-primary, #0F172A)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {activeAlert.routeName || 'Campus Corridor'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary, #64748B)' }}>
            Created by {activeAlert.creatorName || 'Student'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          onClick={() => {
            const targetUrl = activeAlert.poolId ? `/pools/${activeAlert.poolId}` : `/lobby/${activeAlert.routeId}`;
            setActiveAlert(null);
            navigate(targetUrl);
          }}
          style={{
            padding: '7px 12px',
            backgroundColor: 'var(--blue, #2563EB)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-full, 9999px)',
            border: 'none',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            whiteSpace: 'nowrap'
          }}
        >
          <span>View</span>
          <ArrowRight size={13} />
        </button>
        <button
          onClick={() => setActiveAlert(null)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted, #94A3B8)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
