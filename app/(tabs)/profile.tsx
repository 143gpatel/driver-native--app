import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, ScrollView, Switch, Text, TextInput, TouchableOpacity, View, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFullImageUrl } from '../../services/api';
import { authService } from '../../services/authService';
import { tokenStorage } from '../../services/tokenStorage';
import { useTheme } from '../../context/ThemeContext';

export default function DriverProfile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const [isNotificationsEnabled, setIsNotificationsEnabled] = React.useState(true);
  const [isLocationSharing, setIsLocationSharing] = React.useState(true);
  const { theme, setTheme, colorScheme } = useTheme();

  useEffect(() => {
    fetchProfile(true);
  }, []);

  const fetchProfile = async (showGlobalLoading = false) => {
    try {
      if (showGlobalLoading) {
        setLoading(true);
      }
      const token = await tokenStorage.getToken();
      if (!token) {
        if (showGlobalLoading) setLoading(false);
        return;
      }
      const data = await authService.getProfile();
      const userData = data.user || data;
      setUser(userData);
      setEditData({
        full_name: userData.full_name || userData.name,
      });
      setImage(null);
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

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('refresh-data', () => {
      console.log('[Profile] Global refresh triggered');
      fetchProfile(false);
    });
    return () => sub.remove();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const asset = result.assets[0];

      // Check file size (2MB = 2,097,152 bytes)
      if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please select an image smaller than 2MB.');
        return;
      }

      // Optimistically update image in UI instantly
      setImage(asset.uri);

      // Automatically upload after picking
      handleDirectUpload(asset.uri);
    }
  };

  const handleDirectUpload = async (imageUri: string) => {
    try {
      setSaving(true);
      const uploadFormData = new FormData();
      const fileName = imageUri.split('/').pop();
      const match = /\.(\w+)$/.exec(fileName || '');
      const type = match ? `image/${match[1]}` : `image`;

      uploadFormData.append('file', {
        uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
        name: fileName || 'photo.jpg',
        type,
      } as any);

      uploadFormData.append('folder', 'driver-profiles');

      const uploadResponse = await fetch('https://cc.conceptgroup.org.in/api/upload', {
        method: 'POST',
        body: uploadFormData,
      });

      if (!uploadResponse.ok) throw new Error('Failed to upload image');

      const uploadData = await uploadResponse.json();
      if (uploadData.success && uploadData.data?.url) {
        const photoUrl = uploadData.data.url;
        await authService.updateProfile({ photo_url: photoUrl });
        await fetchProfile(false);
        Alert.alert('Success', 'Profile photo updated');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      Alert.alert('Error', 'Failed to upload image');
      // Revert back on error
      setImage(null);
    } finally {
      setSaving(false);
    }
  };



  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Profile Header Background */}
        <View className="bg-indigo-600 h-64 w-full absolute top-0" />

        <View style={{ paddingTop: insets.top + 20 }} className="px-6">
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity
              onPress={() => router.back()}
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text className="text-white font-black text-lg">My Profile</Text>
            <View className="w-10" />
          </View>

          {/* Profile Card */}
          <View className="bg-white dark:bg-slate-900 rounded-[40px] p-8 shadow-2xl shadow-indigo-200 dark:shadow-none items-center mt-4 border border-slate-50 dark:border-slate-800">
            <View className="relative">
              <TouchableOpacity
                onPress={pickImage}
                disabled={saving}
                className="w-32 h-32 rounded-[48px] bg-slate-100 items-center justify-center border-4 border-white shadow-lg overflow-hidden"
              >
                <Image
                  source={{
                    uri: image || getFullImageUrl(user?.photo_url)
                  }}
                  className="w-full h-full"
                />
                {saving ? (
                  <View className="absolute inset-0 bg-black/40 items-center justify-center">
                    <ActivityIndicator size="small" color="#ffffff" />
                  </View>
                ) : (
                  <View className="absolute inset-0 bg-black/10 items-center justify-center">
                    <View className="bg-white/80 p-2 rounded-full">
                      <Ionicons name="camera" size={20} color="#6366f1" />
                    </View>
                  </View>
                )}
              </TouchableOpacity>
              <View className="absolute bottom-1 right-1 w-8 h-8 bg-emerald-500 rounded-full border-4 border-white" />
            </View>

            <Text className="text-slate-900 dark:text-white text-2xl font-black mt-6">{user?.full_name || user?.name || 'John Driver'}</Text>

          </View>

          {/* Detailed Information Options */}
          <View className="mt-8">
            <Text className="text-slate-900 dark:text-white font-black text-xl mb-6 ml-2">Profile Information</Text>
            <View className="flex-row flex-wrap gap-4">
              {[
                { 
                  label: 'Personal Details', 
                  icon: 'account-details-outline', 
                  color: '#6366f1', 
                  bg: 'bg-indigo-50', 
                  route: '/personal-details' 
                },
                { 
                  label: 'Official Details', 
                  icon: 'card-account-details-outline', 
                  color: '#10b981', 
                  bg: 'bg-emerald-50', 
                  route: '/official-details' 
                },
              ].map((item, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => router.push(item.route as any)}
                  className="w-[47%] bg-white dark:bg-slate-900 p-6 rounded-[32px] shadow-sm border border-slate-100 dark:border-slate-800 items-center"
                >
                  <View className={`w-14 h-14 rounded-2xl ${item.bg} dark:bg-slate-800 items-center justify-center mb-4`}>
                    <MaterialCommunityIcons name={item.icon as any} size={28} color={item.color} />
                  </View>
                  <Text className="text-slate-800 dark:text-slate-200 font-black text-sm text-center">{item.label}</Text>
                  <View className="mt-2 flex-row items-center">
                    <Text className="text-slate-400 text-[10px] font-bold mr-1 uppercase">View Info</Text>
                    <Ionicons name="chevron-forward" size={12} color="#94a3b8" />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Personal Information - Only show when editing - NO, removed as per user request to move edit to new page */}
          {/* We only keep the Name and Photo editing on this main page */}

          {/* Settings Section */}
          <View className="mt-10">
            <Text className="text-slate-900 dark:text-white font-black text-xl mb-6 ml-2">App Settings</Text>

            <View className="bg-slate-50 dark:bg-slate-900 rounded-[32px] p-2">
              <View className="flex-row items-center justify-between p-4 px-6 border-b border-white dark:border-slate-800">
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 items-center justify-center mr-4">
                    <Ionicons name="notifications" size={20} color="#6366f1" />
                  </View>
                  <Text className="text-slate-700 dark:text-slate-300 font-bold">Push Notifications</Text>
                </View>
                <Switch
                  value={isNotificationsEnabled}
                  onValueChange={setIsNotificationsEnabled}
                  trackColor={{ false: '#e2e8f0', true: '#6366f1' }}
                />
              </View>

              <View className="flex-row items-center justify-between p-4 px-6 border-b border-white dark:border-slate-800">
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 items-center justify-center mr-4">
                    <Ionicons name="location" size={20} color="#10b981" />
                  </View>
                  <Text className="text-slate-700 dark:text-slate-300 font-bold">Live Tracking</Text>
                </View>
                <Switch
                  value={isLocationSharing}
                  onValueChange={setIsLocationSharing}
                  trackColor={{ false: '#e2e8f0', true: '#10b981' }}
                />
              </View>

              {/* Theme Selection */}
              <View className="p-4 px-6">
                <View className="flex-row items-center mb-4">
                  <View className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 items-center justify-center mr-4">
                    <Ionicons name={colorScheme === 'dark' ? "moon" : "sunny"} size={20} color="#f59e0b" />
                  </View>
                  <Text className="text-slate-700 dark:text-slate-300 font-bold">App Theme</Text>
                </View>
                <View className="flex-row bg-white dark:bg-slate-800 rounded-2xl p-1">
                  {(['light', 'dark', 'system'] as const).map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      onPress={() => setTheme(mode)}
                      className={`flex-1 py-2 rounded-xl items-center ${theme === mode ? 'bg-indigo-600' : ''}`}
                    >
                      <Text className={`text-xs font-bold capitalize ${theme === mode ? 'text-white' : 'text-slate-500'}`}>
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>


          {/* Logout Button */}
          <TouchableOpacity
            onPress={async () => {
              await tokenStorage.removeToken();
              router.replace('/login');
            }}
            className="mt-12 bg-rose-50 dark:bg-rose-950/30 py-5 rounded-[28px] border border-rose-100 dark:border-rose-900/50 flex-row items-center justify-center"
          >
            <Ionicons name="log-out" size={20} color="#f43f5e" />
            <Text className="text-rose-600 dark:text-rose-400 font-black text-base ml-2 uppercase tracking-widest">Logout Account</Text>
          </TouchableOpacity>

          <Text className="text-slate-300 text-center mt-8 text-xs font-bold uppercase tracking-widest">Version 2.4.0 (Stable)</Text>
        </View>
      </ScrollView>
    </View>
  );
}
