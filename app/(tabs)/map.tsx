import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GoogleMapView from '../../components/GoogleMapView';
import { useSocket } from '../../context/SocketContext';
import { fetchApi, getFullImageUrl } from '../../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function RouteMap() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { socket } = useSocket();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [stops, setStops] = useState<any[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);
  const [showTripModal, setShowTripModal] = useState(false);
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [selectedStudentForModal, setSelectedStudentForModal] = useState<any>(null);
  const mapRef = useRef<any>(null);
  const scrollRef = useRef<ScrollView>(null);

  const fetchMapData = async () => {
    try {
      const data = await fetchApi('/api/driver/dashboard');
      setDashboardData(data);

      if (data.route && data.route.stops) {
        const allStudents: any[] = [];
        const coords: any[] = [];

        data.route.stops.forEach((stop: any) => {
          coords.push([parseFloat(stop.latitude), parseFloat(stop.longitude)]);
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
      }
    } catch (error) {
      console.error('Failed to fetch map data:', error);
      Alert.alert('Error', 'Failed to load route data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrip = async (type: 'pickup' | 'drop') => {
    try {
      setShowTripModal(false);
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
        await fetchMapData();
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to start trip');
    }
  };

  const handleCompleteTrip = async () => {
    try {
      const tripId = dashboardData?.activeTrip?.id;
      if (!tripId) return;

      const tripType = dashboardData?.activeTrip?.trip_type;

      if (tripType === 'pickup') {
        // Update status to school_reached to trigger student attendance updates
        await fetchApi('/api/driver/trips', {
          method: 'PATCH',
          body: JSON.stringify({
            trip_id: tripId,
            action: 'update_status',
            status: 'school_reached',
            route_id: dashboardData?.route?.id
          })
        });
      }

      // Finish the trip (action 'finish' is recognized by the backend)
      await fetchApi('/api/driver/trips', {
        method: 'POST',
        body: JSON.stringify({
          trip_id: tripId,
          action: 'finish',
          route_id: dashboardData?.route?.id
        })
      });

      Alert.alert('Success', tripType === 'pickup' ? 'Reached school and trip completed!' : 'Trip completed successfully');
      await fetchMapData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to complete trip');
    }
  };

  const handleStopTrip = () => {
    Alert.alert(
      "Stop Trip",
      "Are you sure you want to stop this route in the middle?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Stop Trip",
          style: "destructive",
          onPress: handleCompleteTrip
        }
      ]
    );
  };

  useEffect(() => {
    fetchMapData();

    let locationWatcher: Location.LocationSubscription | null = null;

    const startLocationTracking = async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Location permission is required to track the bus.');
          return;
        }

        const enabled = await Location.hasServicesEnabledAsync();
        if (!enabled) {
          Alert.alert('Location Disabled', 'Please enable location services to use this feature.');
          return;
        }

        // Fetch initial position immediately for faster fix
        const initialLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLocation(initialLocation);

        locationWatcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 3000,
            distanceInterval: 5,
          },
          (newLocation) => {
            setLocation(newLocation);
            if (socket) {
              socket.emit('location:update', {
                latitude: newLocation.coords.latitude,
                longitude: newLocation.coords.longitude,
                speed: newLocation.coords.speed,
                heading: newLocation.coords.heading
              });
            }
          }
        );
      } catch (error) {
        console.warn('Location tracking failed:', error);
      }
    };

    startLocationTracking();

    return () => {
      if (locationWatcher) {
        locationWatcher.remove();
      }
    };
  }, []);

  const centerOnMe = () => {
    if (location && mapRef.current) {
      mapRef.current.centerMap(location.coords.latitude, location.coords.longitude);
    }
  };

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
          type: dashboardData.activeTrip.trip_type || 'pickup',
          status: status === 'present' ? 1 : 0
        })
      });

      setStudents(prev => {
        const updated = prev.map(s => s.id === studentId ? { ...s, attendance: status } : s);
        const nextPendingIndex = updated.findIndex(s => s.attendance === 'pending' || !s.attendance);
        if (nextPendingIndex !== -1) {
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              x: nextPendingIndex * (SCREEN_WIDTH - 60 + 16),
              animated: true
            });
          }, 300);
        } else {
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              x: updated.length * (SCREEN_WIDTH - 60 + 16),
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

  const handleBulkAttendance = async (action: 'load_all' | 'clear_all') => {
    if (!dashboardData?.activeTrip?.id) return;

    try {
      setLoading(true);
      await fetchApi('/api/driver/trips', {
        method: 'PATCH',
        body: JSON.stringify({
          trip_id: dashboardData.activeTrip.id,
          route_id: dashboardData.route.id,
          trip_type: dashboardData.activeTrip.trip_type,
          action: action === 'load_all' ? 'load_all_return' : 'reset_all_attendance'
        })
      });

      await fetchMapData();
      Alert.alert('Success', action === 'load_all' ? 'All students marked as boarded.' : 'Attendance cleared for all students.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update bulk attendance');
    } finally {
      setLoading(false);
    }
  };

  const scrollToStudent = (index: number) => {
    scrollRef.current?.scrollTo({
      x: index * (SCREEN_WIDTH - 60 + 16),
      animated: true
    });
  };

  const allMarked = students.length > 0 && students.every(s => s.attendance && s.attendance !== 'pending');

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <GoogleMapView
        ref={mapRef}
        students={students}
        stops={stops}
        userLocation={location?.coords}
        routeCoordinates={routeCoordinates}
        onMarkerPress={scrollToStudent}
      />

      <TouchableOpacity
        onPress={centerOnMe}
        className="absolute right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full items-center justify-center shadow-xl border border-slate-100 dark:border-slate-800"
        style={{ top: insets.top + 80 }}
      >
        <Ionicons name="locate" size={24} color="#6366f1" />
      </TouchableOpacity>

      <View className="absolute top-0 left-0 right-0 px-6" style={{ paddingTop: insets.top + 10 }}>
        <View className="bg-white/90 dark:bg-slate-900/90 p-4 rounded-3xl shadow-xl backdrop-blur-md">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mr-3">
              <Ionicons name="chevron-back" size={24} color="#64748b" />
            </TouchableOpacity>
            <View className="flex-1">
              <View className="flex-row items-center">
                <Text className="text-slate-900 dark:text-white font-black text-lg">
                  {dashboardData?.route?.route_name || dashboardData?.route?.label || 'Route Tracking'}
                </Text>
                {dashboardData?.route?.route_code && (
                  <View className="bg-slate-900 px-2 py-0.5 rounded-lg ml-2">
                    <Text className="text-white text-[10px] font-black uppercase tracking-tighter">
                      #{dashboardData.route.route_code}
                    </Text>
                  </View>
                )}
              </View>
              <Text className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">
                {students.filter(s => s.attendance === 'present').length}/{students.length} Students Onboard
              </Text>
            </View>
            {dashboardData?.activeTrip && (
              <TouchableOpacity
                onPress={handleStopTrip}
                className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-900/30 items-center justify-center ml-2 border border-rose-200 dark:border-rose-800/50"
              >
                <Ionicons name="stop" size={20} color="#e11d48" />
              </TouchableOpacity>
            )}
          </View>

          {/* Bulk Actions for Evening Drop */}
          {dashboardData?.activeTrip?.trip_type === 'drop' && (
            <View className="flex-row gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <TouchableOpacity
                onPress={() => handleBulkAttendance('load_all')}
                className="flex-1 bg-indigo-50 dark:bg-indigo-900/30 py-2.5 rounded-xl flex-row items-center justify-center border border-indigo-100 dark:border-indigo-900/50"
              >
                <Ionicons name="people" size={16} color="#6366f1" className="mr-2" />
                <Text className="text-indigo-600 font-black text-[10px] uppercase tracking-wider ml-1">Board All Students</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleBulkAttendance('clear_all')}
                className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 rounded-xl items-center justify-center border border-slate-200 dark:border-slate-700"
              >
                <Ionicons name="refresh" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <View className="absolute bottom-10 left-0 right-0">
        {!dashboardData?.activeTrip ? (
          <View className="mx-6 bg-white/95 dark:bg-slate-900/95 p-6 rounded-[32px] shadow-2xl border border-indigo-100 dark:border-indigo-900/50 items-center backdrop-blur-md">
            <View className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 rounded-full items-center justify-center mb-4">
              <Ionicons name="bus" size={32} color="#6366f1" />
            </View>
            <Text className="text-slate-900 dark:text-white font-black text-xl mb-1 text-center">Ready to Start?</Text>
            <Text className="text-slate-500 dark:text-slate-400 font-medium mb-6 text-center text-sm">Please start the trip to begin marking attendance.</Text>
            <TouchableOpacity
              onPress={() => setShowTripModal(true)}
              className="w-full bg-indigo-600 py-4 rounded-2xl items-center shadow-lg shadow-indigo-100"
            >
              <Text className="text-white font-black uppercase tracking-widest">Start Trip Now</Text>
            </TouchableOpacity>
          </View>
        ) : (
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
                className={`bg-white dark:bg-slate-900 p-5 rounded-[32px] shadow-2xl border ${student.attendance === 'present' ? 'border-emerald-100 dark:border-emerald-900/30' :
                  student.attendance === 'absent' ? 'border-rose-100 dark:border-rose-900/30' :
                    'border-slate-50 dark:border-slate-800'
                  }`}
              >
                <View className="flex-row items-center mb-4">
                  <View className={`w-14 h-14 rounded-2xl items-center justify-center mr-4 overflow-hidden ${student.attendance === 'present' ? 'bg-emerald-50 dark:bg-emerald-900/30' :
                    student.attendance === 'absent' ? 'bg-rose-50 dark:bg-rose-900/30' :
                      'bg-indigo-50 dark:bg-indigo-900/30'
                    }`}>
                    {student.photo_url ? (
                      <Image
                        source={{ uri: getFullImageUrl(student.photo_url) }}
                        className="w-full h-full"
                      />
                    ) : (
                      <Ionicons
                        name="person"
                        size={28}
                        color={
                          student.attendance === 'present' ? '#10b981' :
                            student.attendance === 'absent' ? '#f43f5e' :
                              '#6366f1'
                        }
                      />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-slate-900 dark:text-white font-black text-lg" numberOfLines={1}>{student.name}</Text>
                    <View className="flex-row items-center">
                      <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase">{student.stop_name || 'Pickup Point'}</Text>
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
                        className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/30 rounded-full items-center justify-center border border-indigo-100 dark:border-indigo-900/50"
                      >
                        <Ionicons name="call" size={18} color="#6366f1" />
                      </TouchableOpacity>
                    )}
                    {student.attendance !== 'pending' && (
                      <View className={`px-3 py-1 rounded-full ${student.attendance === 'present' ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-rose-100 dark:bg-rose-900/30'}`}>
                        <Text className={`text-[10px] font-black uppercase ${student.attendance === 'present' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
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
                    className={`flex-1 py-4 rounded-2xl items-center justify-center border ${student.attendance === 'absent' ? 'bg-rose-500 border-rose-500' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700'
                      }`}
                  >
                    <Ionicons name="close" size={20} color={student.attendance === 'absent' ? '#fff' : '#f43f5e'} />
                    <Text className={`font-bold text-[10px] uppercase mt-1 ${student.attendance === 'absent' ? 'text-white' : 'text-rose-500'
                      }`}>Absent</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    disabled={student.attendance === 'present'}
                    onPress={() => {
                      if (dashboardData?.activeTrip?.trip_type === 'drop') {
                        setSelectedStudentForModal(student);
                        setShowBoardModal(true);
                      } else {
                        markAttendance(student.id, 'present');
                      }
                    }}
                    className={`flex-[2] py-4 rounded-2xl items-center justify-center shadow-lg ${student.attendance === 'present' ? 'bg-emerald-500 shadow-emerald-100' : 'bg-indigo-600 shadow-indigo-100'
                      }`}
                  >
                    <View className="flex-row items-center">
                      <Ionicons name={student.attendance === 'present' ? 'checkmark-circle' : 'bus'} size={18} color="#fff" />
                      <Text className="text-white font-black text-xs uppercase ml-2 tracking-widest">
                        {student.attendance === 'present'
                          ? (dashboardData?.activeTrip?.trip_type === 'drop' ? 'Dropped' : 'Picked Up')
                          : (dashboardData?.activeTrip?.trip_type === 'drop' ? 'Mark Dropped' : 'Mark Present')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {students.length > 0 ? (
              <View
                style={{ width: SCREEN_WIDTH - 60 }}
                className="bg-white dark:bg-slate-900 p-6 rounded-[32px] shadow-2xl border border-indigo-100 dark:border-indigo-900/50 items-center justify-center"
              >
                <View className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 rounded-full items-center justify-center mb-4">
                  <Ionicons
                    name={dashboardData?.activeTrip?.trip_type === 'pickup' ? "school" : "flag"}
                    size={32}
                    color="#6366f1"
                  />
                </View>
                <Text className="text-slate-900 dark:text-white font-black text-xl mb-1 text-center">
                  {dashboardData?.activeTrip?.trip_type === 'pickup' ? 'Reached School?' : 'Trip Completed?'}
                </Text>
                <Text className="text-slate-500 dark:text-slate-400 font-medium mb-6 text-center text-sm">
                  {allMarked ? 'All students are marked.' : 'Mark all students before finishing if possible.'}
                </Text>
                <TouchableOpacity
                  onPress={handleCompleteTrip}
                  className="w-full bg-indigo-600 py-4 rounded-2xl items-center shadow-lg shadow-indigo-100"
                >
                  <Text className="text-white font-black uppercase tracking-widest">
                    {dashboardData?.activeTrip?.trip_type === 'pickup' ? 'Reach School' : 'Complete Route'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ width: SCREEN_WIDTH - 48 }} className="bg-white dark:bg-slate-900 p-10 rounded-[32px] items-center">
                <Text className="text-slate-500 dark:text-slate-400 font-bold text-center">No students assigned to this route</Text>
              </View>
            )}
          </ScrollView>
        )}
      </View>

      {/* Trip Selection Modal */}
      {showTripModal && (
        <View className="absolute inset-0 bg-black/60 items-center justify-end z-50">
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
                onPress={() => handleStartTrip('pickup')}
                className="flex-1 bg-indigo-50 dark:bg-indigo-900/30 p-6 rounded-[32px] items-center border border-indigo-100 dark:border-indigo-900/50"
              >
                <View className="w-14 h-14 bg-indigo-600 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-indigo-200 dark:shadow-none">
                  <MaterialCommunityIcons name="bus-side" size={32} color="#fff" />
                </View>
                <Text className="text-indigo-900 dark:text-indigo-100 font-black text-lg">Pick Up</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleStartTrip('drop')}
                className="flex-1 bg-amber-50 dark:bg-amber-900/30 p-6 rounded-[32px] items-center border border-amber-100 dark:border-amber-900/50"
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

      {/* Board / Unboard Selection Modal */}
      {showBoardModal && selectedStudentForModal && (
        <View className="absolute inset-0 bg-black/60 items-center justify-end z-50">
          <TouchableOpacity
            className="absolute inset-0"
            onPress={() => {
              setShowBoardModal(false);
              setSelectedStudentForModal(null);
            }}
          />
          <View className="bg-white dark:bg-slate-900 w-full rounded-t-[40px] p-8 pb-12">
            <View className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full self-center mb-8" />
            <Text className="text-slate-900 dark:text-white text-2xl font-black mb-2">Boarding Status</Text>
            <Text className="text-slate-500 dark:text-slate-400 font-medium mb-8">
              Select boarding status for <Text className="font-bold text-slate-800 dark:text-slate-100">{selectedStudentForModal.name}</Text>
            </Text>

            <View className="flex-row gap-4">
              <TouchableOpacity
                onPress={() => {
                  markAttendance(selectedStudentForModal.id, 'present');
                  setShowBoardModal(false);
                  setSelectedStudentForModal(null);
                }}
                className="flex-1 bg-emerald-50 dark:bg-emerald-900/30 p-6 rounded-[32px] items-center border border-emerald-100 dark:border-emerald-900/50"
              >
                <View className="w-14 h-14 bg-emerald-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-emerald-100 dark:shadow-none">
                  <Ionicons name="checkmark-circle" size={32} color="#fff" />
                </View>
                <Text className="text-emerald-900 dark:text-emerald-100 font-black text-lg">Boarded</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  markAttendance(selectedStudentForModal.id, 'absent');
                  setShowBoardModal(false);
                  setSelectedStudentForModal(null);
                }}
                className="flex-1 bg-rose-50 dark:bg-rose-900/30 p-6 rounded-[32px] items-center border border-rose-100 dark:border-rose-900/50"
              >
                <View className="w-14 h-14 bg-rose-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-rose-100 dark:shadow-none">
                  <Ionicons name="close-circle" size={32} color="#fff" />
                </View>
                <Text className="text-rose-900 dark:text-rose-100 font-black text-lg">Unboarded</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                setShowBoardModal(false);
                setSelectedStudentForModal(null);
              }}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
