import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, MessageSquare, User } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { id: 'routes', label: 'Routes', path: '/routes', icon: MapPin },
    { id: 'chats', label: 'Chats', path: '/chats', icon: MessageSquare },
    { id: 'profile', label: 'Profile', path: '/profile', icon: User }
  ];

  return (
    <nav className="bottom-nav">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = location.pathname.startsWith(tab.path);
        return (
          <button
            key={tab.id}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            <span className="nav-label">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
