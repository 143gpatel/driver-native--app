import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, DeviceEventEmitter } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { driverService } from '@/services/driverService';
import { tokenStorage } from '@/services/tokenStorage';
import { useTheme } from '../../context/ThemeContext';
import { formatDate } from '../../utils/date';

// Format timestamp into relative, user-friendly text
const formatTime = (createdAtString?: string) => {
  if (!createdAtString) return 'Just now';
  try {
    const date = new Date(createdAtString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return formatDate(createdAtString);
  } catch (error) {
    return 'Just now';
  }
};

// Retrieve notification icon, background style, and color based on notification type and theme
const getNotificationIconDetails = (type: string, colorScheme: 'light' | 'dark') => {
  const isDark = colorScheme === 'dark';
  switch (type) {
    case 'success':
      return {
        icon: 'checkmark-circle' as const,
        bgClass: 'bg-emerald-50 dark:bg-emerald-950/30',
        iconColor: isDark ? '#34d399' : '#10b981',
      };
    case 'warning':
      return {
        icon: 'warning' as const,
        bgClass: 'bg-amber-50 dark:bg-amber-950/30',
        iconColor: isDark ? '#fbbf24' : '#f59e0b',
      };
    case 'error':
      return {
        icon: 'alert-circle' as const,
        bgClass: 'bg-rose-50 dark:bg-rose-950/30',
        iconColor: isDark ? '#f87171' : '#f43f5e',
      };
    case 'route_update':
      return {
        icon: 'bus' as const,
        bgClass: 'bg-blue-50 dark:bg-blue-950/30',
        iconColor: isDark ? '#60a5fa' : '#3b82f6',
      };
    case 'info':
    default:
      return {
        icon: 'notifications' as const,
        bgClass: 'bg-indigo-50 dark:bg-indigo-950/30',
        iconColor: isDark ? '#818cf8' : '#6366f1',
      };
  }
};

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colorScheme } = useTheme();
  const [notifications, setNotifications] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => {
    fetchNotifications();
  }, []);

  React.useEffect(() => {
    const sub = DeviceEventEmitter.addListener('refresh-data', () => {
      console.log('[Notifications] Global refresh triggered');
      fetchNotifications();
    });
    return () => sub.remove();
  }, []);

  const fetchNotifications = async () => {
    try {
      const token = await tokenStorage.getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      if (!refreshing) setLoading(true);
      const data = await driverService.getNotifications();
      setNotifications(data.notifications || data || []);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchNotifications();
  }, []);

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <View 
        className="bg-white dark:bg-slate-900 px-6 pb-6 pt-2 rounded-b-[40px] shadow-sm border-b border-slate-100 dark:border-slate-800"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color={colorScheme === 'dark' ? '#f8fafc' : '#1e293b'} />
          </TouchableOpacity>
          <Text className="text-slate-900 dark:text-white text-xl font-black">Notifications</Text>
          <TouchableOpacity className="w-10 h-10 items-center justify-center">
            <Text className="text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase">Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={['#4f46e5']} 
            tintColor={colorScheme === 'dark' ? '#818cf8' : '#4f46e5'}
          />
        }
      >


        <View className="flex-row items-center justify-between mb-6 px-2">
          <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest">Recent Updates</Text>
          {notifications.length > 0 && (
            <View className="bg-rose-500 px-2 py-0.5 rounded-full">
              <Text className="text-white text-[10px] font-bold">{notifications.length} New</Text>
            </View>
          )}
        </View>

        {loading && notifications.length === 0 ? (
          <View className="py-20 items-center">
            <ActivityIndicator size="large" color="#4f46e5" />
            <Text className="text-slate-400 dark:text-slate-500 mt-4 font-medium">Fetching notifications...</Text>
          </View>
        ) : notifications.length === 0 ? (
          <View className="py-20 items-center">
            <View className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full items-center justify-center mb-4">
              <Ionicons name="notifications-off-outline" size={40} color={colorScheme === 'dark' ? '#64748b' : '#94a3b8'} />
            </View>
            <Text className="text-slate-500 dark:text-slate-400 font-bold">No notifications yet</Text>
            <Text className="text-slate-400 dark:text-slate-500 text-xs mt-1">We'll notify you when something comes up</Text>
          </View>
        ) : (
          notifications.map((notif, index) => {
            const iconDetails = getNotificationIconDetails(notif.type, colorScheme);
            return (
              <TouchableOpacity 
                key={notif.id || index}
                className="bg-white dark:bg-slate-900 p-5 rounded-[28px] mb-4 shadow-sm border border-slate-100 dark:border-slate-800 flex-row"
              >
                <View className={`w-12 h-12 rounded-2xl ${iconDetails.bgClass} items-center justify-center mr-4`}>
                  <Ionicons 
                    name={iconDetails.icon} 
                    size={24} 
                    color={iconDetails.iconColor} 
                  />
                </View>
                <View className="flex-1">
                  <View className="flex-row justify-between items-start mb-1">
                    <Text className="text-slate-900 dark:text-white font-black text-base">{notif.title}</Text>
                    <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-medium">{formatTime(notif.created_at)}</Text>
                  </View>
                  <Text className="text-slate-500 dark:text-slate-400 text-xs leading-5 font-medium">{notif.message || notif.content}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <View className="items-center py-10">
          <View className="h-[1px] w-full bg-slate-200 dark:bg-slate-800 mb-6" />
          <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest">No more notifications</Text>
        </View>
      </ScrollView>
    </View>
  );
}
