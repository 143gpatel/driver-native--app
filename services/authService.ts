import { fetchApi } from './api';

export const authService = {
  login: async (credentials: { username?: string; email?: string; password?: string }) => {
    return fetchApi('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  getProfile: async () => {
    return fetchApi('/api/driver/profile');
  },

  updateProfile: async (data: any) => {
    const isFormData = data instanceof FormData;
    return fetchApi('/api/driver/profile', {
      method: 'PUT',
      body: isFormData ? data : JSON.stringify(data),
    });
  },
};
