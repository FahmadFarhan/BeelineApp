import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, ShieldAlert, CheckCircle2, Users, MapPin, Eye, Clock, LogOut, Heart, AlertCircle, Sparkles, X, Car, Radio } from 'lucide-react';
import Header from '../../components/Header/Header';
import Countdown from '../../components/Countdown/Countdown';
import FareBreakdown from '../../components/FareBreakdown/FareBreakdown';
import FindMeModal from '../../components/FindMe/FindMeModal';
import SOSModal from '../../components/SOSButton/SOSModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

export default function PoolDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pool, setPool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFindMeOpen, setIsFindMeOpen] = useState(false);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Real-time lifecycle notification banner
  const [lifecycleNotification, setLifecycleNotification] = useState('');

  // Peer Karma Feedback state
  const [submittingFeedback, setSubmittingFeedback] = useState({});
  const [submittedFeedbacks, setSubmittedFeedbacks] = useState({});
  const [feedbackError, setFeedbackError] = useState('');

  // Arrival pings (ephemeral, in-memory only)
  const [participantPings, setParticipantPings] = useState({}); // userId -> status string
  const [myPingStatus, setMyPingStatus] = useState('');

  // Shared rides trust map & Driver Fare Card
  const [sharedRidesWith, setSharedRidesWith] = useState({});
  const [showFareCard, setShowFareCard] = useState(false);

  const fetchPool = async () => {
    try {
      const res = await api.get(`/pools/${id}`);
      if (res.data && res.data.pool) {
        setPool(res.data.pool);
      }
      if (res.data && res.data.sharedRidesWith) {
        setSharedRidesWith(res.data.sharedRidesWith);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load pool details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPool();
  }, [id]);

  // Pre-populate already submitted feedbacks from pool record
  useEffect(() => {
    if (pool && pool.feedbacks && user) {
      const currentUserId = user._id || user.id;
      const existing = {};
      pool.feedbacks.forEach(f => {
        if (String(f.reviewerId) === String(currentUserId)) {
          existing[String(f.targetUserId)] = f.rating;
        }
      });
      setSubmittedFeedbacks(prev => ({ ...prev, ...existing }));
    }
  }, [pool, user]);

  // Real-time Socket listener for pool updates, status transitions & completion
  useEffect(() => {
    const socket = getSocket();
    if (socket && id) {
      socket.emit('join_pool_room', { poolId: id, studentName: user?.name });

      socket.on('pool_updated', (updated) => {
        if (updated && String(updated._id) === String(id)) {
          setPool(updated);
        } else {
          fetchPool();
        }
      });

      socket.on('pool_status_changed', (data) => {
        if (data && String(data.poolId) === String(id)) {
          if (data.status === 'departed') {
            setLifecycleNotification('Departure time reached — pool is now underway! 🚀');
          } else if (data.status === 'expired') {
            setLifecycleNotification('Pool expired — departure time passed without minimum matches.');
          } else {
            setLifecycleNotification(`Pool status transitioned to: ${data.status}`);
          }
          fetchPool();
        }
      });

      socket.on('pool_completed', (data) => {
        if (data && String(data.poolId) === String(id)) {
          setLifecycleNotification('Ride completed! +0.2 Karma earned for all participants 🎉');
          fetchPool();
        }
      });

      // Ephemeral arrival ping listener
      socket.on('participant_ping', ({ userId: pingerId, status }) => {
        setParticipantPings(prev => ({ ...prev, [String(pingerId)]: status }));
      });

      return () => {
        socket.emit('leave_pool_room', { poolId: id, studentName: user?.name });
        socket.off('pool_updated');
        socket.off('pool_status_changed');
        socket.off('pool_completed');
        socket.off('participant_ping');
      };
    }
  }, [id, user]);

  const handleUpdateFindMe = async (findMeData) => {
    try {
      const res = await api.patch(`/pools/${id}/find-me`, findMeData);
      setPool(res.data.pool);
      const socket = getSocket();
      if (socket) socket.emit('pool_updated', res.data.pool);
    } catch (err) {
      setError('Could not update Find Me details.');
    }
  };

  const handleCompleteRide = async () => {
    if (!window.confirm('Confirm that you have met your co-passengers and completed the ride? This will increment your Karma score.')) {
      return;
    }
    setCompleting(true);
    try {
      await api.post(`/pools/${id}/complete`);
      const socket = getSocket();
      if (socket) {
        socket.emit('pool_updated', { ...pool, status: 'completed' });
        socket.emit('pool_completed', { poolId: id, status: 'completed' });
      }
      fetchPool();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not complete ride.');
    } finally {
      setCompleting(false);
    }
  };

  const handleLeavePool = async () => {
    if (!window.confirm('Are you sure you want to leave this ride pool?')) return;
    try {
      await api.post(`/pools/${id}/leave`);
      const socket = getSocket();
      if (socket) socket.emit('pool_updated', { _id: id });
      navigate('/routes');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to leave pool.');
    }
  };

  const handleSubmitFeedback = async (targetUserId, rating) => {
    setSubmittingFeedback(prev => ({ ...prev, [targetUserId]: true }));
    setFeedbackError('');
    try {
      await api.post(`/pools/${id}/feedback`, {
        targetUserId,
        rating
      });
      setSubmittedFeedbacks(prev => ({ ...prev, [targetUserId]: rating }));
    } catch (err) {
      setFeedbackError(err.response?.data?.error || 'Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(prev => ({ ...prev, [targetUserId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="screen no-bottom-nav" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading pool information...</p>
      </div>
    );
  }

  if (!pool) {
    return (
      <div className="screen no-bottom-nav">
        <Header title="Pool Details" />
        <div style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p>{error || 'Pool not found or expired.'}</p>
          <button className="btn-primary" onClick={() => navigate('/routes')} style={{ marginTop: '16px' }}>
            Back to Routes
          </button>
        </div>
      </div>
    );
  }

  const currentUserId = user?._id || user?.id;
  const currentUserParticipant = pool.participants?.find(p => String(p.userId) === String(currentUserId));
  const isMember = Boolean(currentUserParticipant);
  const routeName = pool.routeId?.routeName || pool.pickupLocation || 'BMSCE Corridor';

  const coRiders = (pool.participants || []).filter(
    p => String(p.userId) !== String(currentUserId)
  );

  const statusBadgeClass =
    pool.status === 'completed'
      ? 'green'
      : pool.status === 'departed'
      ? 'blue'
      : pool.status === 'full'
      ? 'coral'
      : pool.status === 'expired'
      ? 'coral'
      : 'blue';

  return (
    <div className="screen no-bottom-nav">
      {/* Top Header */}
      <Header
        title={routeName}
        subtitle={pool.pickupLocation}
        rightAction={
          <button
            onClick={() => setIsSosOpen(true)}
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--coral-light)',
              color: 'var(--coral)',
              border: 'none',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <ShieldAlert size={14} />
            <span>SOS</span>
          </button>
        }
      />

      {/* Lifecycle Notification Toast Banner */}
      {lifecycleNotification && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            backgroundColor: 'var(--blue-light)',
            color: 'var(--blue)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '14px',
            fontSize: '12px',
            fontWeight: 600,
            border: '1px solid var(--border)'
          }}
        >
          <span>{lifecycleNotification}</span>
          <button
            onClick={() => setLifecycleNotification('')}
            style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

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

      {/* Status Bar: Departure Countdown + Status Tag */}
      <div
        className="card-box"
        style={{
          padding: '16px',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <Countdown departureTime={pool.departureTime} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {pool.womenOnly && (
              <span className="tag-pill coral" style={{ fontSize: '11px' }}>
                <Heart size={11} fill="currentColor" />
                Women-Only
              </span>
            )}
            <span
              className={`tag-pill ${statusBadgeClass}`}
              style={{ textTransform: 'capitalize' }}
            >
              {pool.status} ({pool.participants?.length || 0}/{pool.capacity || pool.maxCapacity || 4})
            </span>
          </div>
        </div>

        {/* Fare Splitting card */}
        <FareBreakdown
          totalFare={(pool.estimatedTotalFare || 120) - (pool.fareBuffer || 0)}
          passengerCount={pool.participants?.length || 1}
          fareBuffer={pool.fareBuffer || 0}
          showTable={false}
        />
      </div>

      {/* Post-Ride Co-Rider Peer Karma Feedback Card */}
      {pool.status === 'completed' && isMember && coRiders.length > 0 && (
        <div
          className="card-box"
          style={{
            padding: '16px',
            marginBottom: '20px',
            border: '1.5px solid var(--green)',
            backgroundColor: 'var(--card-bg, #FFFFFF)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <Sparkles size={18} color="var(--green)" />
            <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Rate Your Co-Riders
            </span>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', lineHeight: '1.4' }}>
            Help BMSCE keep ride pooling safe & punctual. Rate co-riders within 2 hours to award punctuality karma or report no-shows.
          </p>

          {feedbackError && (
            <div style={{ fontSize: '12px', color: 'var(--coral)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertCircle size={14} />
              <span>{feedbackError}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {coRiders.map((rider) => {
              const targetId = String(rider.userId);
              const alreadyRated = submittedFeedbacks[targetId];
              const isSubmitting = submittingFeedback[targetId];

              return (
                <div
                  key={targetId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    backgroundColor: 'var(--surface)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--card-bg, #FFFFFF)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '12px',
                        border: '1px solid var(--border)',
                        overflow: 'hidden'
                      }}
                    >
                      {rider.profileImage ? (
                        <img src={rider.profileImage} alt={rider.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (rider.name || 'S').charAt(0)
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {rider.name}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {alreadyRated
                          ? (alreadyRated === 'on_time' ? 'Awarded +0.1 Karma' : 'Flagged No-Show')
                          : 'Co-rider in this pool'}
                      </div>
                    </div>
                  </div>

                  <div>
                    {alreadyRated ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: alreadyRated === 'on_time' ? 'var(--green)' : 'var(--coral)',
                          backgroundColor: alreadyRated === 'on_time' ? 'var(--green-light)' : 'var(--coral-light)',
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-full)'
                        }}
                      >
                        <CheckCircle2 size={12} />
                        Submitted ✓
                      </span>
                    ) : (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleSubmitFeedback(targetId, 'on_time')}
                          style={{
                            padding: '5px 9px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: 'var(--green-light)',
                            color: 'var(--green)',
                            border: '1px solid var(--green)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          <Clock size={12} />
                          <span>On-Time (+0.1)</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleSubmitFeedback(targetId, 'no_show')}
                          style={{
                            padding: '5px 9px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: 'var(--coral-light)',
                            color: 'var(--coral)',
                            border: '1px solid var(--coral)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          <AlertCircle size={12} />
                          <span>No-Show (-0.5)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Participants & Find Me Section */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            POOL PASSENGERS & FIND ME DETAILS
          </span>
          {isMember && pool.status !== 'completed' && pool.status !== 'expired' && (
            <button
              onClick={() => setIsFindMeOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--blue)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Update My Tag
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(pool.participants || []).map((p, idx) => {
            const isMe = String(p.userId) === String(currentUserId);
            const sharedCount = sharedRidesWith[String(p.userId)];
            const pingStatus = participantPings[String(p.userId)];
            return (
              <div
                key={idx}
                className="card-box"
                style={{
                  borderRadius: 'var(--radius-md)',
                  border: isMe ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                  padding: '12px 14px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--surface)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '13px',
                        overflow: 'hidden'
                      }}
                    >
                      {p.profileImage ? (
                        <img src={p.profileImage} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (p.name || 'S').charAt(0)
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {p.name} {isMe && <span style={{ color: 'var(--blue)', fontSize: '12px' }}>(You)</span>}
                        {!isMe && sharedCount > 0 && (
                          <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--green)', backgroundColor: 'var(--green-light)', padding: '2px 6px', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <CheckCircle2 size={9} /> Rode together {sharedCount}x
                          </span>
                        )}
                        {pingStatus && (
                          <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--blue)', backgroundColor: 'var(--blue-light)', padding: '2px 6px', borderRadius: 'var(--radius-full)' }}>📍 {pingStatus}</span>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        Meeting at: <strong>{p.findMe?.meetingLocation || 'Metro Exit'}</strong>
                      </div>
                    </div>
                  </div>

                  <span className="tag-pill green" style={{ fontSize: '11px' }}>
                    Verified
                  </span>
                </div>

                {/* Appearance Tags */}
                {p.findMe?.appearanceTags?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    {p.findMe.appearanceTags.map((tag, tIdx) => (
                      <span key={tIdx} className="tag-pill" style={{ fontSize: '11px', padding: '3px 8px' }}>
                        🎒 {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Private custom description */}
                {p.findMe?.customDescription && (
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', fontStyle: 'italic' }}>
                    "{p.findMe.customDescription}"
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Arrival Ping Chips (current user only) */}
      {isMember && pool.status !== 'completed' && pool.status !== 'expired' && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px' }}>📍 BROADCAST YOUR STATUS</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['Walking to Hub', 'At Meeting Pillar', 'Boarded Auto'].map(status => {
              const active = myPingStatus === status;
              return (
                <button key={status} type="button" onClick={() => {
                  setMyPingStatus(status);
                  const socket = getSocket();
                  if (socket) socket.emit('participant_ping', { poolId: id, userId: currentUserId, status });
                }} style={{ padding: '7px 12px', borderRadius: 'var(--radius-full)', border: active ? '1.5px solid var(--blue)' : '1px solid var(--border)', backgroundColor: active ? 'var(--blue-light)' : 'var(--surface)', color: active ? 'var(--blue)' : 'var(--text-secondary)', fontSize: '12px', fontWeight: active ? 700 : 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Radio size={12} />{status}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Action Bar */}
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '16px' }}>
        <button
          className="btn-primary"
          onClick={() => navigate(`/chats/${pool._id}`)}
        >
          <MessageSquare size={18} />
          <span>Open Temporary Ride Chat</span>
        </button>

        {/* Driver Fare Card button */}
        <button
          type="button"
          onClick={() => setShowFareCard(true)}
          style={{ width: '100%', height: '46px', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', fontSize: '14px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <Car size={16} />
          <span>Show to Driver</span>
        </button>

        {isMember && pool.status !== 'completed' && pool.status !== 'expired' && (
          <button
            onClick={handleCompleteRide}
            disabled={completing}
            style={{
              width: '100%',
              height: '46px',
              backgroundColor: 'var(--green)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <CheckCircle2 size={16} />
            <span>{completing ? 'Confirming Meetup...' : 'Confirm Meetup & Earn Karma'}</span>
          </button>
        )}

        {isMember && pool.status !== 'completed' && pool.status !== 'expired' && (
          <button
            onClick={handleLeavePool}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--coral)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 0',
              textAlign: 'center'
            }}
          >
            Leave this pool
          </button>
        )}
      </div>

      {/* Find Me Modal */}
      <FindMeModal
        isOpen={isFindMeOpen}
        onClose={() => setIsFindMeOpen(false)}
        initialData={currentUserParticipant?.findMe || {}}
        onSave={handleUpdateFindMe}
      />

      {/* SOS Modal */}
      <SOSModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        poolId={pool?._id || id}
      />

      {/* Driver Fare Card Modal */}
      {showFareCard && (
        <div onClick={() => setShowFareCard(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div onClick={e => e.stopPropagation()} style={{ backgroundColor: '#0F172A', color: '#F8FAFC', borderRadius: '20px', padding: '28px 24px', width: '100%', maxWidth: '360px', fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: '#94A3B8', marginBottom: '4px' }}>BEELINE · AUTO FARE CARD</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#F8FAFC' }}>{pool.routeId?.startingPoint || pool.pickupLocation} → {pool.routeId?.destination || 'BMSCE Campus'}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '24px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>PASSENGERS</div>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#38BDF8' }}>{pool.participants?.length || 1}</div>
              </div>
              <div style={{ width: '1px', backgroundColor: '#1E293B' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>AGREED TOTAL</div>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#34D399' }}>₹{pool.estimatedTotalFare || 120}</div>
              </div>
              <div style={{ width: '1px', backgroundColor: '#1E293B' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>PER PERSON</div>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#FBBF24' }}>₹{pool.estimatedFarePerPerson || Math.round((pool.estimatedTotalFare || 120) / (pool.participants?.length || 1))}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#1E293B', borderRadius: '12px', padding: '12px 16px', fontSize: '12px', color: '#94A3B8', textAlign: 'center', marginBottom: '16px' }}>
              Each passenger pays <strong style={{ color: '#F8FAFC' }}>₹{pool.estimatedFarePerPerson || Math.round((pool.estimatedTotalFare || 120) / (pool.participants?.length || 1))}</strong> — total collected: <strong style={{ color: '#34D399' }}>₹{(pool.estimatedFarePerPerson || 0) * (pool.participants?.length || 1)}</strong>
            </div>
            <button onClick={() => setShowFareCard(false)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: 'none', backgroundColor: '#2563EB', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
