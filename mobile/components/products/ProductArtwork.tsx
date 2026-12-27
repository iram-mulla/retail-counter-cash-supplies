import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import type { Category, ProductDataOrigin } from '../../types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const CATEGORY_ARTWORK: Record<string, IconName> = {
  'counterfeit-detector-pens': 'pencil-outline',
  'money-counting-bands': 'ellipse-outline',
  'duplicate-slip-books': 'document-text-outline',
  'tamper-evident-deposit-bags': 'bag-handle-outline',
};

export function ProductArtwork({
  category,
  dataOrigin,
  compact = false,
}: {
  category: Category | string;
  dataOrigin?: ProductDataOrigin;
  compact?: boolean;
}) {
  const categorySlug = typeof category === 'object' ? category.slug : category;
  const icon = CATEGORY_ARTWORK[categorySlug] || 'cube-outline';
  const isDemo = dataOrigin === 'demo';

  return (
    <View style={[styles.artwork, compact && styles.compact]}>
      <Ionicons name={icon} size={compact ? 27 : 56} color={colors.navy800} />
      <Text style={styles.label}>{isDemo ? 'DEMO ILLUSTRATION' : 'IMAGE PENDING'}</Text>
      {!compact ? <Text style={styles.caption}>Not a product photograph</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  artwork: {
    flex: 1,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.navy50,
  },
  compact: {
    minHeight: 0,
    width: '100%',
    height: '100%',
    borderRadius: radius.md,
    padding: spacing.xs,
    gap: 2,
  },
  label: {
    ...typography.label,
    color: colors.navy800,
    fontSize: 10,
    textAlign: 'center',
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
