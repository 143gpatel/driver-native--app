import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useNotifications } from '@/hooks/useNotifications';
import { driverService } from '../services/driverService';

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { status, requestPermissions } = useNotifications();
  const [notifications, setNotifications] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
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
    <View className="flex-1 bg-slate-50">
      {/* Header */}
      <View 
        className="bg-white px-6 pb-6 pt-2 rounded-b-[40px] shadow-sm border-b border-slate-100"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className="w-10 h-10 rounded-full bg-slate-100 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text className="text-slate-900 text-xl font-black">Notifications</Text>
          <TouchableOpacity className="w-10 h-10 items-center justify-center">
            <Text className="text-indigo-600 font-bold text-xs uppercase">Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4f46e5']} />
        }
      >
        {/* Permission Request Banner */}
        {status !== 'granted' && (
          <TouchableOpacity 
            onPress={requestPermissions}
            className="bg-indigo-600 p-5 rounded-[32px] mb-8 flex-row items-center shadow-lg shadow-indigo-200"
          >
            <View className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center mr-4">
              <Ionicons name="notifications" size={24} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-black text-base">Enable Notifications</Text>
              <Text className="text-white/80 text-xs font-medium">Don't miss important route updates.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        <View className="flex-row items-center justify-between mb-6 px-2">
          <Text className="text-slate-400 text-xs font-bold uppercase tracking-widest">Recent Updates</Text>
          {notifications.length > 0 && (
            <View className="bg-rose-500 px-2 py-0.5 rounded-full">
              <Text className="text-white text-[10px] font-bold">{notifications.length} New</Text>
            </View>
          )}
        </View>

        {loading && notifications.length === 0 ? (
          <View className="py-20 items-center">
            <ActivityIndicator size="large" color="#4f46e5" />
            <Text className="text-slate-400 mt-4 font-medium">Fetching notifications...</Text>
          </View>
        ) : notifications.length === 0 ? (
          <View className="py-20 items-center">
            <View className="w-20 h-20 bg-slate-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="notifications-off-outline" size={40} color="#94a3b8" />
            </View>
            <Text className="text-slate-500 font-bold">No notifications yet</Text>
            <Text className="text-slate-400 text-xs mt-1">We'll notify you when something comes up</Text>
          </View>
        ) : (
          notifications.map((notif, index) => (
            <TouchableOpacity 
              key={notif.id || index}
              className="bg-white p-5 rounded-[28px] mb-4 shadow-sm border border-slate-100 flex-row"
            >
              <View className={`w-12 h-12 rounded-2xl ${notif.bg || 'bg-indigo-50'} items-center justify-center mr-4`}>
                <Ionicons 
                  name={(notif.icon || 'notifications') as any} 
                  size={24} 
                  color={(notif.color || 'text-indigo-600').replace('text-', '#').replace('600', '500')} 
                />
              </View>
              <View className="flex-1">
                <View className="flex-row justify-between items-start mb-1">
                  <Text className="text-slate-900 font-black text-base">{notif.title}</Text>
                  <Text className="text-slate-400 text-[10px] font-medium">{notif.time || 'Just now'}</Text>
                </View>
                <Text className="text-slate-500 text-xs leading-5 font-medium">{notif.message || notif.content}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        <View className="items-center py-10">
          <View className="h-[1px] w-full bg-slate-200 mb-6" />
          <Text className="text-slate-400 text-xs font-bold uppercase tracking-widest">No more notifications</Text>
        </View>
      </ScrollView>
    </View>
  );
}
