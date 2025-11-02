import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../../utils/api';

export const useSubSystemLogs = (subSystemId, pm2_name, tabValue) => {
  const [logs, setLogs] = useState({ out_log: '', err_log: '' });
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const ws = useRef(null);

  const handleFetchLogs = useCallback(async () => {
    setLogsLoading(true);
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
      setLogsLoading(false);
    }
  }, [subSystemId]);

  // Initial fetch when tab becomes active
  useEffect(() => {
    if (tabValue === 3) {
      handleFetchLogs();
    }
  }, [tabValue, handleFetchLogs]);

  // WebSocket management
  useEffect(() => {
    const handleLogData = (prevLog, newData) => {
      if (prevLog === 'Nenhum log de output encontrado.' || prevLog === 'Nenhum log de erro encontrado.' || !prevLog) {
        return newData;
      }
      return prevLog + newData;
    };

    if (tabValue === 3 && autoRefresh && pm2_name) {
      // Connect WebSocket
      const wsProto = window.location.protocol === 'https:' 
 ? 'wss:' : 'ws:';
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

      ws.current.onclose = () => {
        
      };
 // Cleanup function
      return () => {
        if (ws.current) {
          ws.current.close();
 ws.current = null;
        }
      };
 } else {
      // Not streaming
      if (ws.current) {
        ws.current.close();
 ws.current = null;
      }
    }
  }, [tabValue, autoRefresh, pm2_name]); // FIX: Removed setError dependency

  return { logs, logsLoading, error, setError, handleFetchLogs, autoRefresh, setAutoRefresh };
};