import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { CompareProvider } from '../context/CompareContext';
import { NetworkProvider } from '../context/NetworkContext';
import { StatusBanners } from '../components/common/StatusBanners';
import { colors } from '../theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <NetworkProvider>
        <AuthProvider>
          <CompareProvider>
            <StatusBar style="dark" />
            <View style={{ flex: 1, backgroundColor: colors.background }}>
              <StatusBanners />
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.white },
                  headerTintColor: colors.navy900,
                  headerShadowVisible: false,
                  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
                  contentStyle: { backgroundColor: colors.background },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="auth" options={{ headerShown: false }} />
                <Stack.Screen name="products/index" options={{ title: 'Product Catalogue' }} />
                <Stack.Screen name="products/[slug]" options={{ title: 'Product Details' }} />
                <Stack.Screen name="search/index" options={{ title: 'Search Supplies' }} />
                <Stack.Screen name="enquiries/index" options={{ title: 'My Enquiries' }} />
                <Stack.Screen name="enquiries/[id]" options={{ title: 'Enquiry Details' }} />
                <Stack.Screen name="profile/edit" options={{ title: 'Edit Business Profile' }} />
                <Stack.Screen name="settings/index" options={{ title: 'Settings & Info' }} />
              </Stack>
            </View>
          </CompareProvider>
        </AuthProvider>
      </NetworkProvider>
    </SafeAreaProvider>
  );
}
