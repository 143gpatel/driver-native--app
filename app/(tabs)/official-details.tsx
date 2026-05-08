import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authService } from '../../services/authService';

import { formatDate } from '../../utils/date';

export default function OfficialDetails() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await authService.getProfile();
      setUser(data.user || data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const infoItems = [
    { icon: 'card-account-details-outline', label: 'Aadhar Number', value: user?.aadhar_card_number },
    { icon: 'card-bulleted-outline', label: 'License Number', value: user?.license_number },
    { icon: 'calendar-clock-outline', label: 'License Expiry', value: formatDate(user?.license_expiry_date) },
    { icon: 'bus-side', label: 'Assigned Vehicle', value: user?.bus_label || user?.assigned_vehicle },
    { icon: 'route', label: 'Route Code', value: user?.route_code ? `Route #${user.route_code}` : '---' },
    { icon: 'map-outline', label: 'Route Name', value: user?.route_name || '---' },
  ];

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
        style={{ paddingTop: insets.top + 10 }}
        className="bg-indigo-600 px-6 pb-8 rounded-b-[40px] shadow-lg"
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text className="text-white font-black text-xl">Official Details</Text>
          <View className="w-10" />
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6 mt-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-slate-50 dark:bg-slate-900 rounded-[32px] p-4 mb-8 border border-slate-100 dark:border-slate-800">
          {infoItems.map((item, index) => (
            <View 
              key={index} 
              className={`flex-row items-center p-5 ${index !== infoItems.length - 1 ? 'border-b border-slate-100 dark:border-slate-800' : ''}`}
            >
              <View className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 items-center justify-center mr-4 shadow-sm">
                <MaterialCommunityIcons name={item.icon as any} size={24} color="#6366f1" />
              </View>
              <View className="flex-1">
                <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">{item.label}</Text>
                <Text className="text-slate-700 dark:text-slate-200 font-black text-base">{item.value || '---'}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className="bg-emerald-50 dark:bg-emerald-950/30 p-6 rounded-[32px] border border-emerald-100 dark:border-emerald-900/50 mb-10">
          <View className="flex-row items-center mb-4">
            <Ionicons name="shield-checkmark" size={24} color="#10b981" />
            <Text className="text-emerald-900 dark:text-emerald-300 font-bold ml-2">Official Verification</Text>
          </View>
          <Text className="text-emerald-700 dark:text-emerald-400 text-sm leading-6">
            These details are verified by the school administration department. Any changes to official documents must be submitted to the HR or Transport office for manual verification.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
