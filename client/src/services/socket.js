import { io } from 'socket.io-client';

// Connect to current origin, which proxies WebSockets via Vite
let socket = null;

export function getSocket() {
  if (!socket) {
    const token = localStorage.getItem('beeline_token');
    const rawApiUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/+$/, '') : '';
    const socketUrl = rawApiUrl
      ? rawApiUrl
      : (window.location.hostname === 'localhost'
        ? '/'
        : `http://${window.location.hostname}:5000`);
    socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected to Beeline server:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected from server');
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
