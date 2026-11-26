import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

/**
 * React hook for WebSocket connection with auto-reconnect
 */
export function useWebSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const handlersRef = useRef<Map<string, Set<Function>>>(new Map());

  useEffect(() => {
    const token = localStorage.getItem('cryptopilot_token');
    if (!token) return;

    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    socket.on('connect', () => { setIsConnected(true); setIsReconnecting(false); });
    socket.on('disconnect', () => { setIsConnected(false); });
    socket.on('reconnect_attempt', () => { setIsReconnecting(true); });
    socket.on('reconnect_failed', () => { setIsReconnecting(false); });

    // Forward events to registered handlers
    const events = ['marketUpdate', 'portfolioUpdate', 'alertTriggered', 'botUpdate', 'chatToken'];
    events.forEach(event => {
      socket.on(event, (data: any) => {
        const handlers = handlersRef.current.get(event);
        if (handlers) handlers.forEach(fn => fn(data));
      });
    });

    socketRef.current = socket;

    return () => { socket.disconnect(); socketRef.current = null; };
  }, []);

  const on = useCallback((event: string, handler: Function) => {
    if (!handlersRef.current.has(event)) handlersRef.current.set(event, new Set());
    handlersRef.current.get(event)!.add(handler);
    return () => { handlersRef.current.get(event)?.delete(handler); };
  }, []);

  const onMarketUpdate = useCallback((cb: Function) => on('marketUpdate', cb), [on]);
  const onPortfolioUpdate = useCallback((cb: Function) => on('portfolioUpdate', cb), [on]);
  const onAlertTriggered = useCallback((cb: Function) => on('alertTriggered', cb), [on]);
  const onBotUpdate = useCallback((cb: Function) => on('botUpdate', cb), [on]);

  return { socket: socketRef.current, isConnected, isReconnecting, onMarketUpdate, onPortfolioUpdate, onAlertTriggered, onBotUpdate };
}
