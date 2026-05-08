import Constants from 'expo-constants';
import { tokenStorage } from './tokenStorage';

const getApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  const debuggerHost = Constants.expoConfig?.hostUri;
  const localhost = debuggerHost?.split(':')[0];

  return localhost ? `http://${localhost}:5000` : 'http://localhost:5000';
};

const API_URL = getApiUrl();

export const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
  const token = await tokenStorage.getToken();
  const isPublicEndpoint = endpoint === '/api/auth/login';

  if (!token && !isPublicEndpoint) {
    throw new Error('Not authorized, no token');
  }

  const isFormData = options.body instanceof FormData;

  const headers: any = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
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
      if (response.status === 401 && !isPublicEndpoint) {
        await tokenStorage.removeToken();
        // You might want to trigger a redirect to login here
      }
      throw new Error(data.message || data.error || 'Something went wrong');
    }

    return data;
  } catch (error: any) {
    if (error.message !== 'Not authorized, no token') {
      console.error(`API Error (${endpoint}):`, error);
    }
    throw error;
  }
};

export const getFullImageUrl = (path: string | null | undefined) => {
  if (!path) return 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=400&h=400&fit=crop';
  if (path.startsWith('http')) return path;
  
  // Try to use EXPO_PUBLIC_UPLOAD_SERVER_URL if configured, otherwise fallback to API_URL or production server
  const uploadServer = process.env.EXPO_PUBLIC_UPLOAD_SERVER_URL;
  const BASE_URL = uploadServer 
    ? uploadServer.replace(/"/g, '') 
    : (API_URL.includes('conceptgroup.org.in') ? 'https://cc.conceptgroup.org.in' : API_URL);
  
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
};


