import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchApi } from '../../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function RouteMap() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [stops, setStops] = useState<any[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);

  const fetchMapData = async () => {
    try {
      const data = await fetchApi('/api/driver/dashboard');
      setDashboardData(data);

      if (data.route && data.route.stops) {
        // Flat list of students from all stops
        const allStudents: any[] = [];
        const coords: any[] = [];

        data.route.stops.forEach((stop: any) => {
          coords.push({ latitude: parseFloat(stop.latitude), longitude: parseFloat(stop.longitude) });
          if (stop.students) {
            stop.students.forEach((student: any) => {
              allStudents.push({
                ...student,
                lat: parseFloat(stop.latitude),
                lng: parseFloat(stop.longitude),
                stop_id: stop.id,
                stop_name: stop.stopName
              });
            });
          }
        });

        setStudents(allStudents);
        setStops(data.route.stops);
        setRouteCoordinates(coords);

        if (coords.length > 0) {
          setTimeout(() => {
            mapRef.current?.fitToCoordinates(coords, {
              edgePadding: { top: 150, right: 50, bottom: 250, left: 50 },
              animated: true,
            });
          }, 500);
        }
      }
    } catch (error) {
      console.error('Failed to fetch map data:', error);
      Alert.alert('Error', 'Failed to load route data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMapData();
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    })();
  }, []);

  const scrollRef = React.useRef<ScrollView>(null);
  const mapRef = React.useRef<MapView>(null);

  const markAttendance = async (studentId: number, status: 'present' | 'absent') => {
    if (!dashboardData?.activeTrip?.id) {
      Alert.alert('No Active Trip', 'Please start a trip from the dashboard first.');
      return;
    }

    const student = students.find(s => s.id === studentId);
    if (!student) return;

    try {
      await fetchApi('/api/driver/attendance', {
        method: 'POST',
        body: JSON.stringify({
          trip_id: dashboardData.activeTrip.id,
          student_id: studentId,
          stop_id: student.stop_id,
          type: 'pickup', // Defaulting to pickup for this screen
          status: status === 'present' ? 1 : 0
        })
      });

      // Update local state
      setStudents(prev => {
        const updated = prev.map(s => s.id === studentId ? { ...s, attendance: status } : s);

        // Auto-scroll to next pending student
        const nextPendingIndex = updated.findIndex(s => s.attendance === 'pending');
        if (nextPendingIndex !== -1) {
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              x: nextPendingIndex * (SCREEN_WIDTH - 60 + 16),
              animated: true
            });
          }, 300);
        }

        return updated;
      });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to mark attendance');
    }
  };

  const scrollToStudent = (index: number) => {
    scrollRef.current?.scrollTo({
      x: index * (SCREEN_WIDTH - 60 + 16),
      animated: true
    });
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: routeCoordinates[0]?.latitude || 23.0275,
          longitude: routeCoordinates[0]?.longitude || 72.5630,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={true}
      >
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#6366f1"
            strokeWidth={6}
          />
        )}

        {stops.map((stop, index) => (
          <Marker
            key={`stop-${stop.id}`}
            coordinate={{ latitude: parseFloat(stop.latitude), longitude: parseFloat(stop.longitude) }}
            title={stop.stopName}
            description={index === 0 ? "First Stop" : index === stops.length - 1 ? "Last Stop" : "Stop"}
          >
            <View className="bg-indigo-600 p-2 rounded-xl shadow-lg border-2 border-white">
              <Ionicons name="bus" size={18} color="#fff" />
            </View>
          </Marker>
        ))}

        {students.map((student, index) => (
          <Marker
            key={student.id}
            coordinate={{ latitude: student.lat, longitude: student.lng }}
            onPress={() => scrollToStudent(index)}
            // Offset student markers slightly if they are at a stop location
            anchor={{ x: 0.5, y: 1.5 }}
          >
            <View className={`p-1.5 rounded-full border-2 shadow-sm ${student.attendance === 'present' ? 'bg-emerald-500 border-emerald-100' :
                student.attendance === 'absent' ? 'bg-rose-500 border-rose-100' :
                  'bg-white border-indigo-500'
              }`}>
              <Ionicons
                name={student.attendance === 'present' ? 'checkmark' : student.attendance === 'absent' ? 'close' : 'person'}
                size={16}
                color={student.attendance === 'pending' ? '#6366f1' : '#fff'}
              />
            </View>
          </Marker>
        ))}
      </MapView>

      <View className="absolute top-0 left-0 right-0 px-6" style={{ paddingTop: insets.top + 10 }}>
        <View className="flex-row items-center bg-white/90 p-4 rounded-3xl shadow-xl backdrop-blur-md">
          <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full bg-slate-100 items-center justify-center mr-3">
            <Ionicons name="chevron-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-slate-900 font-black text-lg">Route Tracking</Text>
            <Text className="text-slate-500 text-xs font-bold uppercase tracking-widest">
              {students.filter(s => s.attendance === 'present').length}/{students.length} Students Onboard
            </Text>
          </View>
        </View>
      </View>

      <View className="absolute bottom-10 left-0 right-0">
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}
          snapToInterval={SCREEN_WIDTH - 60 + 16}
          decelerationRate="fast"
        >
          {students.map((student) => (
            <View
              key={student.id}
              style={{ width: SCREEN_WIDTH - 60 }}
              className={`bg-white p-5 rounded-[32px] shadow-2xl border ${student.attendance === 'present' ? 'border-emerald-100' :
                  student.attendance === 'absent' ? 'border-rose-100' :
                    'border-slate-50'
                }`}
            >
              <View className="flex-row items-center mb-4">
                <View className={`w-14 h-14 rounded-2xl items-center justify-center mr-4 ${student.attendance === 'present' ? 'bg-emerald-50' :
                    student.attendance === 'absent' ? 'bg-rose-50' :
                      'bg-indigo-50'
                  }`}>
                  <Ionicons
                    name="person"
                    size={28}
                    color={
                      student.attendance === 'present' ? '#10b981' :
                        student.attendance === 'absent' ? '#f43f5e' :
                          '#6366f1'
                    }
                  />
                </View>
                  <View className="flex-1">
                    <Text className="text-slate-900 font-black text-lg" numberOfLines={1}>{student.name}</Text>
                    <View className="flex-row items-center">
                      <Text className="text-slate-400 text-xs font-bold uppercase">{student.stop_name || 'Pickup Point'}</Text>
                      {(student.phone_no || student.parent_phone_no) && (
                        <>
                          <Text className="text-slate-300 mx-2">•</Text>
                          <View className="flex-row items-center">
                            {student.phone_no && (
                              <Text className="text-indigo-500 text-[10px] font-black mr-2">S: {student.phone_no}</Text>
                            )}
                            {student.parent_phone_no && (
                              <Text className="text-indigo-500 text-[10px] font-black">
                                {student.parent_name ? `${student.parent_name}: ` : 'P: '}{student.parent_phone_no}
                              </Text>
                            )}
                          </View>
                        </>
                      )}
                    </View>
                  </View>
                  <View className="flex-row items-center gap-2">
                    {(student.parent_phone_no || student.phone_no) && (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${student.parent_phone_no || student.phone_no}`)}
                        className="w-10 h-10 bg-indigo-50 rounded-full items-center justify-center border border-indigo-100"
                      >
                        <Ionicons name="call" size={18} color="#6366f1" />
                      </TouchableOpacity>
                    )}
                    {student.attendance !== 'pending' && (
                      <View className={`px-3 py-1 rounded-full ${student.attendance === 'present' ? 'bg-emerald-100' : 'bg-rose-100'}`}>
                        <Text className={`text-[10px] font-black uppercase ${student.attendance === 'present' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {student.attendance}
                        </Text>
                      </View>
                    )}
                  </View>
              </View>

              <View className="flex-row gap-3">
                <TouchableOpacity
                  disabled={student.attendance === 'absent'}
                  onPress={() => markAttendance(student.id, 'absent')}
                  className={`flex-1 py-4 rounded-2xl items-center justify-center border ${student.attendance === 'absent' ? 'bg-rose-500 border-rose-500' : 'bg-white border-slate-100'
                    }`}
                >
                  <Ionicons name="close" size={20} color={student.attendance === 'absent' ? '#fff' : '#f43f5e'} />
                  <Text className={`font-bold text-[10px] uppercase mt-1 ${student.attendance === 'absent' ? 'text-white' : 'text-rose-500'
                    }`}>Absent</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={student.attendance === 'present'}
                  onPress={() => markAttendance(student.id, 'present')}
                  className={`flex-[2] py-4 rounded-2xl items-center justify-center shadow-lg ${student.attendance === 'present' ? 'bg-emerald-500 shadow-emerald-100' : 'bg-indigo-600 shadow-indigo-100'
                    }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons name={student.attendance === 'present' ? 'checkmark-circle' : 'bus'} size={18} color="#fff" />
                    <Text className="text-white font-black text-xs uppercase ml-2 tracking-widest">
                      {student.attendance === 'present' ? 'Picked Up' : 'Mark Present'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {students.length === 0 && (
            <View style={{ width: SCREEN_WIDTH - 48 }} className="bg-white p-10 rounded-[32px] items-center">
              <Text className="text-slate-500 font-bold text-center">No students assigned to this route</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
