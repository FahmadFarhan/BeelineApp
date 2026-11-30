import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Award, TrendingDown, Car, Phone, ShieldAlert, LogOut, ChevronRight, User, Plus, Trash2, CheckCircle2, Moon, Sun, RotateCcw } from 'lucide-react';
import Header from '../../components/Header/Header';
import BottomNav from '../../components/BottomNav/BottomNav';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle';
import SOSModal from '../../components/SOSButton/SOSModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [rides, setRides] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'contacts'
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);
  const [loading, setLoading] = useState(true);

  // Demo Reset State
  const [resettingDemo, setResettingDemo] = useState(false);
  const [resetToast, setResetToast] = useState('');
  const [devResetAvailable, setDevResetAvailable] = useState(true);

  const fetchProfileData = async () => {
    try {
      const [ridesRes, contactsRes] = await Promise.all([
        api.get('/users/rides'),
        api.get('/safety/contacts')
      ]);
      if (ridesRes.data) setRides(ridesRes.data.rides || []);
      if (contactsRes.data) setContacts(contactsRes.data.contacts || []);
      refreshUser();
    } catch (err) {
      console.warn('Profile fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all demo pools, chats, and karma back to default seed state?')) {
      return;
    }
    setResettingDemo(true);
    setResetToast('');
    try {
      await api.post('/dev/reset-demo');
      setResetToast('Demo data restored: 6 users & 14 pools ready ✓');
      await refreshUser();
      await fetchProfileData();
      setTimeout(() => setResetToast(''), 5000);
    } catch (err) {
      if (err.response?.status === 404) {
        setDevResetAvailable(false);
      } else {
        alert(err.response?.data?.error || 'Failed to reset demo data.');
      }
    } finally {
      setResettingDemo(false);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;

    try {
      const res = await api.post('/safety/contacts', {
        name: newContactName.trim(),
        phone: newContactPhone.trim(),
        relationship: 'Trusted Contact'
      });
      setContacts(res.data.contacts || []);
      setNewContactName('');
      setNewContactPhone('');
      setShowAddContact(false);
    } catch (err) {
      alert('Could not add contact.');
    }
  };

  const handleDeleteContact = async (contactId) => {
    try {
      const res = await api.delete(`/safety/contacts/${contactId}`);
      setContacts(res.data.contacts || []);
    } catch (err) {
      alert('Could not delete contact.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/landing');
  };

  return (
    <div className="screen">
      {/* Profile Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
          Student Profile
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--coral)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </div>

      {/* Student Badge Card */}
      <div
        className="card-box"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '20px'
        }}
      >
        <div
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'var(--blue-light)',
            overflow: 'hidden',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            fontWeight: 800,
            color: 'var(--blue)'
          }}
        >
          {user?.profileImage ? (
            <img src={user.profileImage} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            (user?.name || 'S').charAt(0)
          )}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {user?.name || 'BMSCE Student'}
            </h2>
            <CheckCircle2 size={16} color="var(--green)" />
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
            {user?.email}
          </p>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
            {user?.college || 'BMS College of Engineering'}
          </p>
        </div>
      </div>

      {/* Key Stats Row: Karma, Savings, Rides */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
        {/* Karma */}
        <div
          className="card-box"
          style={{
            padding: '12px 10px',
            textAlign: 'center'
          }}
        >
          <Award size={18} color="var(--blue)" style={{ margin: '0 auto 4px auto' }} />
          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {Number(user?.karmaScore || 5.0).toFixed(1)}
          </div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Karma Score
          </div>
        </div>

        {/* Savings */}
        <div
          className="card-box"
          style={{
            padding: '12px 10px',
            textAlign: 'center'
          }}
        >
          <TrendingDown size={18} color="var(--green)" style={{ margin: '0 auto 4px auto' }} />
          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--green)' }}>
            ₹{user?.totalSavings || 0}
          </div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Total Saved
          </div>
        </div>

        {/* Total Rides */}
        <div
          className="card-box"
          style={{
            padding: '12px 10px',
            textAlign: 'center'
          }}
        >
          <Car size={18} color="var(--text-secondary)" style={{ margin: '0 auto 4px auto' }} />
          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {user?.totalRides || 0}
          </div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Shared Rides
          </div>
        </div>
      </div>

      {/* Dark Mode Switcher Row */}
      <div
        className="card-box"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isDark ? <Moon size={18} color="var(--blue)" /> : <Sun size={18} color="#FACC15" />}
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Appearance Theme
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Currently set to {isDark ? 'Dark Mode' : 'Light Mode'}
            </div>
          </div>
        </div>
        <ThemeToggle />
      </div>

      {/* Admin Panel Access Link */}
      {user?.role === 'admin' && (
        <div
          onClick={() => navigate('/admin')}
          className="card-box"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            marginBottom: '16px',
            cursor: 'pointer',
            border: '1.5px solid var(--blue)',
            backgroundColor: 'var(--blue-light)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={20} color="var(--blue)" />
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--blue)' }}>
                Admin Governance Panel
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                Manage SOS alerts, corridors, and student safety
              </div>
            </div>
          </div>
          <ChevronRight size={18} color="var(--blue)" />
        </div>
      )}

      {/* SOS Quick Button */}
      <div
        onClick={() => setIsSosOpen(true)}
        style={{
          backgroundColor: 'var(--coral-light)',
          border: '1px solid rgba(255, 107, 107, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          marginBottom: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldAlert size={20} color="var(--coral)" />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--coral)' }}>
              SOS Buddy Emergency Support
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Test emergency flow & speed dial campus security
            </div>
          </div>
        </div>
        <ChevronRight size={18} color="var(--coral)" />
      </div>

      {/* Tabs: Ride History vs Trusted Contacts */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: '16px' }}>
        <button
          onClick={() => setActiveTab('history')}
          style={{
            flex: 1,
            padding: '10px 0',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'history' ? '2.5px solid var(--blue)' : 'none',
            color: activeTab === 'history' ? 'var(--blue)' : 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Ride History ({rides.length})
        </button>
        <button
          onClick={() => setActiveTab('contacts')}
          style={{
            flex: 1,
            padding: '10px 0',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'contacts' ? '2.5px solid var(--blue)' : 'none',
            color: activeTab === 'contacts' ? 'var(--blue)' : 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Trusted Contacts ({contacts.length})
        </button>
      </div>

      {/* Tab 1: Ride History */}
      {activeTab === 'history' && (
        <div>
          {rides.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              No completed rides yet. Once you complete a ride and confirm meetup, it appears here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {rides.map((ride) => (
                <div
                  key={ride._id}
                  className="card-box"
                  style={{
                    padding: '12px 14px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {ride.routeName}
                    </span>
                    <span className="tag-pill green" style={{ fontSize: '11px' }}>
                      Saved ₹{ride.estimatedIndividualSaving}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span>Paid ₹{ride.estimatedIndividualFare} (shared ₹{ride.estimatedTotalFare} fare)</span>
                    <span>{new Date(ride.completedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Trusted Contacts */}
      {activeTab === 'contacts' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Contacts notified when SOS Buddy is activated
            </span>
            <button
              onClick={() => setShowAddContact(!showAddContact)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--blue)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Plus size={14} />
              <span>Add Contact</span>
            </button>
          </div>

          {showAddContact && (
            <form
              onSubmit={handleAddContact}
              style={{
                backgroundColor: 'var(--surface)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                marginBottom: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <input
                type="text"
                className="input-field"
                placeholder="Contact Name (e.g. Dad, Sister)"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                style={{ height: '40px' }}
                required
              />
              <input
                type="tel"
                className="input-field"
                placeholder="Phone Number (+91 98450 ...)"
                value={newContactPhone}
                onChange={(e) => setNewContactPhone(e.target.value)}
                style={{ height: '40px' }}
                required
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn-primary" style={{ height: '40px', fontSize: '13px' }}>
                  Save Contact
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddContact(false)}
                  style={{ height: '40px', fontSize: '13px' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {contacts.map((contact) => (
              <div
                key={contact._id}
                className="card-box"
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {contact.name}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {contact.phone} • {contact.relationship || 'Emergency'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <a
                    href={`tel:${contact.phone}`}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--green-light)',
                      color: 'var(--green)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none'
                    }}
                  >
                    <Phone size={14} />
                  </a>
                  <button
                    onClick={() => handleDeleteContact(contact._id)}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-secondary)',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Academic Evaluation Demo Reset Utility */}
      {devResetAvailable && (
        <div
          style={{
            marginTop: '24px',
            marginBottom: '16px',
            padding: '14px 16px',
            backgroundColor: 'var(--surface)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border)',
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.04em' }}>
            Academic Evaluation Utility
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resettingDemo}
            style={{
              padding: '8px 16px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--card-bg, #FFFFFF)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: resettingDemo ? 'default' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <RotateCcw size={14} />
            <span>{resettingDemo ? 'Resetting Demo...' : 'Reset Demo Environment'}</span>
          </button>
          {resetToast && (
            <div style={{ fontSize: '11px', color: 'var(--green)', fontWeight: 600, marginTop: '8px' }}>
              {resetToast}
            </div>
          )}
        </div>
      )}

      {/* SOS Modal */}
      <SOSModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
      />

      <BottomNav />
    </div>
  );
}
