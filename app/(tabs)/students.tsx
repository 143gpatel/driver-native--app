import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { 
  ActivityIndicator, 
  Image, 
  Linking, 
  RefreshControl, 
  ScrollView, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  View, 
  DeviceEventEmitter, 
  Alert 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchApi, getFullImageUrl } from '../../services/api';

export default function StudentList() {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [routeData, setRouteData] = useState<any>(null);
  const [activeTrip, setActiveTrip] = useState<any>(null);

  const fetchStudentsData = async () => {
    try {
      const data = await fetchApi('/api/driver/dashboard');
      if (data.route && data.route.stops) {
        const allStudents: any[] = [];
        data.route.stops.forEach((stop: any) => {
          if (stop.students) {
            stop.students.forEach((student: any) => {
              allStudents.push({
                ...student,
                stopName: stop.stopName,
                stop_id: stop.id
              });
            });
          }
        });
        setStudents(allStudents);
        setRouteData(data.route);
        setActiveTrip(data.activeTrip);
      }
    } catch (error) {
      console.error('Failed to fetch students data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStudentsData();
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('refresh-data', () => {
      fetchStudentsData();
    });
    return () => sub.remove();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchStudentsData();
  }, []);

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const markAttendance = async (studentId: number, status: 'present' | 'absent') => {
    if (!activeTrip?.id) {
      Alert.alert('No Active Trip', 'Please start a trip first.');
      return;
    }

    try {
      const student = students.find(s => s.id === studentId);
      await fetchApi('/api/driver/attendance', {
        method: 'POST',
        body: JSON.stringify({
          trip_id: activeTrip.id,
          student_id: studentId,
          stop_id: student.stop_id,
          type: activeTrip.trip_type || 'pickup',
          status: status === 'present' ? 1 : 0
        })
      });

      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, attendance: status } : s));
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to mark attendance');
    }
  };

  const handleBulkAttendance = async (action: 'load_all' | 'clear_all') => {
    if (!activeTrip?.id) {
      Alert.alert('No Active Trip', 'Please start a trip first.');
      return;
    }

    try {
      setLoading(true);
      await fetchApi('/api/driver/trips', {
        method: 'PATCH',
        body: JSON.stringify({
          trip_id: activeTrip.id,
          route_id: routeData.id,
          trip_type: activeTrip.trip_type,
          action: action === 'load_all' ? 'load_all_return' : 'reset_all_attendance'
        })
      });

      await fetchStudentsData();
      Alert.alert('Success', action === 'load_all' ? 'All students marked as boarded.' : 'Attendance cleared.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update bulk attendance');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name ? name.charAt(0).toUpperCase() : '?';
  };

  if (loading && students.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
        }
        contentContainerStyle={{ 
          paddingTop: insets.top + 20,
          paddingBottom: 40
        }}
      >
        {/* Header */}
        <View className="px-6 flex-row justify-between items-end mb-6">
          <View>
            <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-0.5">
              {routeData?.route_code ? `Route #${routeData.route_code}` : 'No Route'}
            </Text>
            <Text className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Daily Roster</Text>
          </View>
          <TouchableOpacity className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-full items-center justify-center shadow-sm border border-white dark:border-slate-700">
            <Ionicons name="person-circle" size={24} color="#64748b" />
          </TouchableOpacity>
        </View>

        <View className="px-6 space-y-5">
          {/* Unified Stats Dashboard */}
          <View className="bg-slate-900 dark:bg-slate-800 rounded-[32px] p-5 flex-row justify-between items-center shadow-xl shadow-slate-900/20">
            <View className="items-center flex-1">
              <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold tracking-widest mb-1">TOTAL</Text>
              <Text className="text-3xl font-black text-white">{students.length}</Text>
            </View>
            <View className="w-[1px] h-10 bg-slate-700 dark:bg-slate-600 rounded-full" />
            <View className="items-center flex-1">
              <Text className="text-emerald-400 text-[10px] font-bold tracking-widest mb-1">BOARDED</Text>
              <Text className="text-3xl font-black text-white">{students.filter(s => s.attendance === 'present').length}</Text>
            </View>
            <View className="w-[1px] h-10 bg-slate-700 dark:bg-slate-600 rounded-full" />
            <View className="items-center flex-1">
              <Text className="text-rose-400 text-[10px] font-bold tracking-widest mb-1">ABSENT</Text>
              <Text className="text-3xl font-black text-white">{students.filter(s => s.attendance === 'absent').length}</Text>
            </View>
          </View>

          {/* Search & Bulk Action Row */}
          <View className="flex-row gap-3 mt-4">
            <View className="flex-1 bg-white dark:bg-slate-900 rounded-2xl flex-row items-center px-4 shadow-sm border border-slate-200 dark:border-slate-800">
              <Ionicons name="search" size={18} color="#94a3b8" />
              <TextInput 
                placeholder="Search student..." 
                value={searchQuery}
                onChangeText={setSearchQuery}
                className="flex-1 bg-transparent py-3.5 ml-3 text-sm font-medium text-slate-700 dark:text-slate-200" 
                placeholderTextColor="#94a3b8"
              />
            </View>
            <TouchableOpacity 
              onPress={() => handleBulkAttendance('load_all')}
              className="bg-blue-600 px-5 rounded-2xl shadow-md shadow-blue-600/20 items-center justify-center"
            >
              <Text className="text-white font-bold text-sm tracking-wide">BOARD ALL</Text>
            </TouchableOpacity>
          </View>

          {/* Students List */}
          <View className="mt-6">
            <View className="flex-row justify-between items-center mb-3 px-1">
              <Text className="text-lg font-bold text-slate-800 dark:text-slate-100">Assigned Students</Text>
              <TouchableOpacity>
                <Ionicons name="filter" size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            
            <View className="space-y-3">
              {filteredStudents.map((student) => (
                <View key={student.id} className="bg-white dark:bg-slate-900 p-4 rounded-[24px] shadow-sm border border-slate-100 dark:border-slate-800 flex-col gap-3 relative overflow-hidden mb-3">
                  
                  {/* Status Indicator Bar */}
                  <View className={`absolute top-0 left-0 right-0 h-1 ${student.attendance === 'present' ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'}`} />

                  {/* Top Row: Info */}
                  <View className="flex-row justify-between items-start pt-1">
                    <View className="flex-row gap-3.5 items-center flex-1">
                      <View className={`w-11 h-11 rounded-full items-center justify-center ${student.attendance === 'present' ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-slate-100 dark:bg-slate-800'} overflow-hidden`}>
                        {student.photo_url ? (
                          <Image source={{ uri: getFullImageUrl(student.photo_url) }} className="w-full h-full" />
                        ) : (
                          <Text className={`font-bold text-lg ${student.attendance === 'present' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                            {getInitials(student.name)}
                          </Text>
                        )}
                      </View>
                      <View className="flex-1">
                        <Text className="font-bold text-slate-800 dark:text-slate-100 text-[15px] leading-tight mb-0.5" numberOfLines={1}>
                          {student.name}
                        </Text>
                        <View className="flex-row items-center gap-1">
                          <Ionicons name="location" size={10} color="#94a3b8" />
                          <Text className="text-[11px] text-slate-500 dark:text-slate-400 font-medium" numberOfLines={1}>
                            {student.stopName}
                          </Text>
                        </View>
                      </View>
                    </View>
                    
                    {student.attendance === 'present' ? (
                      <View className="bg-emerald-50 dark:bg-emerald-900/30 p-1.5 rounded-full">
                        <Ionicons name="checkmark" size={16} color="#10b981" strokeWidth={3} />
                      </View>
                    ) : (
                      <TouchableOpacity>
                        <Ionicons name="ellipsis-vertical" size={18} color="#cbd5e1" />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Divider */}
                  <View className="h-[1px] w-full bg-slate-100 dark:bg-slate-800" />

                  {/* Bottom Row: Contact & Actions */}
                  <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center gap-2.5">
                      <TouchableOpacity 
                        onPress={() => (student.parent_phone_no || student.phone_no) && Linking.openURL(`tel:${student.parent_phone_no || student.phone_no}`)}
                        className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 items-center justify-center"
                      >
                        <Ionicons name="call" size={13} color="#2563eb" />
                      </TouchableOpacity>
                      <View className="justify-center">
                        <Text className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase leading-none mb-0.5">
                          {student.parent_name || 'PARENT'}
                        </Text>
                        <Text className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-none">
                          {student.parent_phone_no || student.phone_no}
                        </Text>
                      </View>
                    </View>
                    
                    <View className="flex-row gap-2">
                      <TouchableOpacity 
                        onPress={() => markAttendance(student.id, 'absent')}
                        className={`w-10 h-10 rounded-xl items-center justify-center shadow-sm ${student.attendance === 'absent' ? 'bg-rose-500' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}
                      >
                        <Ionicons name="close" size={18} color={student.attendance === 'absent' ? '#fff' : '#f43f5e'} strokeWidth={2.5} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => markAttendance(student.id, 'present')}
                        className={`w-10 h-10 rounded-xl items-center justify-center shadow-sm ${student.attendance === 'present' ? 'bg-slate-900 dark:bg-slate-700' : 'bg-slate-900 dark:bg-slate-800'}`}
                      >
                        <Ionicons name="checkmark" size={18} color="#fff" strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>

                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
