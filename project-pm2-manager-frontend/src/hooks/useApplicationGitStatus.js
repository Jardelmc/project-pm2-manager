import { useState, useCallback, useEffect } from 'react';
import api from '../utils/api';

export const useApplicationGitStatus = (applicationId) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async () => {
    if (!applicationId) {
      setLoading(false);
      return;
    }
    
    // Don't set loading to true on polls, only on initial
    // setLoading(true); 
    
    try {
      const { data } = await api.get(`/git/${applicationId}/status`);
      if (data.success) {
        setStatus(data.data);
      
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      // If the app is not a git repo, the backend will throw an error.
      // We catch this and set isRepo: false.
      if (err.response?.data?.error.includes('not a Git repository') || err.message.includes('not a Git repository')) {
        setStatus({ isRepo: false });
      } else {
       
          setError(err.response?.data?.error || err.message);
         setStatus(null);
      }
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  // Polling
  useEffect(() => {
    if (applicationId) {
      setLoading(true); // Set loading true for the *first* fetch
      fetchStatus(); // Initial fetch
      const intervalId = setInterval(fetchStatus, 15000); // Poll every 15s
      return () => clearInterval(intervalId);
    } else {
      setLoading(false);
      setStatus(null);
    }
  }, [fetchStatus, applicationId]);

  const handlePull = async () => {
    if (!applicationId) {
      throw new Error('Application ID is required to pull changes.');
    }
    return api.post(`/git/${applicationId}/pull`);
  };

  const handleStash = async () => {
    if (!applicationId) {
      throw new Error('Application ID is required to stash changes.');
    }
    return api.post(`/git/${applicationId}/stash`);
  };

  return { status, loading, error, setError, fetchStatus, handlePull, handleStash };
};