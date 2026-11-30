import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetwork } from '../../context/NetworkContext';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../theme/tokens';

export function StatusBanners() {
  const { isOffline, refreshNetwork } = useNetwork();
  const { sessionNotice, clearSessionNotice } = useAuth();

  if (!isOffline && !sessionNotice) return null;

  return (
    <View>
      {isOffline ? (
        <View style={styles.offlineBanner} accessibilityLiveRegion="polite">
          <Ionicons name="cloud-offline-outline" size={18} color={colors.warningText} />
          <Text style={styles.offlineText}>
            No internet connection. Some live catalogue data may be unavailable.
          </Text>
          <Pressable
            onPress={() => void refreshNetwork()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Retry network check"
          >
            <Text style={styles.retryLink}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {sessionNotice ? (
        <View style={styles.noticeBanner} accessibilityLiveRegion="polite">
          <Ionicons name="information-circle-outline" size={18} color={colors.infoText} />
          <Text style={styles.noticeText}>{sessionNotice}</Text>
          <Pressable
            onPress={clearSessionNotice}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notice"
          >
            <Ionicons name="close" size={18} color={colors.infoText} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.warningBorder,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  offlineText: {
    flex: 1,
    ...typography.caption,
    color: colors.warningText,
    fontWeight: '600',
  },
  retryLink: {
    ...typography.caption,
    color: colors.navy900,
    fontWeight: '800',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.infoBorder,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  noticeText: {
    flex: 1,
    ...typography.caption,
    color: colors.infoText,
    fontWeight: '600',
  },
});
