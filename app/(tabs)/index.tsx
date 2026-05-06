import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchApi } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DriverDashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);

  const fetchDashboardData = async () => {
    try {
      const data = await fetchApi('/api/driver/dashboard');
      setDashboardData(data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchDashboardData();
  }, []);

  if (loading && !dashboardData) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const stats = [
    { label: 'Total Trips', value: dashboardData?.summary?.totalTrips || '0', icon: 'bus', color: 'bg-blue-500' },
    { label: 'Students', value: dashboardData?.route?.totalStudents || '0', icon: 'account-group', color: 'bg-emerald-500' },
    { label: 'Fuel Avg', value: '8.2', icon: 'gas-station', color: 'bg-amber-500' },
  ];

  return (
    <View className="flex-1 bg-slate-50">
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
            <Text className="text-indigo-100 text-sm font-bold uppercase tracking-wider">Good Morning</Text>
            <Text className="text-white text-3xl font-black mt-1">{dashboardData?.driver?.full_name || 'John Driver'}</Text>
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
        <View className="flex-row gap-4">
          {stats.map((stat, index) => (
            <View key={index} className="flex-1 bg-white/10 p-4 rounded-3xl backdrop-blur-sm">
              <MaterialCommunityIcons name={stat.icon as any} size={24} color="#fff" />
              <Text className="text-white text-lg font-bold mt-2">{stat.value}</Text>
              <Text className="text-indigo-100 text-[10px] font-medium uppercase tracking-tighter">{stat.label}</Text>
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
        <View className="bg-white rounded-[32px] p-6 shadow-xl shadow-slate-200 border border-slate-50 mb-6">
          <View className="flex-row justify-between items-center mb-6">
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-emerald-50 items-center justify-center mr-3">
                <FontAwesome5 name="route" size={18} color="#10b981" />
              </View>
              <View>
                <Text className="text-slate-900 font-bold text-lg">{dashboardData?.route?.label || 'No Active Route'}</Text>
                <Text className="text-slate-400 text-xs font-medium">
                  {dashboardData?.route?.bus_label ? `Bus ${dashboardData.route.bus_label}` : 'No Bus Assigned'}
                  {dashboardData?.route?.stops?.[0]?.eta ? ` • ${dashboardData.route.stops[0].eta}` : ''}
                </Text>
              </View>
            </View>
            <View className={`px-3 py-1 rounded-full ${dashboardData?.activeTrip ? 'bg-amber-100' : 'bg-emerald-100'}`}>
              <Text className={`text-[10px] font-black uppercase ${dashboardData?.activeTrip ? 'text-amber-700' : 'text-emerald-700'}`}>
                {dashboardData?.activeTrip ? 'In Progress' : 'Ready'}
              </Text>
            </View>
          </View>

          <View className="space-y-4">
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center">
                <View className="w-2 h-2 rounded-full bg-indigo-500" />
              </View>
              <Text className="ml-3 text-slate-600 font-medium text-sm flex-1">
                {dashboardData?.route?.stops?.[0]?.stopName || '---'}
              </Text>
              <Text className="text-slate-400 text-xs">Start</Text>
            </View>
            <View className="w-[2px] h-6 bg-slate-100 ml-4 my-1" />
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center">
                <Ionicons name="location" size={16} color="#6366f1" />
              </View>
              <Text className="ml-3 text-slate-900 font-bold text-sm flex-1">
                {dashboardData?.route?.stops?.[dashboardData.route.stops.length - 1]?.stopName || '---'}
              </Text>
              <Text className="text-slate-400 text-xs">End</Text>
            </View>
          </View>

          <View className="flex-row gap-3 mt-8">
            <TouchableOpacity
              className={`flex-1 py-4 rounded-2xl items-center shadow-lg ${dashboardData?.activeTrip ? 'bg-rose-500 shadow-rose-100' : 'bg-indigo-600 shadow-indigo-100'}`}
              activeOpacity={0.8}
            >
              <Text className="text-white font-black text-base uppercase tracking-widest">
                {dashboardData?.activeTrip ? 'View Trip' : 'Start Trip'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-16 bg-slate-100 py-4 rounded-2xl items-center justify-center border border-slate-200"
              onPress={() => router.push('/map')}
              activeOpacity={0.7}
            >
              <Ionicons name="map-outline" size={24} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <Text className="text-slate-900 font-black text-xl mb-4 ml-1">Quick Actions</Text>
        <View className="flex-row flex-wrap gap-4">
          <TouchableOpacity className="w-[47%] bg-white p-5 rounded-[28px] shadow-md shadow-slate-100 items-center border border-slate-50">
            <View className="w-12 h-12 rounded-2xl bg-amber-50 items-center justify-center mb-3">
              <Ionicons name="warning" size={24} color="#f59e0b" />
            </View>
            <Text className="text-slate-800 font-bold text-sm">Issue Report</Text>
          </TouchableOpacity>

          <TouchableOpacity className="w-[47%] bg-white p-5 rounded-[28px] shadow-md shadow-slate-100 items-center border border-slate-50">
            <View className="w-12 h-12 rounded-2xl bg-indigo-50 items-center justify-center mb-3">
              <Ionicons name="calendar" size={24} color="#6366f1" />
            </View>
            <Text className="text-slate-800 font-bold text-sm">Schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-[47%] bg-white p-5 rounded-[28px] shadow-md shadow-slate-100 items-center border border-slate-50"
            onPress={() => router.push('/students')}
          >
            <View className="w-12 h-12 rounded-2xl bg-rose-50 items-center justify-center mb-3">
              <Ionicons name="people" size={24} color="#f43f5e" />
            </View>
            <Text className="text-slate-800 font-bold text-sm">Students</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-[47%] bg-white p-5 rounded-[28px] shadow-md shadow-slate-100 items-center border border-slate-50"
            onPress={async () => {
              await tokenStorage.removeToken();
              router.replace('/login');
            }}
          >
            <View className="w-12 h-12 rounded-2xl bg-slate-50 items-center justify-center mb-3">
              <Ionicons name="log-out" size={24} color="#64748b" />
            </View>
            <Text className="text-slate-800 font-bold text-sm">Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
