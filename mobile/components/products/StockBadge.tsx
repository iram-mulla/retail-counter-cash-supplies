import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STOCK_STATUS_LABELS } from '../../constants/market';
import { colors, radius, typography } from '../../theme/tokens';
import { StockStatus } from '../../types';

const STATUS_STYLE_MAP: Record<StockStatus, { bg: string; text: string }> = {
  in_stock: { bg: colors.successBg, text: colors.successText },
  low_stock: { bg: colors.warningBg, text: colors.warningText },
  made_to_order: { bg: colors.infoBg, text: colors.infoText },
  out_of_stock: { bg: colors.dangerBg, text: colors.dangerText },
  unverified: { bg: colors.surfaceMuted, text: colors.textMuted },
};

export function StockBadge({ status }: { status: StockStatus }) {
  const palette = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.out_of_stock;
  const label = STOCK_STATUS_LABELS[status] || 'Check Availability';

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  text: {
    ...typography.label,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
