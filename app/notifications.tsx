import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useNotifications } from '@/hooks/useNotifications';

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { status, requestPermissions } = useNotifications();

  const notifications = [
    {
      id: 1,
      title: 'Route Update',
      message: 'New student added to Morning Shift (Route #42B). Please check the updated map.',
      time: '10 mins ago',
      type: 'info',
      icon: 'information-circle',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      id: 2,
      title: 'Emergency Alert',
      message: 'Heavy traffic reported on MG Road. Suggesting alternative route to St. Xavier School.',
      time: '45 mins ago',
      type: 'warning',
      icon: 'warning',
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      id: 3,
      title: 'Attendance Marked',
      message: 'All students for Stop #03 (Royal Palms) have been marked present.',
      time: '2 hours ago',
      type: 'success',
      icon: 'checkmark-circle',
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      id: 4,
      title: 'Leave Request',
      message: 'Sanya Gupta (Grade 2-C) will be absent today. Parent has updated the status.',
      time: 'Yesterday',
      type: 'info',
      icon: 'person-remove',
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      id: 5,
      title: 'System Update',
      message: 'Version 2.4.0 is now live. New performance improvements and bug fixes.',
      time: 'Yesterday',
      type: 'info',
      icon: 'rocket',
      color: 'text-slate-600',
      bg: 'bg-slate-50',
    },
  ];

  return (
    <View className="flex-1 bg-slate-50">
      {/* Header */}
      <View 
        className="bg-white px-6 pb-6 pt-2 rounded-b-[40px] shadow-sm border-b border-slate-100"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className="w-10 h-10 rounded-full bg-slate-100 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text className="text-slate-900 text-xl font-black">Notifications</Text>
          <TouchableOpacity className="w-10 h-10 items-center justify-center">
            <Text className="text-indigo-600 font-bold text-xs uppercase">Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20 }}
      >
        {/* Permission Request Banner */}
        {status !== 'granted' && (
          <TouchableOpacity 
            onPress={requestPermissions}
            className="bg-indigo-600 p-5 rounded-[32px] mb-8 flex-row items-center shadow-lg shadow-indigo-200"
          >
            <View className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center mr-4">
              <Ionicons name="notifications" size={24} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-black text-base">Enable Notifications</Text>
              <Text className="text-white/80 text-xs font-medium">Don't miss important route updates.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        <View className="flex-row items-center justify-between mb-6 px-2">
          <Text className="text-slate-400 text-xs font-bold uppercase tracking-widest">Recent Updates</Text>
          <View className="bg-rose-500 px-2 py-0.5 rounded-full">
            <Text className="text-white text-[10px] font-bold">2 New</Text>
          </View>
        </View>

        {notifications.map((notif) => (
          <TouchableOpacity 
            key={notif.id}
            className="bg-white p-5 rounded-[28px] mb-4 shadow-sm border border-slate-100 flex-row"
          >
            <View className={`w-12 h-12 rounded-2xl ${notif.bg} items-center justify-center mr-4`}>
              <Ionicons name={notif.icon as any} size={24} color={notif.color.replace('text-', '#').replace('600', '500')} />
            </View>
            <View className="flex-1">
              <View className="flex-row justify-between items-start mb-1">
                <Text className="text-slate-900 font-black text-base">{notif.title}</Text>
                <Text className="text-slate-400 text-[10px] font-medium">{notif.time}</Text>
              </View>
              <Text className="text-slate-500 text-xs leading-5 font-medium">{notif.message}</Text>
            </View>
          </TouchableOpacity>
        ))}

        {/* Older Notifications Placeholder */}
        <View className="items-center py-10">
          <View className="h-[1px] w-full bg-slate-200 mb-6" />
          <Text className="text-slate-400 text-xs font-bold uppercase tracking-widest">No more notifications</Text>
        </View>
      </ScrollView>
    </View>
  );
}
