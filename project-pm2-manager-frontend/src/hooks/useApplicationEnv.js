import { useState, useCallback, useEffect } from 'react';
import api from '../utils/api';

export const useApplicationEnv = (applicationId) => {
  const [appData, setAppData] = useState(null); // [{ _id, name, assigned_port, envVars: [...] }]
  const [networkInfo, setNetworkInfo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchData = useCallback(async () => {
    if (!applicationId) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      // Fetch env data and network info in parallel
      const [envRes, netRes] = await Promise.all([
        api.get(`/applications/${applicationId}/env`),
        api.get('/dashboard/network')
      ]);

      if (envRes.data.success) {
        setAppData(envRes.data.data);
      } else {
        throw new Error(envRes.data.error || 'Falha ao buscar variáveis de ambiente.');
      }

      if (netRes.data.success) {
        setNetworkInfo(netRes.data.data);
      } else {
        throw new Error(netRes.data.error || 'Falha ao buscar informações de rede.');
      }

    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveAll = async (payload) => {
    setSaveLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await api.put(`/applications/${applicationId}/env`, payload);
      if (data.success) {
        setAppData(data.data);
        setSuccess('Variáveis de ambiente salvas com sucesso!');
      } else {
        throw new Error(data.error || 'Falha ao salvar variáveis.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  const generateSecret = async (type, length) => {
    try {
      const { data } = await api.post('/dashboard/generate-secret', { type, length });
      if (data.success) {
        return data.data.secret;
      } else {
        throw new Error(data.error || 'Falha ao gerar secret.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      return null;
    }
  };

  return {
    loading,
    saveLoading,
    error,
    success,
    appData,
    networkInfo,
    setAppData,
    handleSaveAll,
    generateSecret,
    setError,
    setSuccess
  };
};