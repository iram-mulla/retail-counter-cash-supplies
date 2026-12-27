import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/auth/authService';
import { colors, radius, spacing, typography } from '../../theme/tokens';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token || '';
  const { refreshUser } = useAuth();
  const [actionToken] = useState(token);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(token ? '' : 'The verification link is missing.');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const verify = async () => {
    setError('');
    if (!actionToken) {
      setError('The verification link is missing.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.verifyEmail(actionToken);
      await refreshUser();
      setMessage(response.message);
      setVerified(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to verify this email address.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Email verification</Text>
        {message ? <Text accessibilityRole="alert" style={styles.success}>{message}</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!verified && actionToken ? (
          <PrimaryButton title="Verify email address" onPress={() => void verify()} loading={loading} />
        ) : null}
        {verified ? (
          <PrimaryButton title="Continue to account" onPress={() => router.replace('/(tabs)/profile')} />
        ) : (
          <PrimaryButton title="Sign in" variant="outline" onPress={() => router.replace('/auth/login')} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: { ...typography.h2, color: colors.textPrimary },
  success: { ...typography.caption, color: colors.successText },
  error: { ...typography.caption, color: colors.dangerText },
});
