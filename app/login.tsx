import { Feather, FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Dimensions, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authService } from '../services/authService';
import { tokenStorage } from '../services/tokenStorage';
import { useTheme } from '../context/ThemeContext';

const BG_IMAGE = require('../assets/images/login-bg.png');
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useTheme();
  const isDark = colorScheme === 'dark';

  const handleLogin = async () => {
    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await authService.login({ username, password });

      if (data.token) {
        await tokenStorage.saveToken(data.token);
      }

      // Here you would typically store the token (e.g., using SecureStore)
      // For now, we just navigate to the tabs
      router.replace('/(tabs)');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Connection failed. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role: 'admin' | 'driver') => {
    const demoUsername = role === 'admin' ? 'demo_school' : 'demo_driver';
    setUsername(demoUsername);
    setPassword('demo123');

    // Give state a moment to update before calling handleLogin
    setTimeout(() => {
      handleLogin();
    }, 100);
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <ImageBackground
        source={BG_IMAGE}
        className="absolute inset-0 w-full h-full"
        imageStyle={{ opacity: isDark ? 0.15 : 0.3 }}
      />
      <View className="absolute inset-0 bg-white/70 dark:bg-slate-950/80" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, minHeight: SCREEN_HEIGHT }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View
            className="flex-1 justify-center items-center px-6"
            style={{
              paddingTop: insets.top + 20,
              paddingBottom: insets.bottom + 20
            }}
          >
            {/* Header Section */}
            <View className="items-center mb-8">
              <View className="w-20 h-20 rounded-3xl bg-indigo-600 items-center justify-center shadow-xl shadow-indigo-300 dark:shadow-indigo-950/50 mb-6">
                <FontAwesome5 name="bus-alt" size={42} color="#fff" />
              </View>
              <Text className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Driver Login</Text>
              <Text className="text-slate-500 dark:text-slate-400 text-base font-medium mt-1">Smart Fleet Management</Text>
            </View>

            {/* Login Card */}
            <View className="w-full max-w-[420px] bg-white/95 dark:bg-slate-900/95 rounded-[40px] p-8 shadow-2xl shadow-slate-200 dark:shadow-none border border-white dark:border-slate-800/80">
              <Text className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Welcome Back</Text>
              <Text className="text-slate-400 dark:text-slate-500 text-sm mb-8 font-medium">Please enter your details to continue</Text>

              {error ? (
                <View className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 rounded-2xl px-4 py-4 mb-6 flex-row items-center">
                  <View className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/50 items-center justify-center mr-3">
                    <Ionicons name="alert-circle" size={20} color="#e11d48" />
                  </View>
                  <Text className="text-rose-600 dark:text-rose-400 text-xs font-bold flex-1">{error}</Text>
                </View>
              ) : null}

              {/* Username Input */}
              <View className="mb-5">
                <Text className="text-slate-500 dark:text-slate-400 text-xs font-bold mb-2 ml-1 uppercase tracking-wider">Username</Text>
                <View className="flex-row items-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-1">
                  <Ionicons name="person-outline" size={20} color={isDark ? "#818cf8" : "#6366f1"} className="mr-3" />
                  <TextInput
                    className="flex-1 h-14 text-base text-slate-800 dark:text-white font-medium"
                    placeholder="Enter your username"
                    placeholderTextColor={isDark ? "#64748b" : "#cbd5e1"}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                  />
                </View>
              </View>

              {/* Password Input */}
              <View className="mb-6">
                <Text className="text-slate-500 dark:text-slate-400 text-xs font-bold mb-2 ml-1 uppercase tracking-wider">Password</Text>
                <View className="flex-row items-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-1">
                  <Feather name="lock" size={20} color={isDark ? "#818cf8" : "#6366f1"} className="mr-3" />
                  <TextInput
                    className="flex-1 h-14 text-base text-slate-800 dark:text-white font-medium"
                    placeholder="••••••••"
                    placeholderTextColor={isDark ? "#64748b" : "#cbd5e1"}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    className="p-2"
                    onPress={() => setShowPassword((v) => !v)}
                  >
                    <Feather name={showPassword ? "eye-off" : "eye"} size={20} color={isDark ? "#64748b" : "#94a3b8"} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Remember & Forgot Row */}
              <View className="flex-row justify-between items-center w-full mb-8">
                <TouchableOpacity
                  className="flex-row items-center"
                  onPress={() => setRememberMe(!rememberMe)}
                  activeOpacity={0.7}
                >
                  <View className={`w-6 h-6 rounded-lg border-2 items-center justify-center ${
                    rememberMe 
                      ? 'bg-indigo-600 border-indigo-600' 
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50'
                  }`}>
                    {rememberMe && <Ionicons name="checkmark" size={16} color="#fff" />}
                  </View>
                  <Text className="text-sm text-slate-600 dark:text-slate-300 ml-2 font-semibold">Remember me</Text>
                </TouchableOpacity>
                <TouchableOpacity>
                  <Text className="text-sm text-indigo-600 dark:text-indigo-400 font-bold">Need Help?</Text>
                </TouchableOpacity>
              </View>

              {/* Login Button */}
              <TouchableOpacity
                className={`rounded-[22px] py-4 w-full items-center mb-8 flex-row justify-center shadow-xl ${
                  loading 
                    ? 'bg-indigo-400 dark:bg-indigo-500/50' 
                    : 'bg-indigo-600 shadow-indigo-200 dark:shadow-none'
                }`}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <View className="flex-row items-center justify-center">
                    <Text className="text-white text-lg font-extrabold">Sign In</Text>
                    <Ionicons name="arrow-forward" size={24} color="#fff" style={{ marginLeft: 8 }} />
                  </View>
                )}
              </TouchableOpacity>

              {/* Demo Section */}
              <View className="flex-row w-full">
                {/* */}
              </View>
            </View>

            <View className="mt-10 items-center">
              <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">
                Authorized Access Only
              </Text>
              <View className="flex-row items-center mt-2">
                <View className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold">System Status: Operational</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
