import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FormField } from '../../components/common/FormField';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { authService } from '../../services/auth/authService';
import { ApiError } from '../../services/api/client';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token || '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setMessage('');
    setError('');
    if (!token) {
      setError('The reset link is missing. Request a new one.');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError('Use a password between 8 and 128 characters.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.resetPassword(token, password);
      setMessage(response.message);
      setPassword('');
      setConfirmation('');
    } catch (requestError) {
      setError(
        requestError instanceof ApiError ? requestError.message : 'Unable to reset the password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Choose a new password</Text>
          <Text style={styles.body}>The one-time reset link expires after 30 minutes.</Text>
          {message ? <Text accessibilityRole="alert" style={styles.success}>{message}</Text> : null}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <FormField
            label="New Password"
            required
            isPassword
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
          />
          <FormField
            label="Confirm Password"
            required
            isPassword
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder="Enter the new password again"
          />
          <PrimaryButton title="Reset password" onPress={() => void submit()} loading={loading} />
          {message ? (
            <PrimaryButton title="Return to sign in" variant="outline" onPress={() => router.replace('/auth/login')} />
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  body: { ...typography.body, color: colors.textSecondary },
  success: { ...typography.caption, color: colors.successText },
  error: { ...typography.caption, color: colors.dangerText },
});
