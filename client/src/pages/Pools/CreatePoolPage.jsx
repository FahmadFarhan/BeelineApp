import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Eye, Heart, Users, AlertCircle, ArrowRight, Check, Briefcase } from 'lucide-react';
import Header from '../../components/Header/Header';
import FareBreakdown from '../../components/FareBreakdown/FareBreakdown';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

const LANDMARKS = [
  'Pillar 43',
  'Pillar 44',
  'Pillar 45',
  'Pillar 46',
  'Pillar 47',
  'Metro Gate 1',
  'Metro Gate 2',
  'Bus Shelter'
];

const PREDEFINED_TAGS = [
  'Red Bag',
  'Blue Jacket',
  'Black Bag',
  'White Hoodie',
  'Black Backpack',
  'White shirt and blue pants',
  'Spectacles'
];

const COUNTDOWN_OPTIONS = [2, 5, 10, 15, 20];

export default function CreatePoolPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const routeIdParam = searchParams.get('routeId');
  const { user } = useAuth();

  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(routeIdParam || '');
  const [pickupLandmark, setPickupLandmark] = useState('Pillar 45');
  const [selectedTags, setSelectedTags] = useState(['Red Bag']);
  const [customDescription, setCustomDescription] = useState('');
  const [departureMinutes, setDepartureMinutes] = useState(5); // default 5 min per journey test
  const [capacity, setCapacity] = useState(4);
  const [womenOnly, setWomenOnly] = useState(false);
  const [fareBuffer, setFareBuffer] = useState(0);
  const [direction, setDirection] = useState('to_campus');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchRoutes() {
      try {
        const res = await api.get('/routes');
        if (res.data && res.data.routes) {
          setRoutes(res.data.routes);
          if (!selectedRouteId && res.data.routes.length > 0) {
            setSelectedRouteId(res.data.routes[0]._id);
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchRoutes();
  }, [selectedRouteId]);

  const selectedRoute = routes.find(r => String(r._id) === String(selectedRouteId));

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      if (selectedTags.length < 3) setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedRouteId) {
      return setError('Please select a route.');
    }

    if (womenOnly && user?.gender !== 'female') {
      return setError('Women-Only Mode is reserved for verified female students.');
    }

    setLoading(true);
    try {
      const res = await api.post('/pools', {
        routeId: selectedRouteId,
        pickupLocation: `${selectedRoute?.startingPoint || 'Pickup Point'} (${pickupLandmark})`,
        minutesUntilDeparture: departureMinutes,
        capacity,
        womenOnly,
        fareBuffer,
        direction,
        findMe: {
          meetingLocation: pickupLandmark,
          appearanceTags: selectedTags,
          customDescription: customDescription.trim()
        }
      });

      // Broadcast to socket
      const socket = getSocket();
      if (socket) {
        socket.emit('pool_updated', res.data.pool);
      }

      navigate(`/pools/${res.data.pool._id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create ride pool.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen no-bottom-nav">
      <Header title="Create Shared Pool" subtitle="Form a ride group with fellow BMSCE students" />

      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 14px',
          backgroundColor: 'var(--coral-light)',
          color: 'var(--coral)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          fontSize: '13px'
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Route Selector */}
        <div className="form-group">
          <label className="input-label">Corridor Route</label>
          <select
            className="input-field"
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
          >
            {routes.map(r => (
              <option key={r._id} value={r._id}>
                {r.startingPoint} → {r.destination} (₹{r.estimatedFare})
              </option>
            ))}
          </select>
        </div>

        {/* Departure Countdown Selection (Feature 4) */}
        <div>
          <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Clock size={15} color="var(--blue)" />
            <span>DEPARTURE COUNTDOWN (MINUTES)</span>
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {COUNTDOWN_OPTIONS.map(mins => (
              <button
                key={mins}
                type="button"
                onClick={() => setDepartureMinutes(mins)}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: 'var(--radius-md)',
                  border: departureMinutes === mins ? '2px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: departureMinutes === mins ? 'var(--blue-light)' : 'var(--card-bg)',
                  color: departureMinutes === mins ? 'var(--blue)' : 'var(--text-primary)',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        {/* Find Me Meeting Spot (Feature 3) */}
        <div>
          <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <MapPin size={15} color="var(--blue)" />
            <span>PICKUP MEETING PILLAR / SPOT</span>
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {LANDMARKS.map(land => (
              <button
                key={land}
                type="button"
                onClick={() => setPickupLandmark(land)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: pickupLandmark === land ? '2px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: pickupLandmark === land ? 'var(--blue-light)' : 'var(--card-bg)',
                  color: pickupLandmark === land ? 'var(--blue)' : 'var(--text-primary)',
                  fontWeight: pickupLandmark === land ? 700 : 500,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                {land}
              </button>
            ))}
          </div>
        </div>

        {/* Appearance Tags (Feature 3) */}
        <div>
          <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Eye size={15} color="var(--blue)" />
            <span>YOUR IDENTIFYING TAGS</span>
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {PREDEFINED_TAGS.map(tag => {
              const sel = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    border: sel ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                    backgroundColor: sel ? 'var(--blue-light)' : 'var(--card-bg)',
                    color: sel ? 'var(--blue)' : 'var(--text-secondary)',
                    fontWeight: sel ? 600 : 500,
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {sel && <Check size={12} strokeWidth={3} />}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Direction Toggle */}
        <div style={{ marginBottom: '4px' }}>
          <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>DIRECTION</label>
          <div style={{ display: 'flex', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-full)', padding: '3px', border: '1px solid var(--border)' }}>
            {[{ key: 'to_campus', label: '🏫 To BMSCE' }, { key: 'from_campus', label: '🏠 From BMSCE' }].map(opt => (
              <button key={opt.key} type="button" onClick={() => setDirection(opt.key)} style={{ flex: 1, padding: '7px 10px', borderRadius: 'var(--radius-full)', border: 'none', fontSize: '12px', fontWeight: direction === opt.key ? 700 : 500, backgroundColor: direction === opt.key ? 'var(--blue)' : 'transparent', color: direction === opt.key ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s' }}>{opt.label}</button>
            ))}
          </div>
        </div>

        {/* Capacity & Women-Only Settings */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="input-label">Auto Capacity</label>
            <select
              className="input-field"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
            >
              <option value={2}>2 Passengers</option>
              <option value={3}>3 Passengers</option>
              <option value={4}>4 Passengers (Standard)</option>
            </select>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '10px 12px',
              backgroundColor: womenOnly ? 'var(--coral-light)' : 'var(--surface)',
              borderRadius: 'var(--radius-md)',
              border: womenOnly ? '1px solid #FFD1D1' : '1px solid transparent'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: womenOnly ? 'var(--coral)' : 'var(--text-primary)' }}>
                Women-Only
              </span>
              <input
                type="checkbox"
                checked={womenOnly}
                onChange={(e) => setWomenOnly(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--coral)' }}
              />
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Restricted to verified women
            </span>
          </div>
        </div>

        {/* Peak / Luggage Auto Fare Buffer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            backgroundColor: fareBuffer > 0 ? 'var(--blue-light)' : 'var(--surface)',
            borderRadius: 'var(--radius-md)',
            border: fareBuffer > 0 ? '1.5px solid var(--blue)' : '1px solid var(--border)',
            transition: 'all 0.2s'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Briefcase size={18} color={fareBuffer > 0 ? 'var(--blue)' : 'var(--text-secondary)'} />
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: fareBuffer > 0 ? 'var(--blue)' : 'var(--text-primary)' }}>
                Peak / Luggage Buffer (+₹20)
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0 }}>
                Adds ₹20 total to driver estimate for rain, peak rush, or college bags
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFareBuffer(fareBuffer > 0 ? 0 : 20)}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              border: fareBuffer > 0 ? 'none' : '1px solid var(--border)',
              backgroundColor: fareBuffer > 0 ? 'var(--blue)' : 'var(--card-bg)',
              color: fareBuffer > 0 ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {fareBuffer > 0 ? 'Active (+₹20)' : 'Add +₹20'}
          </button>
        </div>

        {/* Fare Preview */}
        <FareBreakdown
          totalFare={selectedRoute?.estimatedFare || 120}
          passengerCount={capacity}
          fareBuffer={fareBuffer}
          showTable={false}
        />

        <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '8px' }}>
          <span>{loading ? 'Creating Pool...' : 'Create Pool & Open Lobby'}</span>
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}
