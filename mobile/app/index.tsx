import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, typography } from '../theme/tokens';

export default function IndexScreen() {
  const { bootstrapping, hasSeenOnboarding } = useAuth();

  useEffect(() => {
    if (!bootstrapping) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [bootstrapping]);

  if (bootstrapping) {
    return (
      <View style={styles.container}>
        <View style={styles.logoCard}>
          <Ionicons name="shield-checkmark" size={42} color={colors.sky500} />
        </View>
        <Text style={styles.brandTitle}>Retail Counter &</Text>
        <Text style={styles.brandTitle}>Cash Handling Supplies</Text>
        <Text style={styles.subtitle}>India B2B Procurement Catalogue</Text>
        <ActivityIndicator size="small" color={colors.sky500} style={{ marginTop: spacing.xxl }} />
      </View>
    );
  }

  if (!hasSeenOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)/home" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy950,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  logoCard: {
    width: 84,
    height: 84,
    borderRadius: radius.xl,
    backgroundColor: colors.navy800,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: '#1E4976',
  },
  brandTitle: {
    ...typography.h1,
    color: colors.white,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.caption,
    color: '#94A3B8',
    marginTop: spacing.sm,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
