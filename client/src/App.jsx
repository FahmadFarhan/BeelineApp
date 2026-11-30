import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Pages
import LandingPage from './pages/Landing/LandingPage';
import RegisterPage from './pages/Auth/RegisterPage';
import VerifyPage from './pages/Auth/VerifyPage';
import VerifiedSuccessPage from './pages/Auth/VerifiedSuccessPage';
import LoginPage from './pages/Auth/LoginPage';
import RoutesHomePage from './pages/Routes/RoutesHomePage';
import RouteLobbyPage from './pages/Lobby/RouteLobbyPage';
import CreatePoolPage from './pages/Pools/CreatePoolPage';
import PoolDetailsPage from './pages/Pools/PoolDetailsPage';
import ChatsListPage from './pages/Chats/ChatsListPage';
import ChatRoomPage from './pages/Chats/ChatRoomPage';
import ProfilePage from './pages/Profile/ProfilePage';
import AdminDashboardPage from './pages/Admin/AdminDashboardPage';
import CorridorAlertToast from './components/Notifications/CorridorAlertToast';

// Styles
import './styles/global.css';

// Protected Route Guard
function ProtectedRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="screen no-bottom-nav" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading Beeline session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/landing" replace />;
  }

  return children;
}

// Admin Route Guard
function AdminRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/landing" replace />;
  if (user?.role !== 'admin') return <Navigate to="/routes" replace />;

  return children;
}

// Public Route Guard (redirects to /routes if already logged in)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to="/routes" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <div className="app-container">
      <CorridorAlertToast />
      <Routes>
        {/* Onboarding & Authentication */}
        <Route path="/landing" element={<PublicRoute><LandingPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/verified-success" element={<VerifiedSuccessPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

        {/* Protected Core Application */}
        <Route path="/routes" element={<ProtectedRoute><RoutesHomePage /></ProtectedRoute>} />
        <Route path="/lobby/:routeId" element={<ProtectedRoute><RouteLobbyPage /></ProtectedRoute>} />
        <Route path="/create-pool" element={<ProtectedRoute><CreatePoolPage /></ProtectedRoute>} />
        <Route path="/pools/:id" element={<ProtectedRoute><PoolDetailsPage /></ProtectedRoute>} />
        <Route path="/chats" element={<ProtectedRoute><ChatsListPage /></ProtectedRoute>} />
        <Route path="/chats/:poolId" element={<ProtectedRoute><ChatRoomPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />

        {/* Default Redirect */}
        <Route path="/" element={<Navigate to="/routes" replace />} />
        <Route path="*" element={<Navigate to="/routes" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
