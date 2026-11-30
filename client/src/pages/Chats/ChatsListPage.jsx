import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Clock, Users, ArrowRight, ShieldCheck } from 'lucide-react';
import BottomNav from '../../components/BottomNav/BottomNav';
import api from '../../services/api';

export default function ChatsListPage() {
  const navigate = useNavigate();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchChats() {
      try {
        const res = await api.get('/chats');
        if (res.data && res.data.chats) {
          setChats(res.data.chats);
        }
      } catch (err) {
        console.error('Failed to load chats:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchChats();
  }, []);

  return (
    <div className="screen">
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#111216', margin: 0 }}>
          Ride Chats
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Temporary coordination chats for your active shared rides
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
          Loading your chats...
        </div>
      ) : chats.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '40px 20px',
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
            <MessageSquare size={24} />
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
            No Active Chats
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', marginBottom: '18px' }}>
            When you join or create a shared pool, your private temporary ride chat will appear here.
          </p>
          <button className="btn-primary" onClick={() => navigate('/routes')}>
            Find a Ride Pool
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {chats.map((chat) => (
            <div
              key={chat._id}
              onClick={() => navigate(`/chats/${chat.poolId || chat._id}`)}
              style={{
                backgroundColor: 'var(--card-bg)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div style={{ flex: 1, paddingRight: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: '#111216' }}>
                    {chat.routeName}
                  </span>
                  <span
                    className={`tag-pill ${chat.status === 'completed' ? 'green' : 'blue'}`}
                    style={{ fontSize: '10px', textTransform: 'capitalize' }}
                  >
                    {chat.status}
                  </span>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {chat.lastMessage}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Users size={12} /> {chat.participantsCount} riders
                  </span>
                  <span>•</span>
                  <span>{new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
                color: 'var(--text-secondary)'
              }}>
                <ArrowRight size={16} />
              </div>
            </div>
          ))}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
