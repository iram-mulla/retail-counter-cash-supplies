import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ENQUIRY_STATUS_LABELS } from '../../constants/market';
import { useAuth } from '../../context/AuthContext';
import { enquiryService } from '../../services/enquiries/enquiryService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Enquiry } from '../../types';
import { formatBusinessAddress, formatIndianDateTime, formatPhone } from '../../utils/formatters';
import { EmptyStateView, ErrorStateView, LoadingView } from '../../components/common/StateViews';

export default function EnquiryDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDetail = useCallback(async () => {
    if (!id || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await enquiryService.getMineById(String(id));
      setEnquiry(res.enquiry);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to load enquiry details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (!user) {
    return (
      <EmptyStateView
        icon="lock-closed-outline"
        title="Sign In Required"
        message="Sign in to view the details of your quotation enquiry."
        actionLabel="Sign In"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  if (loading) return <LoadingView message="Loading enquiry details..." />;
  if (errorMessage || !enquiry) {
    return (
      <ErrorStateView
        title="Enquiry Unavailable"
        message={errorMessage || 'Enquiry record could not be found.'}
        onRetry={() => void loadDetail()}
      />
    );
  }

  const history = enquiry.history || [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>CURRENT STATUS</Text>
        <Text style={styles.statusHeading}>
          {ENQUIRY_STATUS_LABELS[enquiry.status] || enquiry.status}
        </Text>
        <Text style={styles.submittedAt}>
          Submitted on {formatIndianDateTime(enquiry.createdAt)} (IST)
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Requirement Summary</Text>
        <InfoRow label="Product" value={enquiry.productName || 'General Commercial Enquiry'} />
        <InfoRow label="Quantity" value={`${enquiry.requiredQuantity} pack(s)`} />
        <InfoRow label="Message" value={enquiry.message || '—'} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Business & Contact Details</Text>
        <InfoRow label="Contact Person" value={enquiry.customerName} />
        <InfoRow label="Business Name" value={enquiry.businessName} />
        <InfoRow label="Email" value={enquiry.email || '—'} />
        <InfoRow label="Phone" value={formatPhone(enquiry.phone)} />
        <InfoRow label="Address" value={formatBusinessAddress(enquiry)} />
        {enquiry.gstin ? <InfoRow label="GSTIN" value={enquiry.gstin} /> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status History</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyHistory}>Initial enquiry recorded.</Text>
        ) : (
          history.map((item, idx) => (
            <View key={`${item.status}-${idx}`} style={styles.timelineRow}>
              <View style={styles.timelineDot}>
                <Ionicons name="ellipse" size={10} color={colors.sky600} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.timelineStatus}>
                  {ENQUIRY_STATUS_LABELS[item.status] || item.status}
                </Text>
                <Text style={styles.timelineDate}>
                  {formatIndianDateTime(item.changedAt)}
                </Text>
                {item.notes ? <Text style={styles.timelineNotes}>{item.notes}</Text> : null}
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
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
  heroCard: {
    backgroundColor: colors.navy950,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: 4,
  },
  eyebrow: {
    ...typography.label,
    color: colors.sky500,
  },
  statusHeading: {
    ...typography.h1,
    color: colors.white,
  },
  submittedAt: {
    ...typography.caption,
    color: '#CBD5E1',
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
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  infoRow: {
    gap: 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    paddingBottom: spacing.sm,
  },
  infoLabel: {
    ...typography.label,
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  infoValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
  emptyHistory: {
    ...typography.caption,
    color: colors.textMuted,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  timelineDot: {
    marginTop: 4,
  },
  timelineStatus: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  timelineDate: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  timelineNotes: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
