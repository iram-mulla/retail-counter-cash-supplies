import React, { useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';

interface SlideItem {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
  highlights: string[];
}

const SLIDES: SlideItem[] = [
  {
    id: 'welcome',
    eyebrow: 'B2B PROCUREMENT · INDIA',
    title: 'Retail Counter & Cash Handling Supplies',
    body: 'A dedicated mobile catalogue built for Indian retailers, financial branches, hospitality teams, and cash-management operators.',
    icon: 'shield-checkmark',
    highlights: ['INR (₹) Indicative Pricing', 'Verified Catalogue Structure', 'Direct Commercial Enquiries'],
  },
  {
    id: 'categories',
    eyebrow: 'FOUR CORE DIVISIONS',
    title: 'Explore Essential Cash-Handling Supplies',
    body: 'Browse Counterfeit Note Detector Pens, Money-Counting Elastic Bands, Duplicate Credit Card Slip Books, and Tamper-Evident Deposit Bags.',
    icon: 'grid',
    highlights: ['Detector Pens', 'Counting Bands', 'Slip Books', 'Deposit Bags'],
  },
  {
    id: 'compare',
    eyebrow: 'COMPARE & REQUEST QUOTES',
    title: 'Compare Specs & Request Bulk Quotes',
    body: 'Inspect pack sizes, minimum order quantities, and technical specifications side by side, then send bulk quotation enquiries directly.',
    icon: 'git-compare',
    highlights: ['Side-by-Side Comparison', 'Bulk MOQ Support', 'Status Tracking'],
  },
  {
    id: 'start',
    eyebrow: 'GET STARTED',
    title: 'Choose How You Would Like to Begin',
    body: 'Sign in or create a B2B business account to track your enquiries, or continue as a guest to browse supplies immediately.',
    icon: 'business',
    highlights: ['Business Account', 'Guest Catalogue Access', 'Instant Quote Requests'],
  },
];

function SlideIllustration({ slide, compact }: { slide: SlideItem; compact: boolean }) {
  return (
    <View style={[styles.illustrationBox, compact && { height: 210 }]}>
      <View style={styles.orbTop} />
      <View style={styles.orbBottom} />
      <View style={styles.previewCard}>
        <View style={styles.previewBadge}>
          <Ionicons name={slide.icon} size={32} color={colors.sky600} />
        </View>
        <View style={styles.chipsWrap}>
          {slide.highlights.map((label) => (
            <View key={label} style={styles.previewChip}>
              <Ionicons name="checkmark-circle" size={14} color={colors.sky600} />
              <Text style={styles.previewChipText}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { continueAsGuest, completeOnboarding } = useAuth();
  const { width, height } = useWindowDimensions();
  const compact = height < 740;
  const listRef = useRef<FlatList<SlideItem>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLastSlide = activeIndex === SLIDES.length - 1;

  const handleGuest = async () => {
    await continueAsGuest();
    router.replace('/(tabs)/home');
  };

  const handleLogin = async () => {
    await completeOnboarding();
    router.replace('/auth/login');
  };

  const handleRegister = async () => {
    await completeOnboarding();
    router.replace('/auth/register');
  };

  const handleNext = () => {
    if (!isLastSlide) {
      const next = activeIndex + 1;
      setActiveIndex(next);
      listRef.current?.scrollToIndex({ index: next, animated: true });
    }
  };

  const renderItem = ({ item }: ListRenderItemInfo<SlideItem>) => (
    <View style={[styles.slide, { width }]}>
      <SlideIllustration slide={item} compact={compact} />
      <Text style={styles.eyebrow}>{item.eyebrow}</Text>
      <Text style={[styles.title, compact && { fontSize: 23, lineHeight: 29 }]}>{item.title}</Text>
      <Text style={styles.body}>{item.body}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Ionicons name="shield-checkmark" size={16} color={colors.sky500} />
          </View>
          <Text style={styles.brandLabel}>RETAIL CASH SUPPLIES</Text>
        </View>
        {!isLastSlide ? (
          <Pressable
            onPress={handleGuest}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding and browse as guest"
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setActiveIndex(idx);
        }}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, index) => (
            <View
              key={s.id}
              style={[styles.dot, index === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        {isLastSlide ? (
          <View style={styles.ctaGroup}>
            <Pressable
              onPress={handleLogin}
              style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.88 }]}
            >
              <Text style={styles.primaryBtnText}>Sign In to Business Account</Text>
            </Pressable>
            <View style={styles.secondaryRow}>
              <Pressable
                onPress={handleRegister}
                style={({ pressed }) => [styles.outlineBtn, { flex: 1 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={styles.outlineBtnText}>Create Account</Text>
              </Pressable>
              <Pressable
                onPress={handleGuest}
                style={({ pressed }) => [styles.ghostBtn, { flex: 1 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={styles.ghostBtnText}>Continue as Guest</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.88 }]}
          >
            <Text style={styles.primaryBtnText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.sky500} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    height: 56,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLabel: {
    ...typography.label,
    color: colors.navy900,
  },
  skipText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  slide: {
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
  },
  illustrationBox: {
    height: 250,
    borderRadius: radius.xxl,
    backgroundColor: colors.navy100,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  orbTop: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#D4E4F7',
    top: -70,
    right: -60,
  },
  orbBottom: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#DCEBFA',
    bottom: -60,
    left: -40,
  },
  previewCard: {
    width: '84%',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.elevated,
  },
  previewBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.sky50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.navy50,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  previewChipText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.navy900,
    fontWeight: '600',
  },
  eyebrow: {
    ...typography.label,
    color: colors.sky600,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.sky600,
  },
  ctaGroup: {
    gap: spacing.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.navy900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    ...shadows.card,
  },
  primaryBtnText: {
    ...typography.bodyMedium,
    color: colors.white,
    fontWeight: '700',
  },
  outlineBtn: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  outlineBtnText: {
    ...typography.caption,
    color: colors.navy900,
    fontWeight: '700',
  },
  ghostBtn: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.sky50,
    borderWidth: 1,
    borderColor: colors.sky100,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  ghostBtnText: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
});
