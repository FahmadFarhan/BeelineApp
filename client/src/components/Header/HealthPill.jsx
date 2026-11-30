import React, { useState, useEffect } from 'react';
import api from '../../services/api';

export default function HealthPill() {
  const [health, setHealth] = useState({
    status: 'ok',
    databaseMode: 'MongoDB Connected',
    activePoolsCount: 0,
    connectedSockets: 0,
    uptimeSeconds: 0
  });
  const [isHovered, setIsHovered] = useState(false);

  const fetchHealth = async () => {
    try {
      const res = await api.get('/health');
      if (res.data) {
        setHealth(res.data);
      }
    } catch (e) {
      // Non-blocking fallback
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const isMongo = health.databaseMode === 'MongoDB Connected';
  const label = isMongo ? 'MongoDB • Live' : 'Local Store • Live';
  const dotColor = isMongo ? 'var(--green, #10B981)' : '#F59E0B';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={`Active Pools: ${health.activePoolsCount || 0} | Sockets: ${health.connectedSockets || 0} | Uptime: ${health.uptimeSeconds || 0}s`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '3px 8px',
        borderRadius: 'var(--radius-full, 9999px)',
        backgroundColor: 'var(--surface, #F8FAFC)',
        border: '1px solid var(--border, #E2E8F0)',
        fontSize: '11px',
        fontWeight: 600,
        color: 'var(--text-secondary, #64748B)',
        cursor: 'default',
        userSelect: 'none',
        position: 'relative',
        transition: 'all 0.2s ease'
      }}
    >
      <span
        style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          backgroundColor: dotColor,
          display: 'inline-block',
          boxShadow: `0 0 6px ${dotColor}`
        }}
      />
      <span style={{ letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{label}</span>
      {isHovered && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            zIndex: 100,
            backgroundColor: 'var(--card-bg, #FFFFFF)',
            border: '1px solid var(--border, #E2E8F0)',
            borderRadius: 'var(--radius-md, 8px)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            padding: '8px 12px',
            fontSize: '11px',
            color: 'var(--text-primary, #0F172A)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none'
          }}
        >
          <div>Active Pools: <b>{health.activePoolsCount || 0}</b></div>
          <div>Sockets: <b>{health.connectedSockets || 0}</b></div>
          <div>Uptime: <b>{health.uptimeSeconds || 0}s</b></div>
        </div>
      )}
    </div>
  );
}
