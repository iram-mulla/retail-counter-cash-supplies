import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme/tokens';

type Variant = 'primary' | 'accent' | 'outline' | 'danger';

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
  leftIcon,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  style?: ViewStyle;
  leftIcon?: React.ReactNode;
}) {
  const isDisabled = disabled || loading;

  const bgStyle =
    variant === 'primary'
      ? styles.primary
      : variant === 'accent'
      ? styles.accent
      : variant === 'danger'
      ? styles.danger
      : styles.outline;

  const textColor =
    variant === 'outline'
      ? colors.navy900
      : variant === 'danger'
      ? colors.dangerSolid
      : colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        bgStyle,
        isDisabled && styles.disabled,
        pressed && !isDisabled && { opacity: 0.86 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.text, { color: textColor }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primary: {
    backgroundColor: colors.navy900,
  },
  accent: {
    backgroundColor: colors.sky600,
  },
  outline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  danger: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  disabled: {
    opacity: 0.55,
  },
  text: {
    ...typography.bodyMedium,
    fontWeight: '700',
  },
});
