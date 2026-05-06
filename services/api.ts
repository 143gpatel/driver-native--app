import { tokenStorage } from './tokenStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

export const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
  const token = await tokenStorage.getToken();

  const headers: any = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      // If token is invalid or expired
      if (response.status === 401 && endpoint !== '/api/auth/login') {
        await tokenStorage.removeToken();
        // You might want to trigger a redirect to login here
      }
      throw new Error(data.message || data.error || 'Something went wrong');
    }

    return data;
  } catch (error: any) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};
