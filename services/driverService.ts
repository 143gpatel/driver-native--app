import { fetchApi } from './api';

export const driverService = {
  getDashboard: async () => {
    return fetchApi('/api/driver/dashboard');
  },

  getTrips: async (routeId?: string) => {
    const endpoint = routeId ? `/api/driver/trips?routeId=${routeId}` : '/api/driver/trips';
    return fetchApi(endpoint);
  },

  getTripDetails: async (tripId: string) => {
    return fetchApi(`/api/driver/trips/${tripId}`);
  },

  updateTripStatus: async (tripId: string, status: string) => {
    return fetchApi(`/api/driver/trips/${tripId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  getAttendance: async (tripId: string) => {
    return fetchApi(`/api/driver/attendance?tripId=${tripId}`);
  },

  markAttendance: async (data: { 
    trip_id: string; 
    student_id: string; 
    stop_id: string; 
    type: 'pickup' | 'drop'; 
    status: number 
  }) => {
    return fetchApi('/api/driver/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getNotifications: async () => {
    return fetchApi('/api/driver/notifications');
  },

  sendAlert: async (data: { tripId: string; type: string; message: string; location?: any }) => {
    return fetchApi('/api/driver/alerts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
