import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  DeviceEventEmitter,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { fetchApi, getFullImageUrl } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';

export default function RouteDetails() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colorScheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);

  const fetchRouteDetails = async () => {
    try {
      const token = await tokenStorage.getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await fetchApi('/api/driver/dashboard');
      setDashboardData(data);
    } catch (error) {
      console.error('Failed to fetch route details in route-details screen:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRouteDetails();
  }, []);

  // Sync data with real-time updates
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('refresh-data', () => {
      fetchRouteDetails();
    });
    return () => sub.remove();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchRouteDetails();
  }, []);

  const getInitials = (name: string) => {
    return name ? name.charAt(0).toUpperCase() : '?';
  };

  if (loading && !dashboardData) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const route = dashboardData?.route;
  const stops = route?.stops || [];
  const activeTrip = dashboardData?.activeTrip;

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
          <Text className="text-slate-900 dark:text-white text-xl font-black">Route Timeline</Text>
          <View className="w-10 h-10" />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4f46e5']}
            tintColor={colorScheme === 'dark' ? '#818cf8' : '#4f46e5'}
          />
        }
      >
        {/* Route Card Summary */}
        <View className="bg-indigo-600 p-6 rounded-[32px] mb-8 shadow-lg shadow-indigo-100 dark:shadow-none">
          <View className="flex-row justify-between items-start mb-4">
            <View className="flex-row items-center">
              <View className="w-12 h-12 rounded-2xl bg-white/20 items-center justify-center mr-4">
                <FontAwesome5 name="route" size={22} color="#fff" />
              </View>
              <View>
                <Text className="text-white text-2xl font-black">
                  {route?.route_code ? `Route #${route.route_code}` : 'No Route'}
                </Text>
                <Text className="text-indigo-100 text-xs font-semibold uppercase tracking-wider mt-0.5">
                  {route?.route_name || 'Assigned Route'}
                </Text>
              </View>
            </View>
            <View className={`px-3 py-1 rounded-full ${activeTrip ? 'bg-amber-400' : 'bg-emerald-400'}`}>
              <Text className="text-[10px] font-black uppercase text-indigo-950">
                {activeTrip ? 'In Progress' : 'Ready'}
              </Text>
            </View>
          </View>

          <View className="h-[1px] bg-white/10 my-4" />

          {/* Stats details */}
          <View className="flex-row justify-between">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="bus-clock" size={20} color="#e0e7ff" className="mr-2" />
              <Text className="text-indigo-100 text-sm font-semibold">
                {route?.bus_label ? `Bus ${route.bus_label}` : 'No Bus'}
              </Text>
            </View>
            <View className="flex-row items-center gap-5">
              <View className="flex-row items-center">
                <Ionicons name="location" size={16} color="#e0e7ff" className="mr-1" />
                <Text className="text-indigo-100 text-sm font-black">{route?.totalStops || stops.length} Stops</Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons name="people" size={16} color="#e0e7ff" className="mr-1" />
                <Text className="text-indigo-100 text-sm font-black">
                  {route?.totalStudents || 0} Students
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Timeline Header */}
        <View className="mb-6 px-2">
          <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest">
            Sequence of Stops &amp; Students
          </Text>
        </View>

        {/* Stops Timeline */}
        {stops.length === 0 ? (
          <View className="py-20 items-center">
            <View className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full items-center justify-center mb-4">
              <Ionicons name="map-outline" size={40} color={colorScheme === 'dark' ? '#64748b' : '#94a3b8'} />
            </View>
            <Text className="text-slate-500 dark:text-slate-400 font-bold">No stops assigned</Text>
            <Text className="text-slate-400 dark:text-slate-500 text-xs mt-1">This route currently has no registered stops.</Text>
          </View>
        ) : (
          <View className="relative">
            {/* Timeline Vertical Line */}
            <View className="absolute left-[19px] top-[15px] bottom-[15px] w-[2px] bg-indigo-100 dark:bg-slate-800" />

            {stops.map((stop: any, index: number) => {
              const isFirst = index === 0;
              const isLast = index === stops.length - 1;
              const stopStudents = stop.students || [];

              return (
                <View key={stop.id || index} className="mb-8 flex-row items-start relative">
                  {/* Timeline Node Badge */}
                  <View
                    className={`w-10 h-10 rounded-full items-center justify-center border-4 shadow-sm z-10 ${
                      isFirst
                        ? 'bg-indigo-600 border-indigo-100 dark:border-indigo-950/50'
                        : isLast
                        ? 'bg-rose-500 border-rose-100 dark:border-rose-950/50'
                        : 'bg-white dark:bg-slate-800 border-indigo-50 dark:border-slate-900'
                    }`}
                  >
                    {isLast ? (
                      <Ionicons name="flag" size={14} color="#fff" />
                    ) : isFirst ? (
                      <Ionicons name="home" size={14} color="#fff" />
                    ) : (
                      <Text className={`text-xs font-black ${colorScheme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}`}>
                        {index + 1}
                      </Text>
                    )}
                  </View>

                  {/* Stop Information & Students */}
                  <View className="flex-1 ml-5">
                    {/* Stop Header */}
                    <View className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm mb-3">
                      <View className="flex-row justify-between items-center">
                        <View className="flex-1 pr-2">
                          <Text className="text-slate-950 dark:text-white font-black text-base" numberOfLines={1}>
                            {stop.stopName}
                          </Text>
                          {stop.eta && (
                            <Text className="text-indigo-600 dark:text-indigo-400 text-xs font-bold mt-0.5">
                              ETA: {stop.eta}
                            </Text>
                          )}
                        </View>
                        <View className="bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                          <Text className="text-slate-500 dark:text-slate-400 text-xs font-bold">
                            {stopStudents.length} {stopStudents.length === 1 ? 'Student' : 'Students'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Stop's Students List */}
                    {stopStudents.length > 0 && (
                      <View className="pl-1">
                        {stopStudents.length > 3 ? (
                          <ScrollView
                            nestedScrollEnabled={true}
                            style={{ maxHeight: 260 }}
                            showsVerticalScrollIndicator={true}
                            contentContainerStyle={{ paddingRight: 4, paddingBottom: 4 }}
                          >
                            <View className="space-y-3">
                              {stopStudents.map((student: any) => {
                                const studentAttendance = activeTrip
                                  ? student.attendance || 'pending'
                                  : null;

                                return (
                                  <View
                                    key={student.id}
                                    className="bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-50 dark:border-slate-800/40 shadow-sm flex-row justify-between items-center mb-3 mr-1"
                                  >
                                    <View className="flex-row items-center flex-1 pr-3">
                                      {/* Student Photo/Initial */}
                                      <View className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center overflow-hidden mr-3">
                                        {student.photo_url ? (
                                          <Image
                                            source={{ uri: getFullImageUrl(student.photo_url) }}
                                            className="w-full h-full"
                                          />
                                        ) : (
                                          <Text className="font-bold text-slate-600 dark:text-slate-400 text-sm">
                                            {getInitials(student.name)}
                                          </Text>
                                        )}
                                      </View>

                                      {/* Student Name and Parent contact details */}
                                      <View className="flex-1">
                                        <Text className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-0.5" numberOfLines={1}>
                                          {student.name}
                                        </Text>
                                        <Text className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase leading-none">
                                          {student.parent_name || 'PARENT'} • {student.parent_phone_no || student.phone_no || 'No Contact'}
                                        </Text>
                                      </View>
                                    </View>

                                    {/* Attendance Status Badge / Phone call actions */}
                                    <View className="flex-row items-center gap-2">
                                      {(student.parent_phone_no || student.phone_no) && (
                                        <TouchableOpacity
                                          onPress={() =>
                                            Linking.openURL(`tel:${student.parent_phone_no || student.phone_no}`)
                                          }
                                          className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 items-center justify-center"
                                        >
                                          <Ionicons name="call" size={12} color="#2563eb" />
                                        </TouchableOpacity>
                                      )}

                                      {activeTrip && studentAttendance === 'present' && (
                                        <View className="bg-emerald-100 dark:bg-emerald-950/40 px-2 py-1 rounded-lg">
                                          <Text className="text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase">
                                            Boarded
                                          </Text>
                                        </View>
                                      )}
                                      {activeTrip && studentAttendance === 'absent' && (
                                        <View className="bg-rose-100 dark:bg-rose-950/40 px-2 py-1 rounded-lg">
                                          <Text className="text-rose-700 dark:text-rose-400 text-[10px] font-black uppercase">
                                            Absent
                                          </Text>
                                        </View>
                                      )}
                                    </View>
                                  </View>
                                );
                              })}
                            </View>
                          </ScrollView>
                        ) : (
                          <View className="space-y-3">
                            {stopStudents.map((student: any) => {
                              const studentAttendance = activeTrip
                                ? student.attendance || 'pending'
                                : null;

                              return (
                                <View
                                  key={student.id}
                                  className="bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-50 dark:border-slate-800/40 shadow-sm flex-row justify-between items-center"
                                >
                                  <View className="flex-row items-center flex-1 pr-3">
                                    {/* Student Photo/Initial */}
                                    <View className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center overflow-hidden mr-3">
                                      {student.photo_url ? (
                                        <Image
                                          source={{ uri: getFullImageUrl(student.photo_url) }}
                                          className="w-full h-full"
                                        />
                                      ) : (
                                        <Text className="font-bold text-slate-600 dark:text-slate-400 text-sm">
                                          {getInitials(student.name)}
                                        </Text>
                                      )}
                                    </View>

                                    {/* Student Name and Parent contact details */}
                                    <View className="flex-1">
                                      <Text className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-0.5" numberOfLines={1}>
                                        {student.name}
                                      </Text>
                                      <Text className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase leading-none">
                                        {student.parent_name || 'PARENT'} • {student.parent_phone_no || student.phone_no || 'No Contact'}
                                      </Text>
                                    </View>
                                  </View>

                                  {/* Attendance Status Badge / Phone call actions */}
                                  <View className="flex-row items-center gap-2">
                                    {(student.parent_phone_no || student.phone_no) && (
                                      <TouchableOpacity
                                        onPress={() =>
                                          Linking.openURL(`tel:${student.parent_phone_no || student.phone_no}`)
                                        }
                                        className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 items-center justify-center"
                                      >
                                        <Ionicons name="call" size={12} color="#2563eb" />
                                      </TouchableOpacity>
                                    )}

                                    {activeTrip && studentAttendance === 'present' && (
                                      <View className="bg-emerald-100 dark:bg-emerald-950/40 px-2 py-1 rounded-lg">
                                        <Text className="text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase">
                                          Boarded
                                        </Text>
                                      </View>
                                    )}
                                    {activeTrip && studentAttendance === 'absent' && (
                                      <View className="bg-rose-100 dark:bg-rose-950/40 px-2 py-1 rounded-lg">
                                        <Text className="text-rose-700 dark:text-rose-400 text-[10px] font-black uppercase">
                                          Absent
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
