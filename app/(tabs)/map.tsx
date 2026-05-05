import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function RouteMap() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  
  // Student Attendance State
  const [students, setStudents] = useState([
    { id: 1, name: 'Arjun Mehta', lat: 23.0245, lng: 72.5680, status: 'pending' },
    { id: 2, name: 'Sanya Gupta', lat: 23.0270, lng: 72.5640, status: 'pending' },
    { id: 3, name: 'Rohan Shah', lat: 23.0300, lng: 72.5590, status: 'pending' },
    { id: 4, name: 'Priya Patel', lat: 23.0315, lng: 72.5560, status: 'pending' },
  ]);

  // Mock route coordinates
  const routeCoordinates = [
    { latitude: 23.0225, longitude: 72.5714 }, // Stop 1: Green Valley
    { latitude: 23.0250, longitude: 72.5650 },
    { latitude: 23.0280, longitude: 72.5600 },
    { latitude: 23.0333, longitude: 72.5533 }, // Stop 2: St. Xavier High School
  ];

  const scrollRef = React.useRef<ScrollView>(null);

  const markAttendance = (id: number, status: 'present' | 'absent') => {
    setStudents(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, status } : s);
      
      // Auto-scroll to next pending student
      const nextPendingIndex = updated.findIndex(s => s.status === 'pending');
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
    setSelectedStudent(null);
  };

  const scrollToStudent = (index: number) => {
    scrollRef.current?.scrollTo({
      x: index * (SCREEN_WIDTH - 60 + 16),
      animated: true
    });
  };

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    })();
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: 23.0275,
          longitude: 72.5630,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation={true}
      >
        <Polyline
          coordinates={routeCoordinates}
          strokeColor="#6366f1"
          strokeWidth={6}
        />
        
        {/* Bus Stops */}
        <Marker coordinate={routeCoordinates[0]} title="Start: Green Valley" />
        <Marker coordinate={routeCoordinates[routeCoordinates.length - 1]} title="End: St. Xavier" />

        {/* Student Markers */}
        {students.map((student, index) => (
          <Marker
            key={student.id}
            coordinate={{ latitude: student.lat, longitude: student.lng }}
            onPress={() => scrollToStudent(index)}
          >
            <View className={`p-1.5 rounded-full border-2 shadow-sm ${
              student.status === 'present' ? 'bg-emerald-500 border-emerald-100' : 
              student.status === 'absent' ? 'bg-rose-500 border-rose-100' : 
              'bg-white border-indigo-500'
            }`}>
              <Ionicons 
                name={student.status === 'present' ? 'checkmark' : student.status === 'absent' ? 'close' : 'person'} 
                size={16} 
                color={student.status === 'pending' ? '#6366f1' : '#fff'} 
              />
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Floating Header */}
      <View className="absolute top-0 left-0 right-0 px-6" style={{ paddingTop: insets.top + 10 }}>
        <View className="flex-row items-center bg-white/90 p-4 rounded-3xl shadow-xl backdrop-blur-md">
          <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full bg-slate-100 items-center justify-center mr-3">
            <Ionicons name="chevron-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-slate-900 font-black text-lg">Route Tracking</Text>
            <Text className="text-slate-500 text-xs font-bold uppercase tracking-widest">
              {students.filter(s => s.status === 'present').length}/{students.length} Students Onboard
            </Text>
          </View>
        </View>
      </View>

      {/* Interactive Student Carousel */}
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
              className={`bg-white p-5 rounded-[32px] shadow-2xl border ${
                student.status === 'present' ? 'border-emerald-100' : 
                student.status === 'absent' ? 'border-rose-100' : 
                'border-slate-50'
              }`}
            >
              <View className="flex-row items-center mb-4">
                <View className={`w-14 h-14 rounded-2xl items-center justify-center mr-4 ${
                  student.status === 'present' ? 'bg-emerald-50' : 
                  student.status === 'absent' ? 'bg-rose-50' : 
                  'bg-indigo-50'
                }`}>
                  <Ionicons 
                    name="person" 
                    size={28} 
                    color={
                      student.status === 'present' ? '#10b981' : 
                      student.status === 'absent' ? '#f43f5e' : 
                      '#6366f1'
                    } 
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-slate-900 font-black text-lg">{student.name}</Text>
                  <Text className="text-slate-400 text-xs font-bold uppercase">Pickup Point #0{student.id}</Text>
                </View>
                {student.status !== 'pending' && (
                  <View className={`px-3 py-1 rounded-full ${
                    student.status === 'present' ? 'bg-emerald-100' : 'bg-rose-100'
                  }`}>
                    <Text className={`text-[10px] font-black uppercase ${
                      student.status === 'present' ? 'text-emerald-700' : 'text-rose-700'
                    }`}>
                      {student.status}
                    </Text>
                  </View>
                )}
              </View>

              <View className="flex-row gap-3">
                <TouchableOpacity 
                  disabled={student.status === 'absent'}
                  onPress={() => markAttendance(student.id, 'absent')}
                  className={`flex-1 py-4 rounded-2xl items-center justify-center border ${
                    student.status === 'absent' ? 'bg-rose-500 border-rose-500' : 'bg-white border-slate-100'
                  }`}
                >
                  <Ionicons name="close" size={20} color={student.status === 'absent' ? '#fff' : '#f43f5e'} />
                  <Text className={`font-bold text-[10px] uppercase mt-1 ${
                    student.status === 'absent' ? 'text-white' : 'text-rose-500'
                  }`}>Absent</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  disabled={student.status === 'present'}
                  onPress={() => markAttendance(student.id, 'present')}
                  className={`flex-2 py-4 rounded-2xl items-center justify-center shadow-lg ${
                    student.status === 'present' ? 'bg-emerald-500 shadow-emerald-100' : 'bg-indigo-600 shadow-indigo-100'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons name={student.status === 'present' ? 'checkmark-circle' : 'bus'} size={18} color="#fff" />
                    <Text className="text-white font-black text-xs uppercase ml-2 tracking-widest">
                      {student.status === 'present' ? 'Picked Up' : 'Mark Present'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          ))}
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
