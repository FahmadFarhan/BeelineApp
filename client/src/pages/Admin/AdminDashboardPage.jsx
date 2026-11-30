import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, AlertCircle, CheckCircle2, Radio, MapPin, Users, Route, PlusCircle, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';

const TAB = { SOS: 0, CORRIDORS: 1, STUDENTS: 2 };

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState(TAB.SOS);

  // SOS state
  const [alerts, setAlerts] = useState([]);
  const [liveAlert, setLiveAlert] = useState(null);

  // Corridors state
  const [routes, setRoutes] = useState([]);
  const [newRoute, setNewRoute] = useState({ startingPoint: '', destination: '', estimatedFare: '' });
  const [editFare, setEditFare] = useState({});

  // Students state
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchSOS = useCallback(async () => {
    try { const r = await api.get('/admin/sos'); setAlerts(r.data.alerts || []); } catch {}
  }, []);

  const fetchRoutes = useCallback(async () => {
    try { const r = await api.get('/routes'); setRoutes(r.data.routes || []); } catch {}
  }, []);

  const fetchStudents = useCallback(async () => {
    try { const r = await api.get('/admin/users'); setStudents(r.data.users || []); } catch {}
  }, []);

  useEffect(() => {
    if (tab === TAB.SOS) fetchSOS();
    else if (tab === TAB.CORRIDORS) fetchRoutes();
    else fetchStudents();
  }, [tab]);

  // Live SOS via socket
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = (data) => {
      setLiveAlert(data);
      setAlerts(prev => [data.alert, ...prev]);
      setTimeout(() => setLiveAlert(null), 8000);
    };
    socket.on('sos_alert_created', handler);
    return () => socket.off('sos_alert_created', handler);
  }, []);

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleResolveSOS = async (id) => {
    try { await api.patch(`/admin/sos/${id}/resolve`); fetchSOS(); } catch { setError('Failed to resolve.'); }
  };

  const handleCreateRoute = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await api.post('/admin/routes', { ...newRoute, estimatedFare: Number(newRoute.estimatedFare) });
      setNewRoute({ startingPoint: '', destination: '', estimatedFare: '' });
      fetchRoutes();
    } catch { setError('Failed to create corridor.'); } finally { setLoading(false); }
  };

  const handleUpdateFare = async (id) => {
    try {
      await api.patch(`/admin/routes/${id}`, { estimatedFare: Number(editFare[id]) });
      setEditFare(p => { const n = { ...p }; delete n[id]; return n; });
      fetchRoutes();
    } catch { setError('Failed to update fare.'); }
  };

  const handleToggleActive = async (id, isActive) => {
    try { await api.patch(`/admin/routes/${id}`, { isActive: !isActive }); fetchRoutes(); } catch { setError('Failed to toggle route.'); }
  };

  const handleModerate = async (id, payload) => {
    try { await api.patch(`/admin/users/${id}/moderate`, payload); fetchStudents(); } catch { setError('Failed to moderate.'); }
  };

  // ── UI ─────────────────────────────────────────────────────────────────────
  const tabStyle = (t) => ({
    flex: 1, padding: '10px 4px', border: 'none', borderRadius: 'var(--radius-md)',
    fontWeight: tab === t ? 700 : 500, fontSize: '12px', cursor: 'pointer',
    backgroundColor: tab === t ? 'var(--blue)' : 'transparent',
    color: tab === t ? '#fff' : 'var(--text-secondary)', transition: 'all 0.15s'
  });

  return (
    <div className="screen no-bottom-nav" style={{ padding: '0 16px 32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 0 12px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          <ArrowLeft size={20} color="var(--text-primary)" />
        </button>
        <div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>Admin Governance</div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>BMSCE Campus · Trust & Safety</div>
        </div>
        <ShieldAlert size={20} color="var(--blue)" style={{ marginLeft: 'auto' }} />
      </div>

      {/* Live SOS Banner */}
      {liveAlert && (
        <div style={{ backgroundColor: '#FEE2E2', border: '1.5px solid #EF4444', borderRadius: 'var(--radius-md)', padding: '12px 14px', marginBottom: '12px', animation: 'pulse 1s ease-in-out 3' }}>
          <div style={{ fontWeight: 800, color: '#B91C1C', fontSize: '13px' }}>🚨 LIVE SOS — {liveAlert.userName}</div>
          <div style={{ fontSize: '12px', color: '#7F1D1D', marginTop: '2px' }}>{liveAlert.alert?.message}</div>
        </div>
      )}

      {error && (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', padding: '10px 12px', backgroundColor: 'var(--coral-light)', color: 'var(--coral)', borderRadius: 'var(--radius-md)', marginBottom: '12px', fontSize: '13px' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Tab Selector */}
      <div style={{ display: 'flex', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-md)', padding: '3px', gap: '2px', marginBottom: '16px', border: '1px solid var(--border)' }}>
        <button style={tabStyle(TAB.SOS)} onClick={() => setTab(TAB.SOS)}><ShieldAlert size={12} style={{ display: 'inline', marginRight: '4px' }} />SOS Alerts</button>
        <button style={tabStyle(TAB.CORRIDORS)} onClick={() => setTab(TAB.CORRIDORS)}><Route size={12} style={{ display: 'inline', marginRight: '4px' }} />Corridors</button>
        <button style={tabStyle(TAB.STUDENTS)} onClick={() => setTab(TAB.STUDENTS)}><Users size={12} style={{ display: 'inline', marginRight: '4px' }} />Students</button>
      </div>

      {/* ── TAB 1: SOS ── */}
      {tab === TAB.SOS && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {alerts.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 0' }}>No SOS alerts on record.</div>}
          {alerts.map((a, i) => (
            <div key={a._id || i} style={{ backgroundColor: a.status === 'resolved' ? 'var(--surface)' : 'var(--coral-light)', border: `1px solid ${a.status === 'resolved' ? 'var(--border)' : 'var(--coral)'}`, borderRadius: 'var(--radius-md)', padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: a.status === 'resolved' ? 'var(--text-secondary)' : '#B91C1C' }}>
                    {a.userId?.name || a.userId || 'Unknown'} · {a.userId?.email || ''}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{a.message}</div>
                  {a.latitude && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', gap: '4px', alignItems: 'center' }}><MapPin size={10} />{a.latitude}, {a.longitude}</div>}
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{new Date(a.createdAt).toLocaleString('en-IN')}</div>
                </div>
                {a.status !== 'resolved' ? (
                  <button onClick={() => handleResolveSOS(a._id)} style={{ padding: '5px 10px', borderRadius: 'var(--radius-full)', backgroundColor: 'var(--green)', color: '#fff', border: 'none', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                    ✓ Resolve
                  </button>
                ) : (
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: '3px' }}><CheckCircle2 size={12} />Resolved</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB 2: CORRIDORS ── */}
      {tab === TAB.CORRIDORS && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Add Corridor Form */}
          <form onSubmit={handleCreateRoute} style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontWeight: 700, fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}><PlusCircle size={13} />ADD CORRIDOR</div>
            <input className="input-field" placeholder="From (Starting Point)" value={newRoute.startingPoint} onChange={e => setNewRoute(p => ({ ...p, startingPoint: e.target.value }))} required />
            <input className="input-field" placeholder="To (Destination)" value={newRoute.destination} onChange={e => setNewRoute(p => ({ ...p, destination: e.target.value }))} required />
            <input className="input-field" type="number" placeholder="Estimated Fare (₹)" value={newRoute.estimatedFare} onChange={e => setNewRoute(p => ({ ...p, estimatedFare: e.target.value }))} required min="1" />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '4px' }}>{loading ? 'Creating...' : 'Create Corridor'}</button>
          </form>

          {/* Route List */}
          {routes.map((r, i) => (
            <div key={r._id || i} style={{ backgroundColor: r.isActive ? 'var(--card-bg)' : 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>{r.startingPoint} → {r.destination}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>₹{r.estimatedFare} estimated · {r.isActive ? '🟢 Active' : '🔴 Inactive'}</div>
                </div>
                <button onClick={() => handleToggleActive(r._id, r.isActive)} style={{ padding: '4px 10px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', backgroundColor: 'var(--surface)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', color: r.isActive ? 'var(--coral)' : 'var(--green)' }}>
                  {r.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input type="number" className="input-field" style={{ flex: 1, fontSize: '12px', padding: '6px 10px' }} placeholder={`New fare (current: ₹${r.estimatedFare})`} value={editFare[r._id] ?? ''} onChange={e => setEditFare(p => ({ ...p, [r._id]: e.target.value }))} min="1" />
                <button disabled={!editFare[r._id]} onClick={() => handleUpdateFare(r._id)} style={{ padding: '6px 12px', borderRadius: 'var(--radius-full)', border: 'none', backgroundColor: editFare[r._id] ? 'var(--blue)' : '#CBD5E1', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: editFare[r._id] ? 'pointer' : 'default' }}>Save</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB 3: STUDENTS ── */}
      {tab === TAB.STUDENTS && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {students.map((s, i) => (
            <div key={s._id || i} style={{ backgroundColor: s.isBanned ? 'var(--coral-light)' : 'var(--card-bg)', border: `1px solid ${s.isBanned ? 'var(--coral)' : 'var(--border)'}`, borderRadius: 'var(--radius-md)', padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {s.name}
                    {s.role === 'admin' && <span style={{ fontSize: '10px', backgroundColor: 'var(--blue)', color: '#fff', padding: '1px 5px', borderRadius: 'var(--radius-full)' }}>ADMIN</span>}
                    {s.isBanned && <span style={{ fontSize: '10px', backgroundColor: '#EF4444', color: '#fff', padding: '1px 5px', borderRadius: 'var(--radius-full)' }}>BANNED</span>}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.email}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Karma: <strong style={{ color: s.karmaScore >= 4.5 ? 'var(--green)' : s.karmaScore >= 3 ? 'var(--blue)' : 'var(--coral)' }}>{s.karmaScore?.toFixed(1)}</strong>
                    {' · '}{s.totalRides} rides
                    {s.restrictionUntil && new Date(s.restrictionUntil) > new Date() && <span style={{ color: 'var(--coral)' }}> · Restricted</span>}
                  </div>
                </div>
              </div>
              {s.role !== 'admin' && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button onClick={() => handleModerate(s._id, { karmaScore: 5.0, clearRestriction: true, isBanned: false })}
                    style={{ padding: '5px 10px', borderRadius: 'var(--radius-full)', border: 'none', backgroundColor: 'var(--green)', color: '#fff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                    ✓ Reset Karma &amp; Lift Ban
                  </button>
                  <button onClick={() => handleModerate(s._id, { isBanned: !s.isBanned })}
                    style={{ padding: '5px 10px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', backgroundColor: 'var(--surface)', color: s.isBanned ? 'var(--green)' : 'var(--coral)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                    {s.isBanned ? 'Unban' : 'Suspend'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
