import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Switch, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { authService } from '../../services/authService';
import { tokenStorage } from '../../services/tokenStorage';

export default function DriverProfile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [isNotificationsEnabled, setIsNotificationsEnabled] = React.useState(true);
  const [isLocationSharing, setIsLocationSharing] = React.useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await authService.getProfile();
      setUser(data.user || data);
    } catch (error: any) {
      console.error('Failed to fetch profile:', error);
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        await tokenStorage.removeToken();
        router.replace('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    { icon: 'shield-check-outline', label: 'License & Documents', color: 'text-blue-500', bg: 'bg-blue-50' },
    { icon: 'bus-clock', label: 'Shift History', color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { icon: 'alert-circle-outline', label: 'Emergency Contacts', color: 'text-rose-500', bg: 'bg-rose-50' },
    { icon: 'cog-outline', label: 'Vehicle Settings', color: 'text-slate-500', bg: 'bg-slate-50' },
  ];

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <ScrollView 
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Profile Header Background */}
        <View className="bg-indigo-600 h-64 w-full absolute top-0" />
        
        <View style={{ paddingTop: insets.top + 20 }} className="px-6">
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text className="text-white font-black text-lg">My Profile</Text>
            <TouchableOpacity className="w-10 h-10 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name="pencil" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Profile Card */}
          <View className="bg-white rounded-[40px] p-8 shadow-2xl shadow-indigo-200 items-center mt-4 border border-slate-50">
            <View className="relative">
              <View className="w-32 h-32 rounded-[48px] bg-slate-100 items-center justify-center border-4 border-white shadow-lg overflow-hidden">
                <Image 
                  source={{ uri: user?.profile_image || 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=400&h=400&fit=crop' }} 
                  className="w-full h-full"
                />
              </View>
              <View className="absolute bottom-1 right-1 w-8 h-8 bg-emerald-500 rounded-full border-4 border-white" />
            </View>

            <Text className="text-slate-900 text-2xl font-black mt-6">{user?.name || user?.full_name || 'John Driver'}</Text>
            <Text className="text-slate-400 font-bold text-sm uppercase tracking-widest mt-1">
              {user?.role === 'driver' ? 'Senior Driver' : 'Staff'} • {user?.route_name || 'Route #42B'}
            </Text>
            
            <View className="flex-row gap-4 mt-8 w-full">
              <View className="flex-1 items-center py-4 bg-slate-50 rounded-3xl">
                <Text className="text-slate-900 font-black text-xl">4.9</Text>
                <Text className="text-slate-400 text-[10px] font-bold uppercase">Rating</Text>
              </View>
              <View className="flex-1 items-center py-4 bg-slate-50 rounded-3xl">
                <Text className="text-slate-900 font-black text-xl">12y</Text>
                <Text className="text-slate-400 text-[10px] font-bold uppercase">Exp</Text>
              </View>
              <View className="flex-1 items-center py-4 bg-slate-50 rounded-3xl">
                <Text className="text-slate-900 font-black text-xl">0</Text>
                <Text className="text-slate-400 text-[10px] font-bold uppercase">Incidents</Text>
              </View>
            </View>
          </View>

          {/* Settings Section */}
          <View className="mt-10">
            <Text className="text-slate-900 font-black text-xl mb-6 ml-2">App Settings</Text>
            
            <View className="bg-slate-50 rounded-[32px] p-2">
              <View className="flex-row items-center justify-between p-4 px-6 border-b border-white">
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-2xl bg-white items-center justify-center mr-4">
                    <Ionicons name="notifications" size={20} color="#6366f1" />
                  </View>
                  <Text className="text-slate-700 font-bold">Push Notifications</Text>
                </View>
                <Switch 
                  value={isNotificationsEnabled} 
                  onValueChange={setIsNotificationsEnabled}
                  trackColor={{ false: '#e2e8f0', true: '#6366f1' }}
                />
              </View>

              <View className="flex-row items-center justify-between p-4 px-6">
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-2xl bg-white items-center justify-center mr-4">
                    <Ionicons name="location" size={20} color="#10b981" />
                  </View>
                  <Text className="text-slate-700 font-bold">Live Tracking</Text>
                </View>
                <Switch 
                  value={isLocationSharing} 
                  onValueChange={setIsLocationSharing}
                  trackColor={{ false: '#e2e8f0', true: '#10b981' }}
                />
              </View>
            </View>
          </View>

          {/* Menu Items */}
          <View className="mt-10">
            <Text className="text-slate-900 font-black text-xl mb-6 ml-2">Quick Actions</Text>
            <View className="flex-row flex-wrap gap-4">
              {menuItems.map((item, index) => (
                <TouchableOpacity 
                  key={index}
                  className="w-[47%] bg-white p-5 rounded-[28px] shadow-sm border border-slate-100 items-center"
                >
                  <View className={`w-12 h-12 rounded-2xl ${item.bg} items-center justify-center mb-3`}>
                    <MaterialCommunityIcons name={item.icon as any} size={24} color={item.color.replace('text-', '#')} />
                  </View>
                  <Text className="text-slate-800 font-bold text-[13px] text-center">{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Logout Button */}
          <TouchableOpacity 
            onPress={async () => {
              await tokenStorage.removeToken();
              router.replace('/login');
            }}
            className="mt-12 bg-rose-50 py-5 rounded-[28px] border border-rose-100 flex-row items-center justify-center"
          >
            <Ionicons name="log-out" size={20} color="#f43f5e" />
            <Text className="text-rose-600 font-black text-base ml-2 uppercase tracking-widest">Logout Account</Text>
          </TouchableOpacity>

          <Text className="text-slate-300 text-center mt-8 text-xs font-bold uppercase tracking-widest">Version 2.4.0 (Stable)</Text>
        </View>
      </ScrollView>
    </View>
  );
}
