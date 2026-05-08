import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, DeviceEventEmitter, Dimensions, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSocket } from '../../context/SocketContext';
import { fetchApi } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DriverDashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [showTripModal, setShowTripModal] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const token = await tokenStorage.getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await fetchApi('/api/driver/dashboard');
      setDashboardData(data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleTripAction = async (type: 'pickup' | 'drop') => {
    try {
      setShowTripModal(false);
      // Start a new trip
      const res = await fetchApi('/api/driver/trips', {
        method: 'POST',
        body: JSON.stringify({
          route_id: dashboardData?.route?.id,
          bus_id: dashboardData?.route?.bus_id,
          school_id: dashboardData?.driver?.school_id,
          trip_type: type,
          action: 'start'
        })
      });

      if (res.tripId) {
        await fetchDashboardData();
        router.push('/map');
      }
    } catch (error: any) {
      console.error('Failed to handle trip action:', error);
    }
  };

  const onTripButtonPress = () => {
    if (dashboardData?.activeTrip) {
      router.push('/map');
      return;
    }
    setShowTripModal(true);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Real-time updates listener
  const { socket } = useSocket();
  // Note: Individual listeners moved to GlobalSocketListener in _layout.tsx
  // which emits 'refresh-data' to trigger updates here.

  // Global refresh listener
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('refresh-data', () => {
      console.log('[Dashboard] Global refresh triggered');
      fetchDashboardData();
    });
    return () => sub.remove();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchDashboardData();
  }, []);


  if (loading && !dashboardData) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const stats = [
    { label: 'Total Students', value: dashboardData?.route?.totalStudents || '0', icon: 'account-group', color: 'bg-emerald-500' },
    { label: 'Total Stops', value: dashboardData?.route?.totalStops || '0', icon: 'map-marker-distance', color: 'bg-amber-500' },
  ];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      {/* Header Section */}
      <View
        className="bg-indigo-600 px-6 pb-12 rounded-b-[40px] shadow-xl shadow-indigo-200"
        style={{ paddingTop: insets.top + 20 }}
      >
        <View className="flex-row justify-between items-center mb-8">
          <TouchableOpacity
            onPress={() => router.push('/profile')}
            className="flex-1"
          >
            <Text className="text-indigo-100 text-sm font-bold uppercase tracking-wider">{getGreeting()}</Text>
            <Text className="text-white text-3xl font-black mt-1">{dashboardData?.driver?.full_name || 'John Driver'}</Text>
            <View className="flex-row items-center mt-2">
              {dashboardData?.route?.route_name && (
                <Text className="text-indigo-100 text-[10px] font-bold mr-2 uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-lg">
                  {dashboardData.route.route_name}
                </Text>
              )}
              <View className="bg-emerald-400 px-2 py-0.5 rounded-lg shadow-sm">
                <Text className="text-emerald-900 text-[10px] font-black uppercase tracking-tighter">
                  {dashboardData?.route?.route_code ? `Route #${dashboardData.route.route_code}` : 'No Route'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/notifications')}
            className="w-12 h-12 rounded-2xl bg-white/20 items-center justify-center backdrop-blur-md"
          >
            <Ionicons name="notifications-outline" size={24} color="#fff" />
            <View className="absolute top-3 right-3 w-3 h-3 bg-rose-500 rounded-full border-2 border-indigo-600" />
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View className="flex-row gap-3">
          {stats.map((stat, index) => (
            <View key={index} className="flex-1 bg-white/10 p-4 rounded-2xl backdrop-blur-sm flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-white/20 items-center justify-center mr-3">
                <MaterialCommunityIcons name={stat.icon as any} size={20} color="#fff" />
              </View>
              <View className="flex-1">
                <Text className="text-indigo-100 text-[8px] font-bold uppercase tracking-widest mb-0.5" numberOfLines={1}>{stat.label}</Text>
                <Text className="text-white text-lg font-black leading-tight">{stat.value}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        className="flex-1 -mt-6"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
        }
      >
        {/* Active Route Card */}
        <TouchableOpacity
          onPress={() => router.push('/route-details')}
          activeOpacity={0.9}
          className="bg-white dark:bg-slate-900 rounded-[32px] p-6 shadow-xl shadow-slate-200 dark:shadow-none border border-slate-50 dark:border-slate-800 mb-6"
        >
          <View className="flex-row justify-between items-center mb-6">
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 items-center justify-center mr-3">
                <FontAwesome5 name="route" size={18} color="#10b981" />
              </View>
              <View>
                <View className="flex-row items-center mb-0.5">
                  <View className="bg-indigo-600 px-3 py-1 rounded-xl mr-2 shadow-sm">
                    <Text className="text-white text-sm font-black uppercase tracking-wider">
                      {dashboardData?.route?.route_code ? `Route #${dashboardData.route.route_code}` : 'No Route'}
                    </Text>
                  </View>
                </View>
                <Text className="text-slate-400 text-xs font-medium">
                  {dashboardData?.route?.bus_label ? `Bus ${dashboardData.route.bus_label}` : 'No Bus Assigned'}
                  {dashboardData?.route?.totalStops ? ` • ${dashboardData.route.totalStops} Stops` : ''}
                  {dashboardData?.route?.stops?.[0]?.eta ? ` • ${dashboardData.route.stops[0].eta}` : ''}
                </Text>
              </View>
            </View>
            <View className={`px-3 py-1 rounded-full ${dashboardData?.activeTrip ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'}`}>
              <Text className={`text-[10px] font-black uppercase ${dashboardData?.activeTrip ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                {dashboardData?.activeTrip ? 'In Progress' : 'Ready'}
              </Text>
            </View>
          </View>

          <View className="space-y-1">
            {dashboardData?.route?.stops?.filter((_: any, index: number, arr: any[]) => index === 0 || index === arr.length - 1).map((stop: any, index: number, arr: any[]) => {
              const isFirst = index === 0;
              const isLast = index === (arr.length - 1);

              return (
                <View key={stop.id || index}>
                  <View className="flex-row items-center py-2">
                    <View className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center">
                      {isLast ? (
                        <Ionicons name="location" size={16} color="#6366f1" />
                      ) : isFirst ? (
                        <View className="w-2 h-2 rounded-full bg-indigo-500" />
                      ) : (
                        <Text className="text-[10px] font-bold text-indigo-600">{index + 1}</Text>
                      )}
                    </View>
                    <View className="ml-3 flex-1">
                      <Text
                        className={`text-sm ${isLast ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-600 dark:text-slate-300 font-medium'}`}
                        numberOfLines={1}
                      >
                        {stop.stopName}
                      </Text>
                    </View>
                  </View>

                  {!isLast && (
                    <View className="w-[2px] bg-slate-100 dark:bg-slate-800 ml-[15px] my-0.5 h-6" />
                  )}
                </View>
              );
            })}
            {(!dashboardData?.route?.stops || dashboardData?.route?.stops?.length === 0) && (
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center">
                  <View className="w-2 h-2 rounded-full bg-slate-300" />
                </View>
                <Text className="ml-3 text-slate-400 text-sm italic">No route stops assigned</Text>
              </View>
            )}
          </View>

          {/* Divider & View Stops Option */}
          <View className="h-[1px] bg-slate-100 dark:bg-slate-800/80 my-4" />
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Ionicons name="eye-outline" size={18} color="#6366f1" />
              <Text className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">View Stops</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6366f1" />
          </View>

        </TouchableOpacity>

        {/* Quick Actions */}
        <Text className="text-slate-900 dark:text-white font-black text-xl mb-4 ml-1">Quick Actions</Text>
        <View className="flex-row flex-wrap gap-4">
          <TouchableOpacity
            className="w-[47%] bg-white dark:bg-slate-900 p-5 rounded-[28px] shadow-md shadow-slate-100 dark:shadow-none items-center border border-slate-50 dark:border-slate-800"
            onPress={() => router.push('/maintenance')}
          >
            <View className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-900/30 items-center justify-center mb-3">
              <MaterialCommunityIcons name="tools" size={24} color="#f59e0b" />
            </View>
            <Text className="text-slate-800 dark:text-slate-200 font-bold text-sm">Maintenance</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-[47%] bg-white dark:bg-slate-900 p-5 rounded-[28px] shadow-md shadow-slate-100 dark:shadow-none items-center border border-slate-50 dark:border-slate-800"
            onPress={() => router.push('/students')}
          >
            <View className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-900/30 items-center justify-center mb-3">
              <Ionicons name="people" size={24} color="#f43f5e" />
            </View>
            <Text className="text-slate-800 dark:text-slate-200 font-bold text-sm">Students</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Trip Type Selection Modal */}
      {showTripModal && (
        <View className="absolute inset-0 bg-black/60 items-center justify-end">
          <TouchableOpacity
            className="absolute inset-0"
            onPress={() => setShowTripModal(false)}
          />
          <View className="bg-white dark:bg-slate-900 w-full rounded-t-[40px] p-8 pb-12">
            <View className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full self-center mb-8" />
            <Text className="text-slate-900 dark:text-white text-2xl font-black mb-2">Select Trip Type</Text>
            <Text className="text-slate-500 dark:text-slate-400 font-medium mb-8">Which route are you starting now?</Text>

            <View className="flex-row gap-4">
              <TouchableOpacity
                onPress={() => handleTripAction('pickup')}
                className="flex-1 bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-[32px] items-center border border-indigo-100 dark:border-indigo-900/50"
              >
                <View className="w-14 h-14 bg-indigo-600 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-indigo-200 dark:shadow-none">
                  <MaterialCommunityIcons name="bus-side" size={32} color="#fff" />
                </View>
                <Text className="text-indigo-900 dark:text-indigo-100 font-black text-lg">Pick Up</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleTripAction('drop')}
                className="flex-1 bg-amber-50 dark:bg-amber-900/20 p-6 rounded-[32px] items-center border border-amber-100 dark:border-amber-900/50"
              >
                <View className="w-14 h-14 bg-amber-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-amber-100 dark:shadow-none">
                  <MaterialCommunityIcons name="bus-school" size={32} color="#fff" />
                </View>
                <Text className="text-amber-900 dark:text-amber-100 font-black text-lg">Drop</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setShowTripModal(false)}
              className="mt-8 py-4 items-center"
            >
              <Text className="text-slate-400 font-bold uppercase tracking-widest text-xs">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
