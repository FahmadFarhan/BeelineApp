import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, ArrowRight, ShieldCheck, Clock, Users, Sparkles, Navigation } from 'lucide-react';
import Logo from '../../components/Logo/Logo';
import BottomNav from '../../components/BottomNav/BottomNav';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle';
import HealthPill from '../../components/Header/HealthPill';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function RoutesHomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPickup, setSelectedPickup] = useState('');

  const firstName = user?.name ? user.name.split(' ')[0] : 'Student';

  useEffect(() => {
    async function fetchRoutes() {
      try {
        const res = await api.get('/routes');
        if (res.data && res.data.routes) {
          setRoutes(res.data.routes);
        }
      } catch (err) {
        console.error('Failed to fetch routes:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchRoutes();
  }, []);

  const popularPickups = [
    'All Pickups',
    'National College Metro',
    'Majestic',
    'JP Nagar Metro',
    'Silk Board Metro',
    'Shivajinagar'
  ];

  const filteredRoutes = routes.filter(r => {
    const matchesSearch = searchQuery === '' ||
      r.routeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.startingPoint.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPickup = !selectedPickup || selectedPickup === 'All Pickups' ||
      r.startingPoint.toLowerCase().includes(selectedPickup.toLowerCase());

    return matchesSearch && matchesPickup;
  });

  return (
    <div className="screen" style={{display:'flex', flexDirection:'column', height:'100vh'}}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Welcome to Beeline
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', margin: 0 }}>
            Hi {firstName} 👋
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HealthPill />
          <ThemeToggle />
          <div onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
            <Logo size="small" showText={false} />
          </div>
        </div>
      </div>

      {/* Destination Card & Search */}
      <div
        className="card-box"
        style={{ marginBottom: '20px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            backgroundColor: 'var(--blue-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--blue)'
          }}>
            <Navigation size={15} />
          </div>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              Target Destination
            </span>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              BMSCE Campus, Bull Temple Road
            </div>
          </div>
        </div>

        <div className="input-wrapper">
          <Search size={18} className="input-icon" />
          <input
            type="text"
            className="input-field has-icon"
            placeholder="Search pickup (e.g. National College Metro)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Pickup Filter Pills */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            POPULAR PICKUP HUBS
          </span>
        </div>
        <div style={{ display: 'flex', overflowX: 'auto', gap: '8px', paddingBottom: '4px', scrollbarWidth: 'none' }}>
          {popularPickups.map(hub => {
            const isSelected = selectedPickup === hub || (!selectedPickup && hub === 'All Pickups');
            return (
              <button
                key={hub}
                type="button"
                onClick={() => setSelectedPickup(hub === 'All Pickups' ? '' : hub)}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  border: isSelected ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: isSelected ? 'var(--blue-light)' : 'var(--card-bg)',
                  color: isSelected ? 'var(--blue)' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {hub}
              </button>
            );
          })}
        </div>
      </div>

      {/* Available Routes List */}
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            ACTIVE CAMPUS CORRIDORS ({filteredRoutes.length})
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
            Loading available routes...
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
            <MapPin size={32} color="var(--text-muted)" style={{ margin: '0 auto 8px auto' }} />
            <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>No matching routes</p>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Try searching for "National College Metro" or select another pickup hub.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredRoutes.map((route) => {
              const estSplit = Math.round(route.estimatedFare / 4);
              return (
                <div
                  key={route._id}
                  onClick={() => navigate(`/lobby/${route._id}`)}
                  className="card-box"
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {route.startingPoint}
                      </span>
                      <ArrowRight size={14} color="var(--text-muted)" />
                      <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {route.destination}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                      <span className="tag-pill blue">
                        ~₹{estSplit}/person
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={13} />
                        {route.activePoolsCount > 0 ? (
                          <strong style={{ color: 'var(--green)' }}>{route.activePoolsCount} active pool{route.activePoolsCount > 1 ? 's' : ''}</strong>
                        ) : (
                          'No active pools'
                        )}
                      </span>
                    </div>
                  </div>

                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                    flexShrink: 0
                  }}>
                    <ArrowRight size={16} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
