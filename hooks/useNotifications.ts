import * as Notifications from 'expo-notifications';
import { useState, useEffect } from 'react';
import { Platform } from 'react-native';

export function useNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<Notifications.PermissionStatus | null>(null);

  async function requestPermissions() {
    if (Platform.OS === 'web') return;

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    setStatus(finalStatus);

    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return;
    }

    // This is where you would get the token if you have a project ID
    // const token = (await Notifications.getExpoPushTokenAsync()).data;
    // setExpoPushToken(token);
  }

  useEffect(() => {
    requestPermissions();
  }, []);

  return { expoPushToken, status, requestPermissions };
}
