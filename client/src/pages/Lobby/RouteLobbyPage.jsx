import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Plus, ShieldCheck, Heart, AlertCircle, Clock, MapPin, Eye, Bell, BellRing } from 'lucide-react';
import Header from '../../components/Header/Header';
import Countdown from '../../components/Countdown/Countdown';
import BottomNav from '../../components/BottomNav/BottomNav';
import FindMeModal from '../../components/FindMe/FindMeModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

export default function RouteLobbyPage() {
  const { routeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [route, setRoute] = useState(null);
  const [pools, setPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [womenOnly, setWomenOnly] = useState(false);
  const [direction, setDirection] = useState('to_campus');
  const [onlineCount, setOnlineCount] = useState(1);
  const [error, setError] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  // Find Me Join Modal
  const [joiningPoolId, setJoiningPoolId] = useState(null);
  const [isFindMeOpen, setIsFindMeOpen] = useState(false);

  // Fetch Corridor Subscription Status
  useEffect(() => {
    async function checkSubscription() {
      try {
        const res = await api.get(`/routes/${routeId}/subscribed`);
        if (res.data) {
          setIsSubscribed(Boolean(res.data.subscribed));
        }
      } catch (e) {
        // silent fallback
      }
    }
    if (routeId) {
      checkSubscription();
    }
  }, [routeId]);

  const handleToggleSubscribe = async () => {
    setSubscribing(true);
    try {
      const res = await api.post(`/routes/${routeId}/subscribe`);
      if (res.data && res.data.subscribed !== undefined) {
        setIsSubscribed(res.data.subscribed);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update corridor alert subscription.');
    } finally {
      setSubscribing(false);
    }
  };

  // Fetch Route and Pools
  const fetchLobbyData = async () => {
    try {
      const [routeRes, poolsRes] = await Promise.all([
        api.get(`/routes/${routeId}`),
        api.get(`/pools/route/${routeId}?womenOnly=${womenOnly}&direction=${direction}`)
      ]);

      if (routeRes.data && routeRes.data.route) {
        setRoute(routeRes.data.route);
      }
      if (poolsRes.data && poolsRes.data.pools) {
        setPools(poolsRes.data.pools);
      }
      setError('');
    } catch (err) {
      if (err.response?.status === 403) {
        setError(err.response?.data?.error || 'Women-Only pools are exclusively available to verified female students.');
      } else {
        setError('Failed to load lobby pools.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLobbyData();
  }, [routeId, womenOnly, direction]);

  // Socket.io Lobby real-time presence
  useEffect(() => {
    const socket = getSocket();
    if (socket && routeId) {
      socket.emit('join_lobby', { routeId, studentName: user?.name });

      socket.on('lobby_updated', (data) => {
        if (data && data.onlineCount) {
          setOnlineCount(data.onlineCount);
        }
      });

      socket.on('pool_updated', () => {
        fetchLobbyData();
      });

      return () => {
        socket.emit('leave_lobby', { routeId });
        socket.off('lobby_updated');
        socket.off('pool_updated');
      };
    }
  }, [routeId, user]);

  const handleToggleWomenOnly = () => {
    if (!womenOnly && user?.gender !== 'female') {
      setError('Women-Only Mode is reserved for verified female students.');
      return;
    }
    setError('');
    setWomenOnly(!womenOnly);
  };

  const handleOpenJoin = (poolId) => {
    setJoiningPoolId(poolId);
    setIsFindMeOpen(true);
  };

  const handleConfirmJoin = async (findMeData) => {
    try {
      const res = await api.post(`/pools/${joiningPoolId}/join`, {
        findMe: findMeData
      });
      // Notify socket
      const socket = getSocket();
      if (socket) {
        socket.emit('pool_updated', res.data.pool);
      }
      navigate(`/pools/${joiningPoolId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join pool.');
    }
  };

  return (
    <div className="screen">
      {/* Header */}
      <Header
        title={route ? route.startingPoint : 'Route Lobby'}
        subtitle={`To ${route ? route.destination : 'BMSCE Campus'}`}
        rightAction={
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={handleToggleSubscribe}
              disabled={subscribing}
              title={isSubscribed ? 'Alert active (4h) — tap to cancel' : 'Notify me when a new pool is created here'}
              style={{
                padding: '6px 10px',
                backgroundColor: isSubscribed ? 'var(--blue-light)' : 'var(--surface)',
                color: isSubscribed ? 'var(--blue)' : 'var(--text-secondary)',
                borderRadius: 'var(--radius-full)',
                border: isSubscribed ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.2s'
              }}
            >
              {isSubscribed ? <BellRing size={13} color="var(--blue)" /> : <Bell size={13} />}
              <span>{isSubscribed ? 'Alert On' : 'Notify'}</span>
            </button>
            <button
              onClick={() => navigate(`/create-pool?routeId=${routeId}`)}
              style={{
                padding: '6px 12px',
                backgroundColor: 'var(--blue)',
                color: '#FFFFFF',
                borderRadius: 'var(--radius-full)',
                border: 'none',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Plus size={14} />
              <span>Pool</span>
            </button>
          </div>
        }
      />

      {/* Corridor Banner & Stats */}
      <div
        style={{
          backgroundColor: 'var(--card-bg)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          padding: '16px',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
              INDICATIVE AUTO FARE
            </span>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
              ₹{route?.estimatedFare || 120}{' '}
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                (~₹{Math.round((route?.estimatedFare || 120) / 4)}/person for 4)
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--surface)',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-secondary)'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--green)' }} />
            <span>{onlineCount} waiting now</span>
          </div>
        </div>

        {/* Women-Only Mode Toggle (Feature 5) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: womenOnly ? 'var(--coral-light)' : 'var(--surface)',
            border: womenOnly ? '1px solid #FFD1D1' : '1px solid transparent',
            transition: 'all 0.2s'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Heart size={16} color={womenOnly ? 'var(--coral)' : 'var(--text-secondary)'} fill={womenOnly ? 'var(--coral)' : 'none'} />
            <div>
              <span style={{ fontSize: '13px', fontWeight: 700, color: womenOnly ? 'var(--coral)' : 'var(--text-primary)' }}>
                Women-Only Mode
              </span>
              <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0 }}>
                {womenOnly ? 'Showing pools for verified women only' : 'Match exclusively with verified female students'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleWomenOnly}
            style={{
              width: '44px',
              height: '24px',
              borderRadius: '12px',
              backgroundColor: womenOnly ? 'var(--coral)' : '#CBD5E1',
              border: 'none',
              cursor: 'pointer',
              position: 'relative',
              transition: 'background-color 0.2s',
              padding: '2px'
            }}
          >
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                transform: womenOnly ? 'translateX(20px)' : 'translateX(0)',
                transition: 'transform 0.2s',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
              }}
            />
          </button>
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
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Direction Segmented Toggle */}
      <div style={{ display: 'flex', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-full)', padding: '3px', marginBottom: '12px', border: '1px solid var(--border)' }}>
        {[{ key: 'to_campus', label: '🏫 To BMSCE' }, { key: 'from_campus', label: '🏠 From BMSCE' }].map(opt => (
          <button key={opt.key} type="button" onClick={() => setDirection(opt.key)} style={{ flex: 1, padding: '7px 10px', borderRadius: 'var(--radius-full)', border: 'none', fontSize: '12px', fontWeight: direction === opt.key ? 700 : 500, backgroundColor: direction === opt.key ? 'var(--blue)' : 'transparent', color: direction === opt.key ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s' }}>{opt.label}</button>
        ))}
      </div>

      {/* Active Ride Pools Feed */}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            ACTIVE POOLS READY TO DEPART ({pools.length})
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
            Checking lobby pools...
          </div>
        ) : pools.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '36px 20px',
              backgroundColor: 'var(--card-bg)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border)'
            }}
          >
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'var(--blue-light)',
              color: 'var(--blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px'
            }}>
              <Users size={24} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              No active pools right now
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', marginBottom: '18px' }}>
              Be the first to create a ride pool at this stop!
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn-primary"
                onClick={() => navigate(`/create-pool?routeId=${routeId}`)}
                style={{ flex: '1 1 140px', maxWidth: '200px' }}
              >
                <Plus size={16} />
                <span>Create Pool</span>
              </button>
              <button
                onClick={handleToggleSubscribe}
                disabled={subscribing}
                style={{
                  flex: '1 1 140px',
                  maxWidth: '200px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-full)',
                  border: isSubscribed ? '2px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: isSubscribed ? 'var(--blue-light)' : 'var(--surface)',
                  color: isSubscribed ? 'var(--blue)' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {isSubscribed ? <BellRing size={15} color="var(--blue)" /> : <Bell size={15} />}
                <span>{isSubscribed ? 'Alert Active' : 'Notify Me'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="feed-list" style={{ backgroundColor: 'var(--card-bg)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            {pools.map((pool, idx) => {
              const currentMembers = pool.participants ? pool.participants.length : 1;
              const isFull = currentMembers >= pool.capacity;
              const isUserInPool = pool.isMember;

              return (
                <div
                  key={pool._id}
                  className="feed-item"
                  style={{
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    borderBottom: idx === pools.length - 1 ? 'none' : '1px solid var(--border)'
                  }}
                >
                  {/* Top row: Departure Countdown & Fare */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Countdown departureTime={pool.departureTime} compact={true} />
                      {pool.womenOnly && (
                        <span className="tag-pill coral" style={{ fontSize: '11px' }}>
                          <Heart size={11} fill="currentColor" />
                          Women-Only
                        </span>
                      )}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        ₹{pool.estimatedFarePerPerson}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>/person</span>
                    </div>
                  </div>

                  {/* Pickup location & Landmark tags */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={14} color="var(--text-secondary)" />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {pool.pickupLocation}
                    </span>
                  </div>

                  {/* Participants Avatar Row & Appearance Discovery Tags */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {/* Avatar group */}
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {(pool.participants || []).slice(0, 4).map((p, i) => (
                          <div
                            key={i}
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              backgroundColor: 'var(--surface)',
                              border: '2px solid #FFFFFF',
                              marginLeft: i > 0 ? '-8px' : '0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                              overflow: 'hidden'
                            }}
                          >
                            {p.profileImage ? (
                              <img src={p.profileImage} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              (p.name || 'S').charAt(0)
                            )}
                          </div>
                        ))}
                      </div>

                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {currentMembers}/{pool.capacity} joined
                      </span>
                    </div>

                    {/* Action button */}
                    {isUserInPool ? (
                      <button
                        onClick={() => navigate(`/pools/${pool._id}`)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 'var(--radius-full)',
                          border: '1.5px solid var(--blue)',
                          backgroundColor: 'var(--blue-light)',
                          color: 'var(--blue)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Open Pool
                      </button>
                    ) : isFull ? (
                      <span className="tag-pill" style={{ backgroundColor: '#F3F4F6', color: '#9CA3AF' }}>
                        Full
                      </span>
                    ) : (
                      <button
                        onClick={() => handleOpenJoin(pool._id)}
                        style={{
                          padding: '6px 16px',
                          borderRadius: 'var(--radius-full)',
                          border: 'none',
                          backgroundColor: 'var(--blue)',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Join Pool
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Find Me Modal for Joining */}
      <FindMeModal
        isOpen={isFindMeOpen}
        onClose={() => setIsFindMeOpen(false)}
        initialData={{ meetingLocation: route?.startingPoint?.includes('National') ? 'Pillar 45' : 'Metro Exit' }}
        onSave={handleConfirmJoin}
      />

      <BottomNav />
    </div>
  );
}
