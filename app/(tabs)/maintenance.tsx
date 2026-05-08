import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  RefreshControl
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchApi, getFullImageUrl } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import { formatDate } from '../../utils/date';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function MaintenanceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedBill, setSelectedBill] = useState<string | null>(null);

  // Form state
  const [issueDescription, setIssueDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [vehicleNumber, setVehicleNumber] = useState('');

  const fetchLogs = async () => {
    try {
      const logs = await fetchApi('/api/maintenance');
      setMaintenanceLogs(logs);

      // Also fetch dashboard to get current vehicle
      const dashboard = await fetchApi('/api/driver/dashboard');
      if (dashboard?.route?.bus_id) {
        setVehicleId(dashboard.route.bus_id);
        setVehicleNumber(dashboard.route.bus_label || 'Assigned Vehicle');
      }
    } catch (error) {
      console.error('Failed to fetch maintenance logs:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLogs();
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera roll permissions are required to upload bills.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!issueDescription || !amount) {
      Alert.alert('Required Fields', 'Please provide issue description and amount.');
      return;
    }

    if (!vehicleId) {
      Alert.alert('No Vehicle', 'No assigned vehicle found for this driver.');
      return;
    }

    try {
      setSubmitting(true);
      
      const formData = new FormData();
      formData.append('vehicle_id', vehicleId.toString());
      formData.append('issue_description', issueDescription);
      formData.append('amount', amount);
      formData.append('maintenance_date', new Date().toISOString());

      if (image) {
        const uri = image;
        const fileName = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(fileName || '');
        const type = match ? `image/${match[1]}` : `image`;

        formData.append('bill', {
          uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
          name: fileName || 'bill.jpg',
          type,
        } as any);
      }

      const response = await fetchApi('/api/maintenance', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert('Success', 'Maintenance issue reported successfully.');
      setIssueDescription('');
      setAmount('');
      setImage(null);
      setShowForm(false);
      fetchLogs();
    } catch (error) {
      console.error('Failed to report maintenance:', error);
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-slate-950">
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      {/* Header */}
      <View 
        className="bg-indigo-600 px-6 pb-8 rounded-b-[40px] shadow-xl shadow-indigo-100 dark:shadow-none"
        style={{ paddingTop: insets.top + 20 }}
      >
        <View className="flex-row justify-between items-center">
          <TouchableOpacity 
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text className="text-white font-black text-xl">Vehicle Maintenance</Text>
          <View className="w-10" />
        </View>
      </View>

      <ScrollView 
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
        }
      >
        {showForm ? (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View className="p-6">
              <View className="bg-slate-50 dark:bg-slate-900 rounded-[32px] p-6 border border-slate-100 dark:border-slate-800">
                <Text className="text-slate-900 dark:text-white font-black text-xl mb-6">Report New Issue</Text>
                
                <View className="mb-4">
                  <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2 ml-1">Assigned Vehicle</Text>
                  <View className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex-row items-center">
                    <Ionicons name="bus" size={20} color="#6366f1" />
                    <Text className="ml-3 text-slate-700 dark:text-slate-200 font-bold">{vehicleNumber}</Text>
                  </View>
                </View>

                <View className="mb-4">
                  <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2 ml-1">Issue Description</Text>
                  <TextInput
                    className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-medium min-h-[100px]"
                    placeholder="Describe the maintenance issue..."
                    placeholderTextColor="#94a3b8"
                    multiline
                    textAlignVertical="top"
                    value={issueDescription}
                    onChangeText={setIssueDescription}
                  />
                </View>

                <View className="mb-6">
                  <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2 ml-1">Total Amount (₹)</Text>
                  <TextInput
                    className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-black text-lg"
                    placeholder="0.00"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={setAmount}
                  />
                </View>

                <TouchableOpacity 
                  onPress={pickImage}
                  className="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl p-6 items-center justify-center mb-8"
                >
                  {image ? (
                    <View className="relative w-full h-40">
                      <Image source={{ uri: image }} className="w-full h-full rounded-2xl" resizeMode="cover" />
                      <View className="absolute top-2 right-2 bg-indigo-600 rounded-full p-1">
                        <Ionicons name="camera" size={16} color="#fff" />
                      </View>
                    </View>
                  ) : (
                    <>
                      <View className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl items-center justify-center mb-2">
                        <Ionicons name="cloud-upload-outline" size={24} color="#6366f1" />
                      </View>
                      <Text className="text-slate-900 dark:text-white font-bold">Upload Bill/Receipt</Text>
                      <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-medium mt-1">Tap to select from gallery</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View className="flex-row gap-3">
                  <TouchableOpacity 
                    onPress={() => setShowForm(false)}
                    className="flex-1 bg-slate-200 dark:bg-slate-800 py-4 rounded-2xl items-center"
                  >
                    <Text className="text-slate-600 dark:text-slate-400 font-black uppercase tracking-widest">Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={handleSubmit}
                    disabled={submitting}
                    className="flex-[2] bg-indigo-600 py-4 rounded-2xl items-center shadow-lg shadow-indigo-200 dark:shadow-none"
                  >
                    {submitting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-white font-black uppercase tracking-widest">Submit Report</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        ) : (
          <View className="p-6">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-slate-900 dark:text-white font-black text-xl">Recent Logs</Text>
              <TouchableOpacity 
                onPress={() => setShowForm(true)}
                className="bg-indigo-50 dark:bg-indigo-950/40 px-4 py-2 rounded-full flex-row items-center"
              >
                <Ionicons name="add" size={20} color="#6366f1" />
                <Text className="text-indigo-600 dark:text-indigo-400 font-bold ml-1">Report Issue</Text>
              </TouchableOpacity>
            </View>

            {maintenanceLogs.length === 0 ? (
              <View className="items-center justify-center py-20">
                <View className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full items-center justify-center mb-4">
                  <MaterialCommunityIcons name="tools" size={40} color="#64748b" />
                </View>
                <Text className="text-slate-400 dark:text-slate-500 font-bold text-center">No maintenance logs found</Text>
                <Text className="text-slate-300 dark:text-slate-600 text-xs text-center mt-1">Reported issues will appear here</Text>
              </View>
            ) : (
              maintenanceLogs.map((log) => (
                <View key={log.id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] p-5 mb-4 shadow-sm shadow-slate-100 dark:shadow-none">
                  <View className="flex-row justify-between items-start mb-4">
                    <View className="flex-1">
                      <View className="flex-row items-center mb-1">
                        <View className="bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md mr-2">
                          <Text className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase">{log.status}</Text>
                        </View>
                        <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold">
                          {formatDate(log.created_at)}
                        </Text>
                      </View>
                      <Text className="text-slate-900 dark:text-white font-black text-base" numberOfLines={2}>
                        {log.issue_description}
                      </Text>
                    </View>
                    <Text className="text-indigo-600 dark:text-indigo-400 font-black text-lg">₹{log.amount}</Text>
                  </View>

                  <View className="flex-row items-center justify-between mt-2 pt-4 border-t border-slate-50 dark:border-slate-800">
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 items-center justify-center mr-2">
                        <Ionicons name="bus" size={16} color="#64748b" />
                      </View>
                      <Text className="text-slate-500 dark:text-slate-400 font-bold text-xs">{log.vehicle_number || 'Vehicle'}</Text>
                    </View>
                    
                    {log.bill_image_url && (
                      <TouchableOpacity 
                        className="flex-row items-center bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-xl"
                        onPress={() => setSelectedBill(getFullImageUrl(log.bill_image_url))}
                      >
                        <Ionicons name="image-outline" size={16} color="#6366f1" />
                        <Text className="text-indigo-600 dark:text-indigo-400 font-bold text-xs ml-1">View Bill</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Bill Image Modal */}
      {selectedBill && (
        <View className="absolute inset-0 bg-black/90 items-center justify-center z-50">
          <TouchableOpacity 
            onPress={() => setSelectedBill(null)}
            className="absolute top-12 right-6 w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Image 
            source={{ uri: selectedBill }} 
            className="w-full h-3/4" 
            resizeMode="contain" 
          />
        </View>
      )}
    </View>
  );
}
