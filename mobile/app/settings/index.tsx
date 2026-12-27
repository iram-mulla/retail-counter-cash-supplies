import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { APP_ENV } from '../../config/env';
import { MARKET_CONFIG } from '../../constants/market';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { productService } from '../../services/products/productService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { PrimaryButton } from '../../components/common/PrimaryButton';

type LegalDocKind = 'privacy' | 'terms' | null;

export default function SettingsScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isOffline, connectionType } = useNetwork();

  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'unavailable'>('checking');
  const [apiDetail, setApiDetail] = useState('');
  const [legalDoc, setLegalDoc] = useState<LegalDocKind>(null);

  const checkApi = useCallback(async () => {
    setApiStatus('checking');
    try {
      const health = await productService.checkHealth();
      setApiStatus(health.status === 'ok' ? 'connected' : 'unavailable');
      setApiDetail(`Database: ${health.database}`);
    } catch (error) {
      setApiStatus('unavailable');
      setApiDetail(error instanceof Error ? error.message : 'Unable to reach API');
    }
  }, []);

  useEffect(() => {
    void checkApi();
  }, [checkApi]);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Do you want to sign out from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          void logout().finally(() => router.replace('/(tabs)/profile'));
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Connectivity & API Status */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Backend & Network Status</Text>
          <Pressable onPress={() => void checkApi()} hitSlop={8}>
            <Text style={styles.refreshLink}>Check now</Text>
          </Pressable>
        </View>
        <StatusRow label="Device Network" value={isOffline ? 'Offline' : `Online (${connectionType})`} />
        <StatusRow
          label="API Server"
          value={
            apiStatus === 'checking'
              ? 'Checking...'
              : apiStatus === 'connected'
              ? 'Connected'
              : 'Unavailable'
          }
          highlight={apiStatus === 'connected' ? 'good' : apiStatus === 'unavailable' ? 'bad' : undefined}
        />
        {apiDetail ? <Text style={styles.helperText}>{apiDetail}</Text> : null}
      </View>

      {/* Company Contact Information */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Business Contact Information</Text>
        <StatusRow label="Company" value={MARKET_CONFIG.contacts.companyName} />
        <StatusRow label="Email" value={MARKET_CONFIG.contacts.email} />
        <StatusRow label="Phone" value={MARKET_CONFIG.contacts.phone} />
        <StatusRow label="Address" value={MARKET_CONFIG.contacts.address} />
        <StatusRow label="Support Hours" value={MARKET_CONFIG.contacts.supportHours} />
        <Text style={styles.helperText}>
          Placeholder business contact labels remain clearly marked until confirmed by the company administrator.
        </Text>
      </View>

      {/* Legal & About */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Legal & Application Info</Text>
        <Pressable onPress={() => setLegalDoc('privacy')} style={styles.linkRow}>
          <Ionicons name="shield-outline" size={20} color={colors.navy900} />
          <Text style={styles.linkText}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable onPress={() => setLegalDoc('terms')} style={styles.linkRow}>
          <Ionicons name="document-text-outline" size={20} color={colors.navy900} />
          <Text style={styles.linkText}>Terms & Conditions</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
        <View style={styles.divider} />
        <StatusRow label="Application" value={APP_ENV.appName} />
        <StatusRow label="Version" value={APP_ENV.appVersion} />
        <StatusRow label="Market Scope" value={`${MARKET_CONFIG.countryName} · ${MARKET_CONFIG.currency}`} />
      </View>

      {user ? (
        <PrimaryButton title="Sign Out" variant="danger" onPress={handleLogout} />
      ) : null}

      <Modal visible={legalDoc !== null} animationType="slide" onRequestClose={() => setLegalDoc(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {legalDoc === 'privacy' ? 'Privacy Policy (Provisional)' : 'Terms & Conditions (Provisional)'}
            </Text>
            <Pressable onPress={() => setLegalDoc(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {legalDoc === 'privacy' ? (
              <Text style={styles.legalBody}>
                This B2B mobile application collects account registration and commercial enquiry details (name, company name, business email, phone number, Indian business address, and optional GSTIN) solely to process wholesale product enquiries and manage your account. Authentication tokens are stored securely on-device using native encrypted storage (Expo SecureStore). Final legal policy text and data-controller details must be published by the company administrator prior to public store release.
              </Text>
            ) : (
              <Text style={styles.legalBody}>
                This application operates as a B2B product catalogue and quotation enquiry platform for Retail Counter & Cash Handling Supplies in India. Indicative INR (₹) amounts exclude applicable GST, shipping, and handling charges unless explicitly stated in an issued quotation. Supplier specifications, counterfeit-detector currency compatibility, pack quantities, and availability must be confirmed with the supplier before purchase. Final commercial terms must be confirmed by the company administrator.
              </Text>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}

function StatusRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: 'good' | 'bad';
}) {
  return (
    <View style={styles.statusRow}>
      <Text style={styles.statusLabel}>{label}</Text>
      <Text
        style={[
          styles.statusValue,
          highlight === 'good' && { color: colors.successText },
          highlight === 'bad' && { color: colors.dangerSolid },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  refreshLink: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  statusLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  statusValue: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'right',
    flex: 1,
  },
  helperText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
  },
  linkText: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.surfaceMuted,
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
  modalContent: {
    padding: spacing.xl,
  },
  legalBody: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
});
