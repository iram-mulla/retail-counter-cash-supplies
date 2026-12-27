import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { ApiError } from '../../services/api/client';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { isValidEmail } from '../../utils/validators';
import { FormField } from '../../components/common/FormField';
import { PrimaryButton } from '../../components/common/PrimaryButton';

export default function LoginScreen() {
  const router = useRouter();
  const { login, continueAsGuest } = useAuth();
  const { isOffline } = useNetwork();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setErrorMessage('');
    const next: Record<string, string> = {};
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    if (isOffline) {
      setErrorMessage('You are offline. Connect to the internet to sign in.');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      router.replace('/(tabs)/home');
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    await continueAsGuest();
    router.replace('/(tabs)/home');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={styles.logoWrap}>
            <Ionicons name="shield-checkmark" size={28} color={colors.sky500} />
          </View>
          <Text style={styles.eyebrow}>B2B ACCOUNT ACCESS</Text>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            Sign in to pre-fill quotation enquiries and track your submitted requests.
          </Text>
        </View>

        <View style={styles.card}>
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.dangerText} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <FormField
            label="Email Address"
            required
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@company.in"
            error={fieldErrors.email}
          />

          <FormField
            label="Password"
            required
            isPassword
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            error={fieldErrors.password}
          />

          <Pressable
            onPress={() => router.push('/auth/forgot-password')}
            style={styles.forgotWrap}
            accessibilityRole="button"
          >
            <Text style={styles.forgotText}>Forgot your password?</Text>
          </Pressable>

          <PrimaryButton title="Sign In" onPress={handleLogin} loading={loading} />
        </View>

        <View style={styles.footerLinks}>
          <PrimaryButton
            title="Create a Business Account"
            variant="outline"
            onPress={() => router.push('/auth/register')}
          />
          <Pressable onPress={handleGuest} style={styles.guestButton}>
            <Text style={styles.guestButtonText}>Continue as Guest</Text>
          </Pressable>
        </View>
      </ScrollView>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.xl,
    gap: spacing.xl,
    backgroundColor: colors.background,
  },
  hero: {
    gap: 6,
  },
  logoWrap: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  eyebrow: {
    ...typography.label,
    color: colors.sky600,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.card,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    ...typography.caption,
    color: colors.dangerText,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  forgotText: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  footerLinks: {
    gap: spacing.md,
  },
  guestButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
});
