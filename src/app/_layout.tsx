import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { CormorantGaramond_700Bold } from '@expo-google-fonts/cormorant-garamond/700Bold';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Lato_400Regular } from '@expo-google-fonts/lato/400Regular';
import { Lato_700Bold } from '@expo-google-fonts/lato/700Bold';
import { Playball_400Regular } from '@expo-google-fonts/playball/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { Brand } from '@/constants/brand';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_700Bold,
    Inter_600SemiBold,
    Inter_700Bold,
    Lato_400Regular,
    Lato_700Bold,
    Playball_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Brand.surface },
          animation: 'fade',
        }}>
        <Stack.Screen name="index" options={{ contentStyle: { backgroundColor: Brand.darkSurface } }} />
        <Stack.Screen name="opening" options={{ contentStyle: { backgroundColor: Brand.darkSurface } }} />
        <Stack.Screen name="catalog" />
        <Stack.Screen name="product/add" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="product/edit/[id]" />
      </Stack>
    </>
  );
}
