import { useCallback, useEffect, useState } from 'react';
import { fetchApiHealth } from '../services/healthService.js';

export function useHealthCheck() {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'success' | 'error'
    data: null,
    error: null,
  });

  const checkHealth = useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    try {
      const data = await fetchApiHealth();
      setState({ status: 'success', data, error: null });
    } catch (err) {
      setState({
        status: 'error',
        data: null,
        error: err.message || 'Health check failed.',
      });
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    ...state,
    refresh: checkHealth,
  };
}
