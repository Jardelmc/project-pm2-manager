import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../../utils/api';

export const useSubSystemScripts = (subSystemId, tabValue) => {
  const [scripts, setScripts] = useState([]);
  const [selectedScript, setSelectedScript] = useState('');
  const [fetchLoading, setFetchLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState("");
  const [error, setError] = useState(null);
  const ws = useRef(null);

  // 1. Fetch available scripts (HTTP)
  const fetchScripts = useCallback(async () => {
    setFetchLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/subsystems/${subSystemId}/scripts`);
      if (data.success) {
        setScripts(data.data);
        if (data.data.length > 0 && !selectedScript) {
          setSelectedScript(data.data[0]);
        }
     
       } else {
        throw new Error(data.error || 'Falha ao buscar scripts.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setScripts([]);
    } finally {
      setFetchLoading(false);
    }
  }, [subSystemId, selectedScript]);

  // Fetch scripts when tab becomes active
  useEffect(() => {
    if (tabValue === 4) {
      fetchScripts();
    }
  }, [tabValue, fetchScripts]);

  // 2. WebSocket connection management
  const connectWebSocket = useCallback(() => {
    if (!subSystemId || !selectedScript) return;

    // Clear old state
    setLogs(`Iniciando 'npm run ${selectedScript}'...\n`);
    setError(null);
    setIsRunning(true);

    // FIX: Standardize WebSocket URL construction
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = api.defaults.baseURL.replace(/^(http|https):\/\//, '');
    const wsUrl = `${wsProto}//${wsHost}/logs-stream`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      ws.current.send(JSON.stringify({ 
        action: 'script:start', 
        subSystemId: subSystemId, 
        scriptName: selectedScript 
      }));
    };

    ws.current.onmessage = (event) => 
 {
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === 'script:stdout' ||
 msg.type === 'script:stderr') {
          setLogs(prev => prev + msg.data);
         } else if (msg.type === 'script:error') {
          setError(msg.error);
          setIsRunning(false);
          ws.current.close();
         } else if (msg.type === 'script:exit') {
          setLogs(prev => prev + `\n--- Processo finalizado com código ${msg.code} ---`);
         setIsRunning(false);
          ws.current.close();
        }
      } catch (e) {
        console.error('Failed to parse script message', e);
       setError('Falha ao processar mensagem do WebSocket.');
      }
    };

    ws.current.onerror = (err) => {
      console.error('Script WebSocket Error:', err);
      setError('Erro na conexão WebSocket para o script.');
      setIsRunning(false);
    };

    ws.current.onclose = () => {
      setIsRunning(false);
      ws.current = null;
    };

  }, [subSystemId, selectedScript]);

  // 3. Cleanup WebSocket on tab change or unmount
  useEffect(() => {
    return () => {
      if (ws.current) {
        ws.current.close();
        ws.current = null;
      }
    };
  }, []);

  // 4. Handlers
  const handleRunScript = () => {
    if (isRunning) return;
    connectWebSocket();
  };

  const handleStopScript = () => {
    if (ws.current) {
      ws.current.close();
 // This will trigger 'onclose' and 'handleConnection' on backend
    }
    setLogs(prev => prev + "\n--- Processo interrompido pelo usuário ---");
    setIsRunning(false);
  };

  const handleSendInput = (input) => {
    if (ws.current && isRunning) {
      // Echo input to local terminal
      setLogs(prev => prev + input + '\n');
      ws.current.send(JSON.stringify({ action: 'script:stdin', data: input }));
    }
  };

  return {
    scripts,
    selectedScript,
    setSelectedScript,
    fetchLoading,
    isRunning,
    logs,
    error,
    setError,
    handleRunScript,
    handleSendInput,
    handleStopScript
  };
};