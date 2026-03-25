import { useState, useCallback } from 'react';
import { callEdgeFunction } from '../lib/supabaseEdge';

const TOKEN_KEY = 'cs_admin_token';

export function useAdminAuth() {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await callEdgeFunction<{ token: string }>('admin-login', { email, password });
      sessionStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciais inválidas');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);

  const isAuthenticated = Boolean(token);

  return { token, isAuthenticated, login, logout, loading, error };
}
