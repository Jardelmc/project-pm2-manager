import { useState, useEffect } from 'react';
import api from '../../utils/api';

export const useSubSystemDeploy = (subSystem, tabValue) => {
  const [deploy, setDeploy] = useState(null);
  const [deployLoading, setDeployLoading] = useState(false);
  const [pullChanges, setPullChanges] = useState(true);
  const [error, setError] = useState(null);

  const handleStartDeploy = async () => {
    setDeployLoading(true);
    setError(null);
    try {
      const { data } = await api.post(`/subsystems/${subSystem._id}/deploy`, { pullChanges });
      if (data.success) {
        setDeploy(data.data);
      } else {
        throw new Error(data.error || 'Falha ao iniciar deploy.');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message;
      if (errorMessage.includes("Local changes detected")) {
        setError(`Falha no 'git pull': Alterações locais foram detectadas no workspace. Por favor, acesse o servidor, navegue até ${subSystem.workspace_path}, e faça o 'commit' ou 'stash' das alterações. Ou, desmarque a opção "Atualizar com 'git pull'" para fazer o deploy com os arquivos existentes.`);
      } else {
        setError(errorMessage);
      }
    } finally {
      setDeployLoading(false);
    }
  };

  // Poll for status
  useEffect(() => {
    if (deploy && ['PENDING', 'CLONING', 'INSTALLING', 'BUILDING', 'STARTING'].includes(deploy.status)) {
      const intervalId = setInterval(async () => {
        try {
          const { data } = await api.get(`/deploys/${deploy._id}`);
          if (data.success) {
            setDeploy(data.data);
          }
        } catch (err) {
          console.error("Failed to poll deploy status", err);
        }
      }, 2500);
      return () => clearInterval(intervalId);
    }
  }, [deploy]);

  // Load last deploy on tab open
  useEffect(() => {
    if (tabValue === 1 && subSystem && subSystem.last_deploy && !deploy) {
      const fetchLastDeploy = async () => {
        setDeployLoading(true);
        try {
          const { data } = await api.get(`/deploys/${subSystem.last_deploy}`);
          if (data.success) {
            setDeploy(data.data);
          }
        } catch (err) {
          console.error("Failed to fetch last deploy", err);
          setError("Falha ao carregar último deploy.");
        } finally {
          setDeployLoading(false);
        }
      };
      fetchLastDeploy();
    }
  }, [tabValue, subSystem, deploy]);
  
  const isDeployRunning = deploy && ['PENDING', 'CLONING', 'INSTALLING', 'BUILDING', 'STARTING'].includes(deploy.status);

  return { deploy, deployLoading, pullChanges, setPullChanges, error, setError, handleStartDeploy, isDeployRunning };
};