import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [liveTraffic, setLiveTraffic] = useState([]);

  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10
    });

    newSocket.on('connect', () => {
      console.log('🔌 Connected to gateway WebSocket');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Disconnected from gateway WebSocket');
      setConnected(false);
    });

    newSocket.on('security_alert', (alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 100));
    });

    newSocket.on('live_traffic', (traffic) => {
      setLiveTraffic(prev => [traffic, ...prev].slice(0, 200));
    });

    newSocket.on('system_stats', (stats) => {
      // Could be used for real-time stat updates
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const clearAlerts = () => setAlerts([]);
  const clearTraffic = () => setLiveTraffic([]);

  return (
    <SocketContext.Provider value={{
      socket,
      connected,
      alerts,
      liveTraffic,
      clearAlerts,
      clearTraffic
    }}>
      {children}
    </SocketContext.Provider>
  );
};
