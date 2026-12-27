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
  isValidGSTIN,
  isValidIndianPinCode,
  isValidIndianState,
  isValidPhone,
} from '../../utils/validators';
import { FormField } from '../../components/common/FormField';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { StatePickerField } from '../../components/common/StatePickerModal';
import { EmptyStateView } from '../../components/common/StateViews';

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateProfile } = useAuth();
  const { isOffline } = useNetwork();

  const [name, setName] = useState(user?.name || '');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [state, setState] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');
  const [postalCode, setPostalCode] = useState(user?.postalCode || '');
  const [businessAddress, setBusinessAddress] = useState(user?.businessAddress || '');
  const [gstin, setGstin] = useState(user?.gstin || '');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <EmptyStateView
        icon="lock-closed-outline"
        title="Sign In Required"
        message="Please sign in to edit your business profile."
        actionLabel="Sign In"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (companyName.trim().length < 2) next.companyName = 'Company name must be at least 2 characters.';
    if (!isValidPhone(phone)) next.phone = 'Enter a valid Indian mobile (+91 / 10 digits) or international number.';
    if (!isValidIndianState(state)) next.state = 'Select a valid state or union territory.';
    if (city.trim().length < 2) next.city = 'Enter a valid city name.';
    if (!isValidIndianPinCode(postalCode)) next.postalCode = 'Enter a valid 6-digit Indian PIN code.';
    if (businessAddress.trim().length < 5) next.businessAddress = 'Enter at least 5 characters.';
    if (gstin.trim() && !isValidGSTIN(gstin)) next.gstin = 'Enter a valid 15-character GSTIN format.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    setSubmitError('');
    if (!validate()) {
      setSubmitError('Please fix the highlighted fields.');
      return;
    }
    if (isOffline) {
      setSubmitError('You are offline. Connect to the internet to save changes.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        companyName: companyName.trim(),
        phone: phone.trim(),
        country: MARKET_CONFIG.countryName,
        state,
        city: city.trim(),
        postalCode: postalCode.trim(),
        businessAddress: businessAddress.trim(),
        gstin: gstin.trim(),
      });
      Alert.alert('Profile Updated', 'Your business profile has been saved.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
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
        setSubmitError('Unable to save profile changes.');
      }
    } finally {
      setSaving(false);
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
        {submitError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.dangerText} />
            <Text style={styles.errorText}>{submitError}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.emailReadOnly}>Account Email: {user.email}</Text>

          <FormField
            label="Full Name"
            required
            value={name}
            onChangeText={setName}
            error={errors.name}
          />
          <FormField
            label="Company Name"
            required
            value={companyName}
            onChangeText={setCompanyName}
            error={errors.companyName}
          />
          <FormField
            label="Mobile Number"
            required
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={errors.phone}
          />
          <StatePickerField value={state} onSelect={setState} error={errors.state} />
          <FormField label="City" required value={city} onChangeText={setCity} error={errors.city} />
          <FormField
            label="Indian PIN Code"
            required
            value={postalCode}
            onChangeText={(t) => setPostalCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            error={errors.postalCode}
          />
          <FormField
            label="Business Address"
            required
            value={businessAddress}
            onChangeText={setBusinessAddress}
            multiline
            error={errors.businessAddress}
          />
          <FormField
            label="GSTIN (Optional)"
            value={gstin}
            onChangeText={(t) => setGstin(t.toUpperCase())}
            autoCapitalize="characters"
            error={errors.gstin}
          />
        </View>

        <PrimaryButton title="Save Profile Changes" onPress={handleSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background,
    paddingBottom: spacing.xxxl,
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
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  emailReadOnly: {
    ...typography.caption,
    color: colors.textMuted,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radius.md,
  },
});
