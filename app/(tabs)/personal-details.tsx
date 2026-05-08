import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authService } from '../../services/authService';

export default function PersonalDetails() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState<any>({});

  useEffect(() => {
    fetchProfile(true);
  }, []);

  const fetchProfile = async (showGlobalLoading = false) => {
    try {
      if (showGlobalLoading) {
        setLoading(true);
      }
      const data = await authService.getProfile();
      const userData = data.user || data;
      setUser(userData);
      setEditData({
        full_name: userData.full_name || userData.name,
        phone: userData.phone,
        email: userData.email,
        address: userData.address,
        blood_group: userData.blood_group,
        emergency_contact: userData.emergency_contact,
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await authService.updateProfile({
        ...editData,
      });
      DeviceEventEmitter.emit('refresh-data');
      await fetchProfile(false);
      setIsEditing(false);
      Alert.alert('Success', 'Personal details updated successfully');
    } catch (error) {
      console.error('Failed to update profile:', error);
      Alert.alert('Error', 'Failed to update details');
    } finally {
      setSaving(false);
    }
  };

  const infoItems = [
    { icon: 'account-outline', label: 'Full Name', value: user?.full_name || user?.name, key: 'full_name' },
    { icon: 'phone-outline', label: 'Phone Number', value: user?.phone, key: 'phone' },
    { icon: 'email-outline', label: 'Email Address', value: user?.email, key: 'email' },
    { icon: 'map-marker-outline', label: 'Address', value: user?.address, key: 'address' },
    { icon: 'water-outline', label: 'Blood Group', value: user?.blood_group, key: 'blood_group' },
    { icon: 'phone-alert-outline', label: 'Emergency Contact', value: user?.emergency_contact, key: 'emergency_contact' },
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
          <Text className="text-white font-black text-xl">Personal Details</Text>
          <TouchableOpacity
            onPress={isEditing ? handleSave : () => setIsEditing(true)}
            disabled={saving}
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name={isEditing ? "checkmark" : "pencil"} size={20} color="#fff" />
            )}
          </TouchableOpacity>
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
                {isEditing ? (
                  <TextInput
                    className="text-slate-700 dark:text-slate-200 font-black text-base p-0"
                    value={editData[item.key]}
                    onChangeText={(text) => setEditData({ ...editData, [item.key]: text })}
                    placeholder={`Enter ${item.label}`}
                    placeholderTextColor="#94a3b8"
                  />
                ) : (
                  <Text className="text-slate-700 dark:text-slate-200 font-black text-base">{item.value || '---'}</Text>
                )}
              </View>
            </View>
          ))}
        </View>

        {isEditing && (
          <TouchableOpacity
            onPress={() => setIsEditing(false)}
            className="mb-6 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800 items-center"
          >
            <Text className="text-slate-500 font-bold uppercase tracking-widest">Cancel Editing</Text>
          </TouchableOpacity>
        )}

        <View className="bg-indigo-50 dark:bg-indigo-950/30 p-6 rounded-[32px] border border-indigo-100 dark:border-indigo-900/50 mb-10">
          <View className="flex-row items-center mb-4">
            <Ionicons name="information-circle" size={24} color="#6366f1" />
            <Text className="text-indigo-900 dark:text-indigo-300 font-bold ml-2">Data Privacy</Text>
          </View>
          <Text className="text-indigo-700 dark:text-indigo-400 text-sm leading-6">
            Your personal information is securely stored and only used for transportation management purposes. If you need to update any information, please contact the school administration.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
