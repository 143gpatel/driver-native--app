import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View, DeviceEventEmitter, Appearance } from 'react-native';
import 'react-native-reanimated';
import '../global.css';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { tokenStorage } from '../services/tokenStorage';
import { SocketProvider, useSocket } from '../context/SocketContext';
import { ThemeProvider as CustomThemeProvider, useTheme } from '../context/ThemeContext';

export const unstable_settings = {
  anchor: '(tabs)',
};



function GlobalSocketListener() {
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    const handleNotification = async (data: any) => {
      console.log('[Global Socket] Notification received:', data);



      // Emit a global event to refresh data on any screen listening
      DeviceEventEmitter.emit('refresh-data');
    };

    socket.on('driver:notification', handleNotification);
    socket.on('trip:update', () => DeviceEventEmitter.emit('refresh-data'));
    socket.on('attendance:update', () => DeviceEventEmitter.emit('refresh-data'));

    return () => {
      socket.off('driver:notification', handleNotification);
      socket.off('trip:update');
      socket.off('attendance:update');
    };
  }, [socket]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await tokenStorage.getToken();
        const isPublicPage = segments[0] === 'login';

        if (token && isPublicPage) {
          router.replace('/(tabs)');
          return;
        } else if (!token && !isPublicPage) {
          router.replace('/login');
          return;
        }
      } catch (e) {
        console.error('Auth check error:', e);
      }
    };

    checkAuth();
  }, [segments]);

  // Request all permissions on app start
  useEffect(() => {
    async function requestPermissions() {
      try {
        const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
        if (fgStatus === 'granted') {
          await Location.requestBackgroundPermissionsAsync();
        }
      } catch (error) {
        console.error('Error requesting permissions:', error);
      } finally {
        setIsReady(true);
      }
    }

    requestPermissions();


  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <CustomThemeProvider>
      <SocketProvider>
        <AppContent />
      </SocketProvider>
    </CustomThemeProvider>
  );
}

function AppContent() {
  const { colorScheme } = useTheme();
  console.log('[AppContent] Theme ColorScheme:', colorScheme);

  return (
    <View
      key={colorScheme} // Force re-render of tree when theme changes
      className={`flex-1 ${colorScheme === 'dark' ? 'dark' : ''}`}
      style={{ backgroundColor: colorScheme === 'dark' ? '#020617' : '#f8fafc' }}
    >
      <GlobalSocketListener />
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="login" options={{ title: 'Login', headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      </ThemeProvider>
    </View>
  );
}
