import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FormField } from '../../components/common/FormField';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { authService } from '../../services/auth/authService';
import { ApiError } from '../../services/api/client';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setMessage('');
    setError('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.requestPasswordReset(email);
      setMessage(response.message);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError ? requestError.message : 'Unable to request a reset link.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Reset your password</Text>
          <Text style={styles.body}>
            Enter your account email. If an account needs a reset, instructions will be sent.
          </Text>
          {message ? <Text accessibilityRole="alert" style={styles.success}>{message}</Text> : null}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <FormField
            label="Email Address"
            required
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@company.in"
          />
          <PrimaryButton title="Send reset instructions" onPress={() => void submit()} loading={loading} />
          <PrimaryButton title="Return to sign in" variant="outline" onPress={() => router.replace('/auth/login')} />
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
