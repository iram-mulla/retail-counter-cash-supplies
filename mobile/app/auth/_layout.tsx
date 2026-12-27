import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../theme/tokens';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.navy900,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="login" options={{ title: 'Sign In' }} />
      <Stack.Screen name="register" options={{ title: 'Create Business Account' }} />
      <Stack.Screen name="forgot-password" options={{ title: 'Password Recovery' }} />
      <Stack.Screen name="reset-password" options={{ title: 'Set New Password' }} />
      <Stack.Screen name="verify-email" options={{ title: 'Verify Email' }} />
    </Stack>
  );
}
