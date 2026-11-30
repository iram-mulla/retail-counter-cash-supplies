import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MARKET_CONFIG } from '../../constants/market';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { ApiError } from '../../services/api/client';
import { enquiryService } from '../../services/enquiries/enquiryService';
import { productService } from '../../services/products/productService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Enquiry, Product } from '../../types';
import {
  isValidEmail,
  isValidGSTIN,
  isValidIndianPinCode,
  isValidIndianState,
  isValidPhone,
} from '../../utils/validators';
import { FormField } from '../common/FormField';
import { PrimaryButton } from '../common/PrimaryButton';
import { StatePickerField } from '../common/StatePickerModal';

const BULK_PRESETS = [10, 50, 100, 500];

export function EnquiryForm({
  initialProductId,
  initialProductName,
  onViewMyEnquiries,
}: {
  initialProductId?: string;
  initialProductName?: string;
  onViewMyEnquiries?: () => void;
}) {
  const { user } = useAuth();
  const { isOffline } = useNetwork();

  const [products, setProducts] = useState<Product[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState(initialProductId || '');
  const [selectedProductName, setSelectedProductName] = useState(initialProductName || '');

  const [customerName, setCustomerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [requiredQuantity, setRequiredQuantity] = useState('50');
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<Enquiry | null>(null);

  useEffect(() => {
    setSelectedProductId(initialProductId || '');
    setSelectedProductName(initialProductName || '');
  }, [initialProductId, initialProductName]);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.name || '');
      setBusinessName((v) => v || user.companyName || '');
      setEmail((v) => v || user.email || '');
      setPhone((v) => v || user.phone || '');
      setState((v) => v || user.state || '');
      setCity((v) => v || user.city || '');
      setPostalCode((v) => v || user.postalCode || '');
      setBusinessAddress((v) => v || user.businessAddress || '');
      setGstin((v) => v || user.gstin || '');
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    productService
      .list({ limit: 50 }, controller.signal)
      .then((res) => {
        setProducts(res.products || []);
        if (initialProductId && !initialProductName) {
          const match = res.products.find((p) => p._id === initialProductId);
          if (match) setSelectedProductName(match.name);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [initialProductId, initialProductName]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (customerName.trim().length < 2) next.customerName = 'Enter at least 2 characters.';
    if (businessName.trim().length < 2) next.businessName = 'Business name is required.';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!isValidPhone(phone)) next.phone = 'Enter a valid Indian mobile (+91 / 10 digits) or international number.';
    if (!isValidIndianState(state)) next.state = 'Select a state or union territory.';
    if (city.trim().length < 2) next.city = 'Enter a valid city.';
    if (!isValidIndianPinCode(postalCode)) next.postalCode = 'Enter a valid 6-digit Indian PIN code.';
    if (businessAddress.trim().length < 5) next.businessAddress = 'Enter at least 5 characters.';
    if (gstin.trim() && !isValidGSTIN(gstin)) next.gstin = 'Enter a valid 15-character GSTIN format.';
    const qty = parseInt(requiredQuantity, 10);
    if (!Number.isInteger(qty) || qty < 1) next.requiredQuantity = 'Enter a whole number >= 1.';
    if (message.trim().length < 10) next.message = 'Describe your requirement (at least 10 characters).';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    setSubmitError('');
    if (!validate()) {
      setSubmitError('Please review the highlighted fields before submitting.');
      return;
    }
    if (isOffline) {
      setSubmitError('You appear to be offline. Connect to the internet and try again.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await enquiryService.create({
        customerName: customerName.trim(),
        businessName: businessName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country: MARKET_CONFIG.countryName,
        state,
        city: city.trim(),
        postalCode: postalCode.trim(),
        businessAddress: businessAddress.trim(),
        gstin: gstin.trim() || undefined,
        productId: selectedProductId || undefined,
        productName: selectedProductName || undefined,
        requiredQuantity: parseInt(requiredQuantity, 10),
        message: message.trim(),
      });
      setSubmittedEnquiry(res.enquiry);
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
        setSubmitError('Failed to submit enquiry. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEnquiry) {
    const refId = submittedEnquiry.id || submittedEnquiry._id;
    return (
      <ScrollView contentContainerStyle={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={44} color={colors.successText} />
          </View>
          <Text style={styles.successTitle}>Enquiry Submitted</Text>
          <Text style={styles.successBody}>
            Your B2B quotation request has been saved. Our commercial desk will review your requirements and respond within 1 business day.
          </Text>

          <View style={styles.summaryBox}>
            {refId ? (
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Reference ID: </Text>
                {refId}
              </Text>
            ) : null}
            <Text style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Business: </Text>
              {submittedEnquiry.businessName}
            </Text>
            {submittedEnquiry.productName ? (
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Product: </Text>
                {submittedEnquiry.productName}
              </Text>
            ) : null}
            <Text style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Quantity: </Text>
              {submittedEnquiry.requiredQuantity} pack(s)
            </Text>
          </View>

          <View style={{ gap: spacing.md, width: '100%' }}>
            {user && onViewMyEnquiries ? (
              <PrimaryButton title="View My Enquiries" onPress={onViewMyEnquiries} />
            ) : null}
            <PrimaryButton
              title="Submit Another Enquiry"
              variant="outline"
              onPress={() => {
                setSubmittedEnquiry(null);
                setMessage('');
              }}
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.bannerCard}>
          <Text style={styles.bannerEyebrow}>B2B QUOTATION DESK · INDIA</Text>
          <Text style={styles.bannerTitle}>Request Commercial Quote</Text>
          <Text style={styles.bannerSubtitle}>
            Submit single or bulk requirements. Pricing, taxes (GST), shipping, and supplier compatibility are confirmed with your quotation.
          </Text>
        </View>

        {submitError ? (
          <View style={styles.errorAlert}>
            <Ionicons name="alert-circle" size={18} color={colors.dangerText} />
            <Text style={styles.errorAlertText}>{submitError}</Text>
          </View>
        ) : null}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Product & Quantity</Text>

          <View style={{ gap: 6 }}>
            <Text style={styles.fieldLabel}>PRODUCT (OPTIONAL FOR GENERAL ENQUIRY)</Text>
            <Pressable
              onPress={() => setPickerOpen(true)}
              style={styles.productSelector}
              accessibilityRole="button"
              accessibilityLabel="Choose a product for quotation"
            >
              <Text
                style={selectedProductName ? styles.selectedProductText : styles.placeholderText}
                numberOfLines={1}
              >
                {selectedProductName || 'General B2B enquiry (tap to select a product)'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </Pressable>
            {selectedProductId ? (
              <Pressable
                onPress={() => {
                  setSelectedProductId('');
                  setSelectedProductName('');
                }}
              >
                <Text style={styles.clearProductText}>Clear selected product</Text>
              </Pressable>
            ) : null}
          </View>

          <FormField
            label="Required Quantity (Packs)"
            required
            value={requiredQuantity}
            onChangeText={(t) => setRequiredQuantity(t.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="e.g., 50"
            error={errors.requiredQuantity}
          />

          <View style={styles.presetsRow}>
            <Text style={styles.presetsLabel}>Bulk quick-fill:</Text>
            {BULK_PRESETS.map((qty) => (
              <Pressable
                key={qty}
                onPress={() => setRequiredQuantity(String(qty))}
                style={[
                  styles.presetChip,
                  requiredQuantity === String(qty) && styles.presetChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    requiredQuantity === String(qty) && styles.presetChipTextActive,
                  ]}
                >
                  {qty}
                </Text>
              </Pressable>
            ))}
          </View>

          <FormField
            label="Requirement Details"
            required
            value={message}
            onChangeText={setMessage}
            multiline
            placeholder="Mention delivery timeline, preferred brand, pack sizes, or customization requirements..."
            error={errors.message}
          />
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Contact & Business Location</Text>

          <FormField
            label="Contact Person Name"
            required
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Full name"
            error={errors.customerName}
          />
          <FormField
            label="Company / Business Name"
            required
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="Registered business name"
            error={errors.businessName}
          />
          <FormField
            label="Business Email"
            required
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="procurement@company.in"
            error={errors.email}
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
          <StatePickerField
            value={state}
            onSelect={setState}
            error={errors.state}
          />
          <FormField
            label="City"
            required
            value={city}
            onChangeText={setCity}
            placeholder="e.g., Pune"
            error={errors.city}
          />
          <FormField
            label="Indian PIN Code"
            required
            value={postalCode}
            onChangeText={(t) => setPostalCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            placeholder="6-digit PIN (e.g., 411001)"
            error={errors.postalCode}
          />
          <FormField
            label="Business Address"
            required
            value={businessAddress}
            onChangeText={setBusinessAddress}
            multiline
            placeholder="Building, street, industrial estate / locality"
            error={errors.businessAddress}
          />
          <FormField
            label="GSTIN (Optional)"
            value={gstin}
            onChangeText={(t) => setGstin(t.toUpperCase())}
            autoCapitalize="characters"
            placeholder="15-character GSTIN"
            hint="Format validated; GST registration is not verified automatically."
            error={errors.gstin}
          />
        </View>

        <PrimaryButton
          title="Submit Quotation Enquiry"
          onPress={handleSubmit}
          loading={submitting}
          disabled={isOffline}
          leftIcon={<Ionicons name="send" size={16} color={colors.white} />}
        />
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Product</Text>
            <Pressable onPress={() => setPickerOpen(false)} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>
          <FlatList
            data={products}
            keyExtractor={(item) => item._id}
            ListHeaderComponent={
              <Pressable
                onPress={() => {
                  setSelectedProductId('');
                  setSelectedProductName('');
                  setPickerOpen(false);
                }}
                style={styles.productOption}
              >
                <Text style={[styles.productOptionTitle, { color: colors.sky600 }]}>
                  General Enquiry (No specific product)
                </Text>
              </Pressable>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setSelectedProductId(item._id);
                  setSelectedProductName(item.name);
                  setPickerOpen(false);
                }}
                style={styles.productOption}
              >
                <Text style={styles.productOptionTitle}>{item.name}</Text>
                <Text style={styles.productOptionMeta}>
                  {item.brand} · SKU {item.sku} · {item.packQuantity}
                </Text>
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.surfaceMuted }} />}
          />
        </SafeAreaView>
      </Modal>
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
  bannerCard: {
    backgroundColor: colors.navy950,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: 6,
  },
  bannerEyebrow: {
    ...typography.label,
    color: colors.sky500,
  },
  bannerTitle: {
    ...typography.h1,
    color: colors.white,
  },
  bannerSubtitle: {
    ...typography.caption,
    color: '#CBD5E1',
    lineHeight: 19,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorAlertText: {
    flex: 1,
    ...typography.caption,
    color: colors.dangerText,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  sectionHeading: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  productSelector: {
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectedProductText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  placeholderText: {
    flex: 1,
    ...typography.body,
    color: colors.textSubtle,
  },
  clearProductText: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  presetsLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: {
    backgroundColor: colors.navy900,
    borderColor: colors.navy900,
  },
  presetChipText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetChipTextActive: {
    color: colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  productOption: {
    backgroundColor: colors.white,
    padding: spacing.lg,
    gap: 4,
  },
  productOptionTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  productOptionMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  successContainer: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  successCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  successBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  summaryBox: {
    width: '100%',
    backgroundColor: colors.navy50,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 6,
  },
  summaryRow: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  summaryLabel: {
    fontWeight: '700',
    color: colors.navy900,
  },
});
