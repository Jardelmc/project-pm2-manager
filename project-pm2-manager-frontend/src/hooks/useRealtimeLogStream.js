import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../utils/api';

/**
 * Appends new log data to existing logs, ensuring the state doesn't grow indefinitely.
 * Keeps a maximum of ~1000 lines.
 */
const handleLogData = (prevLog, newData) => {
  if (prevLog === 'Nenhum log de output encontrado.' || prevLog === 'Nenhum log de erro encontrado.' || !prevLog) {
    return newData;
  }
  
  // Keep logs from getting too large in state, ~1000 lines
  const lines = prevLog.split('\n');
  const slicedLog = lines.length > 1000 ? lines.slice(lines.length - 1000).join('\n') : prevLog;
  
  // Ensure we don't add a leading newline if the previous log didn't have one
  const separator = slicedLog.endsWith('\n') ? '' : '\n';

  return slicedLog + separator + newData;
};

/**
 * Hook to fetch initial logs for a subsystem and then stream new logs via WebSocket.
 * This hook is always "on" and does not depend on tab state or user toggles.
 * @param {string} subSystemId - The ID of the subsystem to fetch logs for.
 * @param {string} pm2_name - The PM2 name to subscribe to for streaming.
 */
export const useRealtimeLogStream = (subSystemId, pm2_name) => {
  const [logs, setLogs] = useState({ out_log: '', err_log: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const ws = useRef(null);

  // 1. Initial Fetch
  const fetchInitialLogs = useCallback(async () => {
    if (!subSystemId) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/subsystems/${subSystemId}/logs`);
      if (data.success) {
        setLogs(data.data);
      } else {
        throw new Error(data.error || 'Falha ao buscar logs.');
      }
    } catch (err) {
      const fetchError = err.response?.data?.error || err.message;
      setLogs({ out_log: '', err_log: fetchError });
      setError(fetchError);
    } finally {
      setLoading(false);
    }
  }, [subSystemId]);

  useEffect(() => {
    fetchInitialLogs();
  }, [fetchInitialLogs]);

  // 2. WebSocket Management
  useEffect(() => {
    if (!pm2_name) {
      setError("PM2 name not provided, cannot stream logs.");
      return;
    }

    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Use the baseURL from the api instance
    const wsHost = api.defaults.baseURL.replace(/^(http|https):\/\//, '');
    const wsUrl = `${wsProto}//${wsHost}/logs-stream`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      setError(null); // FIX: Clear any previous error on success
      ws.current.send(JSON.stringify({ action: 'subscribe', pm2_name }));
    };

    ws.current.onmessage = (event) => {
      try {
        const log = JSON.parse(event.data);
        setLogs(prev => {
          if (log.type === 'log:out') {
            return { ...prev, out_log: handleLogData(prev.out_log, log.data) };
          }
          if (log.type === 'log:err') {
            return { ...prev, err_log: handleLogData(prev.err_log, log.data) };
          }
          return prev;
        });
      } catch (e) {
        console.error('Failed to parse log message', e);
      }
    };

    ws.current.onerror = (error) => {
      setError('Erro no WebSocket. Verifique o console.');
      console.error('WebSocket Error:', error);
    };

    // Cleanup function
    return () => {
      if (ws.current) {
        ws.current.close();
        ws.current = null;
      }
    };
  }, [pm2_name]); // FIX: Removed setError dependency

  return { logs, loading, error };
};