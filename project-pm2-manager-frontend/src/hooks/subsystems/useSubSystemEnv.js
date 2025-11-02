import { useState, useCallback, useEffect } from 'react';
import api from '../../utils/api';

export const useSubSystemEnv = (subSystemId, tabValue) => {
  const [envVars, setEnvVars] = useState([]);
  const [envLoading, setEnvLoading] = useState(false);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchEnv = useCallback(async () => {
    setEnvLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await api.get(`/subsystems/${subSystemId}/env`);
      if (data.success) {
        setEnvVars(data.data);
      } else {
        throw new Error(data.error || 'Falha ao buscar variáveis.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setEnvLoading(false);
    }
  }, [subSystemId]);

  useEffect(() => {
    if (tabValue === 2) {
      fetchEnv();
    }
  }, [tabValue, fetchEnv]);

  const handleEnvChange = (index, field, value) => {
    const newEnvVars = [...envVars];
    newEnvVars[index] = { ...newEnvVars[index], [field]: value };
    setEnvVars(newEnvVars);
  };

  const handleAddEnvVar = () => {
    setEnvVars([...envVars, { _id: `new-${Date.now()}`, key: '', value: '' }]);
  };

  const handleRemoveEnvVar = (index) => {
    const newEnvVars = envVars.filter((_, i) => i !== index);
    setEnvVars(newEnvVars);
  };

  const handleSaveEnv = async () => {
    setEnvLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = envVars.map(v => ({ key: v.key, value: v.value, is_from_example: v.is_from_example }));
      const { data } = await api.put(`/subsystems/${subSystemId}/env`, payload);
      if (data.success) {
        setEnvVars(data.data);
        setSuccess('Variáveis salvas com sucesso!');
      } else {
        throw new Error(data.error || 'Falha ao salvar.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setEnvLoading(false);
    }
  };

  const handleGenerateEnvFile = async () => {
    setGenerateLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await api.post(`/subsystems/${subSystemId}/env/generate-file`);
      if (data.success) {
        setSuccess(data.message || 'Arquivo .env gerado com sucesso!');
      } else {
        throw new Error(data.error || 'Falha ao gerar arquivo .env.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setGenerateLoading(false);
    }
  };

  return { 
    envVars, 
    envLoading, 
    generateLoading,
    error, 
    setError, 
    success,
    setSuccess,
    handleSaveEnv, 
    handleAddEnvVar, 
    handleRemoveEnvVar, 
    handleEnvChange,
    handleGenerateEnvFile
  };
};