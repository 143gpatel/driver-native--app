import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchApi } from '../../services/api';

export default function StudentList() {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [students, setStudents] = useState<any[]>([]);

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
                stopName: stop.stopName
              });
            });
          }
        });
        setStudents(allStudents);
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

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchStudentsData();
  }, []);

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.class.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading && students.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      {/* Header Section */}
      <View
        className="bg-white px-6 pb-6 pt-2 rounded-b-[40px] shadow-sm border-b border-slate-100"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-slate-400 text-xs font-bold uppercase tracking-[2px]">Daily Roster</Text>
            <Text className="text-slate-900 text-3xl font-black">Students</Text>
          </View>
          <TouchableOpacity className="w-12 h-12 bg-indigo-50 rounded-2xl items-center justify-center">
            <Ionicons name="filter" size={20} color="#6366f1" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-slate-100 px-4 py-3.5 rounded-2xl border border-slate-200/50">
          <Ionicons name="search" size={20} color="#94a3b8" />
          <TextInput
            placeholder="Search by name or class..."
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-3 font-bold text-slate-700"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 24, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
        }
      >
        {/* Stats Row */}
        <View className="flex-row gap-3 mb-8">
          <View className="flex-1 bg-indigo-600 p-4 rounded-3xl shadow-lg shadow-indigo-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Total</Text>
            <Text className="text-white text-2xl font-black">{students.length}</Text>
          </View>
          <View className="flex-1 bg-emerald-500 p-4 rounded-3xl shadow-lg shadow-emerald-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Picked</Text>
            <Text className="text-white text-2xl font-black">{students.filter(s => s.attendance === 'present').length}</Text>
          </View>
          <View className="flex-1 bg-rose-500 p-4 rounded-3xl shadow-lg shadow-rose-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Absent</Text>
            <Text className="text-white text-2xl font-black">{students.filter(s => s.attendance === 'absent').length}</Text>
          </View>
        </View>

        <Text className="text-slate-900 font-black text-lg mb-4">Assigned Students</Text>

        {filteredStudents.map((student) => (
          <TouchableOpacity
            key={student.id}
            className="bg-white p-4 rounded-[28px] mb-4 shadow-sm border border-slate-100 flex-row items-center"
          >
            {/* Student Icon/Avatar */}
            <View className={`w-14 h-14 rounded-2xl items-center justify-center mr-4 ${student.attendance === 'present' ? 'bg-emerald-50' :
                student.attendance === 'absent' ? 'bg-rose-50' :
                  'bg-indigo-50'
              }`}>
              <Ionicons
                name="person"
                size={24}
                color={
                  student.attendance === 'present' ? '#10b981' :
                    student.attendance === 'absent' ? '#f43f5e' :
                      '#6366f1'
                }
              />
              {/* Status Indicator */}
              <View className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${student.attendance === 'present' ? 'bg-emerald-500' :
                  student.attendance === 'absent' ? 'bg-rose-500' :
                    'bg-amber-400'
                }`} />
            </View>

            <View className="flex-1">
              <Text className="text-slate-900 font-bold text-base">{student.name}</Text>
              <View className="flex-row items-center">
                <Text className="text-slate-500 text-xs font-semibold">{student.class}</Text>
                {(student.phone_no || student.parent_phone_no) && (
                  <>
                    <Text className="text-slate-300 mx-2">•</Text>
                    <View className="flex-row items-center">
                      {student.phone_no && (
                        <Text className="text-indigo-500 text-[10px] font-bold mr-2">S: {student.phone_no}</Text>
                      )}
                      {student.parent_phone_no && (
                        <Text className="text-indigo-500 text-[10px] font-bold">
                          {student.parent_name ? `${student.parent_name}: ` : 'P: '}{student.parent_phone_no}
                        </Text>
                      )}
                    </View>
                  </>
                )}
              </View>
              <View className="flex-row items-center mt-1">
                <Ionicons name="location-outline" size={12} color="#94a3b8" />
                <Text className="text-slate-400 text-[10px] ml-1 font-medium" numberOfLines={1}>
                  {student.stopName}
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              onPress={() => (student.parent_phone_no || student.phone_no) && Linking.openURL(`tel:${student.parent_phone_no || student.phone_no}`)}
              disabled={!(student.parent_phone_no || student.phone_no)}
              className={`w-10 h-10 rounded-full items-center justify-center border ${(student.parent_phone_no || student.phone_no) ? 'bg-indigo-50 border-indigo-100' : 'bg-slate-50 border-slate-100 opacity-50'}`}
            >
              <Ionicons name="call" size={18} color={(student.parent_phone_no || student.phone_no) ? "#6366f1" : "#94a3b8"} />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}

        {filteredStudents.length === 0 && (
          <View className="items-center justify-center py-20">
            <View className="w-20 h-20 bg-slate-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="search" size={40} color="#cbd5e1" />
            </View>
            <Text className="text-slate-400 font-bold">No students found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
