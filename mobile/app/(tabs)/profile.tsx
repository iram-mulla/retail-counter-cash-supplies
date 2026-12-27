import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { formatBusinessAddress, formatPhone } from '../../utils/formatters';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { authService } from '../../services/auth/authService';
import { ApiError } from '../../services/api/client';

export default function ProfileTabScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sendingVerification, setSendingVerification] = useState(false);

  const resendVerification = async () => {
    if (!user || sendingVerification) return;
    setSendingVerification(true);
    try {
      const response = await authService.requestEmailVerification(user.email);
      Alert.alert('Check your email', response.message);
    } catch (error) {
      Alert.alert(
        'Unable to send email',
        error instanceof ApiError ? error.message : 'Please try again later.'
      );
    } finally {
      setSendingVerification(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of your business account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  if (!user) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
        <View style={styles.guestHero}>
          <View style={styles.guestBadge}>
            <Ionicons name="person-outline" size={30} color={colors.sky600} />
          </View>
          <Text style={styles.guestTitle}>Browsing as Guest</Text>
          <Text style={styles.guestSubtitle}>
            Sign in or create a B2B account to auto-fill enquiries, update your company profile, and track submitted quotations.
          </Text>
          <View style={styles.guestActions}>
            <PrimaryButton title="Sign In" onPress={() => router.push('/auth/login')} />
            <PrimaryButton
              title="Create Business Account"
              variant="outline"
              onPress={() => router.push('/auth/register')}
            />
          </View>
        </View>

        <View style={styles.menuCard}>
          <MenuRow
            icon="settings-outline"
            title="Settings & App Information"
            subtitle="Connectivity, privacy policy, terms, and contacts"
            onPress={() => router.push('/settings')}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.accountCard}>
        <Text style={styles.accountEyebrow}>
          {user.role === 'admin'
            ? 'ADMINISTRATOR ACCOUNT'
            : user.emailVerified
              ? 'VERIFIED CUSTOMER ACCOUNT'
              : 'CUSTOMER ACCOUNT'}
        </Text>
        <Text style={styles.accountName}>{user.name}</Text>
        <Text style={styles.accountEmail}>{user.email}</Text>
        {user.companyName ? (
          <View style={styles.companyPill}>
            <Ionicons name="business-outline" size={14} color={colors.sky500} />
            <Text style={styles.companyPillText}>{user.companyName}</Text>
          </View>
        ) : null}
      </View>

      {user.emailVerified === false ? (
        <View style={styles.verificationCard}>
          <View style={styles.verificationHeading}>
            <Ionicons name="mail-unread-outline" size={20} color={colors.warningText} />
            <Text style={styles.verificationTitle}>Verify your email address</Text>
          </View>
          <Text style={styles.verificationBody}>
            Your account remains usable, but verify {user.email} to confirm it belongs to you.
          </Text>
          <PrimaryButton
            title={sendingVerification ? 'Sending...' : 'Resend verification email'}
            onPress={() => void resendVerification()}
            loading={sendingVerification}
            variant="outline"
          />
        </View>
      ) : null}

      <View style={styles.menuCard}>
        <MenuRow
          icon="document-text-outline"
          title="My Enquiries"
          subtitle="View submitted quote requests and status timeline"
          onPress={() => router.push('/enquiries')}
        />
        <View style={styles.divider} />
        <MenuRow
          icon="create-outline"
          title="Edit Business Profile"
          subtitle="Update company, contact phone, address, or GSTIN"
          onPress={() => router.push('/profile/edit')}
        />
        <View style={styles.divider} />
        <MenuRow
          icon="settings-outline"
          title="Settings & Information"
          subtitle="API connectivity, privacy policy, terms, and about"
          onPress={() => router.push('/settings')}
        />
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.detailsHeading}>Business Details</Text>
        <DetailLine label="Company" value={user.companyName || 'Not provided'} />
        <DetailLine label="Mobile" value={formatPhone(user.phone)} />
        <DetailLine label="Address" value={formatBusinessAddress(user)} />
        <DetailLine label="GSTIN" value={user.gstin || 'Not provided'} />
      </View>

      <PrimaryButton title="Sign Out" variant="danger" onPress={confirmLogout} />
    </ScrollView>
  );
}

function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.menuRow} accessibilityRole="button">
      <View style={styles.menuIconBox}>
        <Ionicons name={icon} size={20} color={colors.navy900} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailLine}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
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
  guestHero: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  guestBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.sky50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  guestSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  guestActions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  accountCard: {
    backgroundColor: colors.navy950,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: 6,
    ...shadows.elevated,
  },
  accountEyebrow: {
    ...typography.label,
    color: colors.sky500,
  },
  accountName: {
    ...typography.h1,
    color: colors.white,
  },
  accountEmail: {
    ...typography.body,
    color: '#CBD5E1',
  },
  verificationCard: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  verificationHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  verificationTitle: {
    ...typography.bodyMedium,
    color: colors.warningText,
  },
  verificationBody: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  companyPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.navy800,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  companyPillText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.navy50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  menuSubtitle: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.surfaceMuted,
  },
  detailsCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  detailsHeading: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  detailLine: {
    gap: 2,
  },
  detailLabel: {
    ...typography.label,
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  detailValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
});
