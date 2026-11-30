import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, ShieldAlert, CheckCircle2, Clock, MapPin, AlertCircle, Info } from 'lucide-react';
import Countdown from '../../components/Countdown/Countdown';
import SOSModal from '../../components/SOSButton/SOSModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

export default function ChatRoomPage() {
  const { poolId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [chat, setChat] = useState(null);
  const [pool, setPool] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputContent, setInputContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState({});

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatData = async () => {
    try {
      const res = await api.get(`/chats/${poolId}`);
      if (res.data) {
        setChat(res.data.chat);
        setPool(res.data.pool);
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load chat.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChatData();
  }, [poolId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  // Real-time socket message & typing event handlers
  useEffect(() => {
    const socket = getSocket();
    const currentUserId = user?._id || user?.id;

    if (socket && poolId) {
      socket.emit('join_pool_room', { poolId, studentName: user?.name });

      // Live incoming messages
      socket.on('new_message', (msg) => {
        setMessages((prev) => [...prev, msg]);
      });

      // Typing start from peer
      socket.on('typing_start', ({ userId, userName }) => {
        if (!userId || String(userId) === String(currentUserId)) return;
        setTypingUsers((prev) => ({
          ...prev,
          [userId]: userName || 'Student'
        }));
      });

      // Typing stop from peer
      socket.on('typing_stop', ({ userId }) => {
        setTypingUsers((prev) => {
          if (!prev[userId]) return prev;
          const updated = { ...prev };
          delete updated[userId];
          return updated;
        });
      });

      // Pool updates (status transitions, departure, completion)
      socket.on('pool_updated', () => {
        fetchChatData();
      });

      socket.on('pool_status_changed', (data) => {
        if (data && String(data.poolId) === String(pool?._id || poolId)) {
          fetchChatData();
        }
      });

      socket.on('pool_completed', (data) => {
        if (data && String(data.poolId) === String(pool?._id || poolId)) {
          fetchChatData();
        }
      });

      return () => {
        socket.emit('leave_pool_room', { poolId, studentName: user?.name });
        socket.off('new_message');
        socket.off('typing_start');
        socket.off('typing_stop');
        socket.off('pool_updated');
        socket.off('pool_status_changed');
        socket.off('pool_completed');

        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        if (isTypingRef.current) {
          socket.emit('typing_stop', {
            poolId: pool?._id || poolId,
            userId: currentUserId
          });
        }
      };
    }
  }, [poolId, user, pool?._id]);

  const stopTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      const socket = getSocket();
      const currentUserId = user?._id || user?.id;
      if (socket && currentUserId) {
        socket.emit('typing_stop', {
          poolId: pool?._id || poolId,
          userId: currentUserId
        });
      }
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputContent(val);

    const socket = getSocket();
    const currentUserId = user?._id || user?.id;

    if (socket && currentUserId) {
      if (!isTypingRef.current && val.trim().length > 0) {
        isTypingRef.current = true;
        socket.emit('typing_start', {
          poolId: pool?._id || poolId,
          userId: currentUserId,
          userName: user?.name || 'Student'
        });
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        stopTyping();
      }, 1500);
    }
  };

  const handleSendMessage = async (text, type = 'text') => {
    const content = (text || inputContent).trim();
    if (!content || !chat) return;

    stopTyping();

    try {
      const res = await api.post(`/chats/${chat._id}/messages`, {
        content,
        messageType: type
      });

      const socket = getSocket();
      if (socket) {
        socket.emit('send_message', {
          ...res.data.message,
          poolId: pool?._id || poolId
        });
      }

      setMessages((prev) => [...prev, res.data.message]);
      setInputContent('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send message.');
    }
  };

  const handleConfirmMeetup = async () => {
    if (!window.confirm('Confirm that all passengers met and completed the ride? This will grant +0.2 Karma!')) {
      return;
    }
    try {
      await api.post(`/pools/${pool?._id || poolId}/complete`);
      const socket = getSocket();
      if (socket) {
        socket.emit('pool_updated', { _id: pool?._id || poolId, status: 'completed' });
        socket.emit('pool_completed', { poolId: pool?._id || poolId, status: 'completed' });
      }
      fetchChatData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not complete ride.');
    }
  };

  if (loading) {
    return (
      <div className="screen no-bottom-nav" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading ride coordination chat...</p>
      </div>
    );
  }

  const isCompleted = chat?.status === 'completed' || pool?.status === 'completed';
  const isExpired = chat?.status === 'expired' || pool?.status === 'expired';
  const isChatActive = chat?.status === 'active' && !isCompleted && !isExpired;
  const routeName = pool?.routeId?.routeName || pool?.pickupLocation || 'Ride Coordination';

  const typingNames = Object.values(typingUsers);
  let typingLabel = '';
  if (typingNames.length === 1) {
    typingLabel = `${typingNames[0]} is typing...`;
  } else if (typingNames.length === 2) {
    typingLabel = `${typingNames[0]} and ${typingNames[1]} are typing...`;
  } else if (typingNames.length > 2) {
    typingLabel = `${typingNames[0]} and ${typingNames.length - 1} others are typing...`;
  }

  return (
    <div className="screen no-bottom-nav" style={{ padding: '0 0 16px 0', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Fixed Header */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border)',
          backgroundColor: 'var(--card-bg, #FFFFFF)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="back-button" onClick={() => navigate(-1)} style={{ width: '32px', height: '32px' }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              {routeName}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {pool?.participants?.length || 1} passenger{pool?.participants?.length > 1 ? 's' : ''}
              </span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: isChatActive ? 'var(--green)' : 'var(--text-secondary)' }}>
                {isCompleted ? 'Ride Completed' : isExpired ? 'Expired' : pool?.status === 'departed' ? 'Departed' : 'Active Pool'}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setIsSosOpen(true)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--coral-light)',
              color: 'var(--coral)',
              border: 'none',
              fontSize: '11px',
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
        </div>
      </div>

      {/* Meetup Coordination Card */}
      <div
        style={{
          padding: '10px 16px',
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
          <MapPin size={14} color="var(--blue)" />
          <span>Meetup: <strong style={{ color: 'var(--text-primary)' }}>{pool?.pickupLocation}</strong></span>
        </div>

        {pool?.departureTime && !isCompleted && !isExpired && (
          <Countdown departureTime={pool.departureTime} compact={true} />
        )}
      </div>

      {/* Confirm Meetup Action Banner */}
      {isChatActive && (
        <div
          style={{
            padding: '8px 16px',
            backgroundColor: 'var(--green-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: 'var(--green)'
          }}
        >
          <span style={{ fontWeight: 600 }}>All passengers arrived at the pillar?</span>
          <button
            onClick={handleConfirmMeetup}
            style={{
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--green)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <CheckCircle2 size={13} />
            <span>Confirm Meetup (+0.2)</span>
          </button>
        </div>
      )}

      {/* Message Stream */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {/* Ephemeral chat disclaimer banner */}
        <div
          style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface)',
            border: '1px dashed var(--border)',
            textAlign: 'center',
            fontSize: '11px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <Info size={13} />
          <span>Temporary coordination chat: Messages auto-purge after ride completes.</span>
        </div>

        {messages.map((msg, index) => {
          const isSystem = msg.messageType === 'system';
          const isMe = String(msg.senderId) === String(user?._id || user?.id);

          if (isSystem) {
            return (
              <div
                key={msg._id || index}
                style={{
                  alignSelf: 'center',
                  maxWidth: '85%',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--surface)',
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                  textAlign: 'center',
                  border: '1px solid var(--border)'
                }}
              >
                {msg.content}
              </div>
            );
          }

          return (
            <div
              key={msg._id || index}
              style={{
                alignSelf: isMe ? 'flex-end' : 'flex-start',
                maxWidth: '78%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isMe ? 'flex-end' : 'flex-start'
              }}
            >
              {!isMe && (
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '3px', marginLeft: '4px' }}>
                  {msg.senderName}
                </span>
              )}

              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  backgroundColor: isMe ? 'var(--blue)' : 'var(--card-bg, #FFFFFF)',
                  color: isMe ? '#FFFFFF' : 'var(--text-primary)',
                  boxShadow: 'var(--shadow-sm)',
                  border: isMe ? 'none' : '1px solid var(--border)',
                  fontSize: '14px',
                  lineHeight: '1.4',
                  wordBreak: 'break-word'
                }}
              >
                {msg.content}
              </div>

              <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', padding: '0 4px' }}>
                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
              </span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Real-Time Active Typing Pill */}
      {typingLabel && (
        <div
          style={{
            padding: '6px 16px',
            fontSize: '12px',
            color: 'var(--blue)',
            fontWeight: 600,
            backgroundColor: 'var(--blue-light)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span style={{ display: 'inline-flex', gap: '3px' }}>
            <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: 'var(--blue)' }} />
            <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: 'var(--blue)' }} />
            <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: 'var(--blue)' }} />
          </span>
          <span>{typingLabel}</span>
        </div>
      )}

      {/* Quick Action Chips */}
      {isChatActive && (
        <div style={{ padding: '6px 16px', display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', backgroundColor: 'var(--card-bg, #FFFFFF)' }}>
          {['On my way', 'Here at the pillar', 'Running 2 mins late'].map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => handleSendMessage(quick, 'quick_action')}
              style={{
                whiteSpace: 'nowrap',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {quick}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Composer */}
      {isChatActive ? (
        <div style={{ padding: '8px 16px', backgroundColor: 'var(--card-bg, #FFFFFF)', borderTop: '1px solid var(--border)' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <input
              type="text"
              className="input-field"
              placeholder="Message your pool passengers..."
              value={inputContent}
              onChange={handleInputChange}
              onBlur={stopTyping}
              style={{ height: '44px', borderRadius: 'var(--radius-full)' }}
            />
            <button
              type="submit"
              disabled={!inputContent.trim()}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: inputContent.trim() ? 'var(--blue)' : 'var(--surface)',
                color: inputContent.trim() ? '#FFFFFF' : 'var(--text-muted)',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: inputContent.trim() ? 'pointer' : 'default',
                flexShrink: 0
              }}
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      ) : (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--surface)',
            borderTop: '1px solid var(--border)',
            textAlign: 'center',
            fontSize: '12px',
            color: 'var(--text-secondary)'
          }}
        >
          🔒 <strong>Temporary chat closed:</strong> This ride is {pool?.status || chat?.status}. No further messages can be sent.
        </div>
      )}

      {/* SOS Modal */}
      <SOSModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        poolId={pool?._id || poolId}
      />
    </div>
  );
}
