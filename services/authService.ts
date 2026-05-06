import { fetchApi } from './api';

export const authService = {
  login: async (credentials: { username?: string; email?: string; password?: string }) => {
    return fetchApi('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  getProfile: async () => {
    return fetchApi('/api/auth/me');
  },
};
