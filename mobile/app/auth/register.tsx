import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MARKET_CONFIG } from '../../constants/market';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { ApiError } from '../../services/api/client';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import {
  isValidEmail,
  isValidGSTIN,
  isValidIndianPinCode,
  isValidIndianState,
  isValidPhone,
} from '../../utils/validators';
import { FormField } from '../../components/common/FormField';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { StatePickerField } from '../../components/common/StatePickerModal';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const { isOffline } = useNetwork();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [gstin, setGstin] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (companyName.trim().length < 2) next.companyName = 'Company name must be at least 2 characters.';
    if (!isValidPhone(phone)) next.phone = 'Enter a valid Indian mobile (+91 / 10 digits) or international number.';
    if (!isValidIndianState(state)) next.state = 'Select your state or union territory.';
    if (city.trim().length < 2) next.city = 'Enter a valid city name.';
    if (!isValidIndianPinCode(postalCode)) next.postalCode = 'Enter a valid 6-digit Indian PIN code.';
    if (businessAddress.trim().length < 5) next.businessAddress = 'Enter at least 5 characters.';
    if (gstin.trim() && !isValidGSTIN(gstin)) next.gstin = 'Enter a valid 15-character GSTIN format.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    setSubmitError('');
    if (!validate()) {
      setSubmitError('Please fix the highlighted fields.');
      return;
    }
    if (isOffline) {
      setSubmitError('You are offline. Connect to the internet to create an account.');
      return;
    }

    setLoading(true);
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        companyName: companyName.trim(),
        phone: phone.trim(),
        country: MARKET_CONFIG.countryName,
        state,
        city: city.trim(),
        postalCode: postalCode.trim(),
        businessAddress: businessAddress.trim(),
        gstin: gstin.trim() || undefined,
      });
      Alert.alert(
        'Business account created',
        result.verificationEmailPreviewed
          ? 'A local mock message with a verification link was written to the backend logs; no email was delivered. You can continue using the catalogue while unverified.'
          : 'Email delivery is not configured, so verification instructions were not sent. You can still sign in.',
        [{ text: 'Continue', onPress: () => router.replace('/(tabs)/home') }]
      );
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors?.length) {
          const mapped: Record<string, string> = {};
          error.fieldErrors.forEach((fe) => {
            mapped[fe.field] = fe.message;
          });
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSubmitError(error.message);
      } else {
        setSubmitError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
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
        <View style={styles.headerBlock}>
          <Text style={styles.eyebrow}>INDIA B2B PROCUREMENT</Text>
          <Text style={styles.title}>Create Business Account</Text>
          <Text style={styles.subtitle}>
            Register as a commercial buyer to save business details and track enquiry status.
          </Text>
        </View>

        {submitError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.dangerText} />
            <Text style={styles.errorText}>{submitError}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <FormField
            label="Full Name"
            required
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            error={errors.name}
          />
          <FormField
            label="Email Address"
            required
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="buyer@company.in"
            error={errors.email}
          />
          <FormField
            label="Password"
            required
            isPassword
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            error={errors.password}
          />
          <FormField
            label="Company Name"
            required
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Registered business name"
            error={errors.companyName}
          />
          <FormField
            label="Mobile Number"
            required
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+91 98765 43210"
            error={errors.phone}
          />
          <StatePickerField value={state} onSelect={setState} error={errors.state} />
          <FormField
            label="City"
            required
            value={city}
            onChangeText={setCity}
            placeholder="e.g., Mumbai"
            error={errors.city}
          />
          <FormField
            label="Indian PIN Code"
            required
            value={postalCode}
            onChangeText={(t) => setPostalCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            placeholder="6-digit PIN"
            error={errors.postalCode}
          />
          <FormField
            label="Business Address"
            required
            value={businessAddress}
            onChangeText={setBusinessAddress}
            multiline
            placeholder="Building, street and area"
            error={errors.businessAddress}
          />
          <FormField
            label="GSTIN (Optional)"
            value={gstin}
            onChangeText={(t) => setGstin(t.toUpperCase())}
            autoCapitalize="characters"
            placeholder="15-character GSTIN"
            hint="Format validated only."
            error={errors.gstin}
          />
        </View>

        <PrimaryButton title="Create Business Account" onPress={handleRegister} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    gap: spacing.lg,
    backgroundColor: colors.background,
    paddingBottom: spacing.xxxl,
  },
  headerBlock: {
    gap: 4,
  },
  eyebrow: {
    ...typography.label,
    color: colors.sky600,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.card,
  },
});
