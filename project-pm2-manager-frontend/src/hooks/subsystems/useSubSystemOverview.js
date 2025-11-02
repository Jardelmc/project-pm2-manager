import { useState, useCallback, useEffect } from 'react';
import api from '../../utils/api';

export const useSubSystemOverview = (subSystemId, tabValue) => {
  const [overview, setOverview] = useState({ status: 'UNKNOWN', cpu: 0, memory: 0 });
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await api.get(`/subsystems/${subSystemId}/status`);
      if (data.success) {
        setOverview(data.data);
      } else {
        setOverview({ status: 'UNKNOWN', cpu: 0, memory: 0 });
      }
    } catch (err) {
      setOverview({ status: 'ERROR', cpu: 0, memory: 0 });
    } finally {
      setOverviewLoading(false);
    }
  }, [subSystemId]);

  useEffect(() => {
    if (tabValue === 0 && subSystemId) {
      setOverviewLoading(true);
      const intervalId = setInterval(fetchStatus, 3000);
      fetchStatus(); // Initial fetch
      return () => clearInterval(intervalId);
    }
  }, [tabValue, fetchStatus, subSystemId]);

  const handleAction = async (action) => {
    setActionLoading(action);
    setError(null);
    try {
      await api.post(`/subsystems/${subSystemId}/pm2-action`, { action });
      await fetchStatus(); // Refresh status immediately
      if (action === 'delete') {
        setOverview({ status: 'STOPPED', cpu: 0, memory: 0 });
      }
    } catch (err) {
      setError(err.response?.data?.error || `Falha ao executar ${action}`);
    } finally {
      setActionLoading(null);
    }
  };

  return { overview, overviewLoading, actionLoading, error, setError, handleAction };
};