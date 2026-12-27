import React, { useState } from 'react';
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
import { useAuth } from '../context/AuthContext';

const slides = [
  {
    eyebrow: 'DISCOVER',
    title: 'Find the supplies your business needs.',
    body: 'Browse counter and cash-handling products in one focused catalogue.',
    artwork: 'catalogue',
  },
  {
    eyebrow: 'COMPARE',
    title: 'Review product details with confidence.',
    body: 'Check the listed pack and specification details. Confirm supplier information before purchase.',
    artwork: 'details',
  },
  {
    eyebrow: 'REQUEST A QUOTE',
    title: 'Start a conversation about your requirements.',
    body: 'Send a product or bulk enquiry directly to the business team.',
    artwork: 'enquiry',
  },
] as const;

type ArtworkKind = (typeof slides)[number]['artwork'];

function ProductArtwork({ kind, compact }: { kind: ArtworkKind; compact: boolean }) {
  return (
    <View style={[styles.artworkCanvas, compact && styles.artworkCanvasCompact]}>
      <View style={styles.artworkOrb} />
      <View style={[styles.phoneFrame, compact && styles.phoneFrameCompact]}>
        <View style={styles.phoneTopBar}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>R</Text>
          </View>
          <View style={styles.phoneTopCopy}>
            <Text style={styles.phoneTitle}>Business supplies</Text>
            <Text style={styles.phoneSubtitle}>India · B2B catalogue</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>●</Text>
          </View>
        </View>

        {kind === 'catalogue' ? (
          <View style={styles.artworkContent}>
            <Text style={styles.phoneSectionTitle}>Explore categories</Text>
            <View style={styles.categoryRow}>
              <View style={[styles.categoryIcon, { backgroundColor: '#DBEAFE' }]}>
                <Text style={styles.emoji}>🖊️</Text>
              </View>
              <View style={[styles.categoryIcon, { backgroundColor: '#DCFCE7' }]}>
                <Text style={styles.emoji}>〰️</Text>
              </View>
              <View style={[styles.categoryIcon, { backgroundColor: '#FEF3C7' }]}>
                <Text style={styles.emoji}>📄</Text>
              </View>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productThumbnail}>
                <Text style={styles.emoji}>📦</Text>
              </View>
              <View style={styles.productCopy}>
                <View style={styles.copyLineWide} />
                <View style={styles.copyLineShort} />
                <Text style={styles.priceText}>View product ›</Text>
              </View>
            </View>
          </View>
        ) : null}

        {kind === 'details' ? (
          <View style={styles.artworkContent}>
            <Text style={styles.phoneSectionTitle}>Product details</Text>
            <View style={styles.detailCard}>
              <View style={styles.detailHeader}>
                <View style={styles.detailIcon}>
                  <Text style={styles.emoji}>🛍️</Text>
                </View>
                <View style={styles.productCopy}>
                  <View style={styles.copyLineWide} />
                  <View style={styles.copyLineShort} />
                </View>
              </View>
              {['Pack quantity', 'Specifications', 'Availability'].map((label, index) => (
                <View key={label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{label}</Text>
                  <Text style={styles.detailValue}>{index === 0 ? 'View' : '›'}</Text>
                </View>
              ))}
            </View>
            <View style={styles.compareBadge}>
              <Text style={styles.compareBadgeText}>Supplier details need confirmation</Text>
            </View>
          </View>
        ) : null}

        {kind === 'enquiry' ? (
          <View style={styles.artworkContent}>
            <Text style={styles.phoneSectionTitle}>Request a quote</Text>
            <View style={styles.formCard}>
              <View style={styles.formLine}>
                <Text style={styles.formLabel}>PRODUCT</Text>
                <Text style={styles.formValue}>Cash-handling supplies</Text>
              </View>
              <View style={styles.formLine}>
                <Text style={styles.formLabel}>QUANTITY</Text>
                <Text style={styles.formValue}>Enter your requirement</Text>
              </View>
              <View style={[styles.formLine, styles.messageLine]}>
                <Text style={styles.formLabel}>MESSAGE</Text>
                <View style={styles.messagePlaceholder} />
              </View>
              <View style={styles.sendButton}>
                <Text style={styles.sendButtonText}>Send enquiry</Text>
                <Text style={styles.sendArrow}>→</Text>
              </View>
            </View>
          </View>
        ) : null}
      </View>
      <View style={styles.artworkAccent} />
    </View>
  );
}

export function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = React.useRef<FlatList<(typeof slides)[number]>>(null);
  const isLastSlide = activeIndex === slides.length - 1;

  const renderSlide = ({ item }: ListRenderItemInfo<(typeof slides)[number]>) => (
    <View style={[styles.slide, { width }]}>
      <ProductArtwork kind={item.artwork} compact={compact} />
      <Text style={styles.eyebrow}>{item.eyebrow}</Text>
      <Text style={[styles.title, compact && styles.titleCompact]}>{item.title}</Text>
      <Text style={styles.body}>{item.body}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerBrand}>
          <View style={styles.headerMark}>
            <Text style={styles.headerMarkText}>R</Text>
          </View>
          <Text style={styles.headerTitle}>RETAIL SUPPLIES</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip app introduction"
          onPress={completeOnboarding}
          hitSlop={12}
          style={styles.skipButton}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.eyebrow}
        renderItem={renderSlide}
        onMomentumScrollEnd={(event) => {
          setActiveIndex(Math.round(event.nativeEvent.contentOffset.x / width));
        }}
        accessibilityLabel="App introduction slides"
      />

      <View style={styles.footer}>
        <View style={styles.pagination} accessibilityLabel={`Slide ${activeIndex + 1} of ${slides.length}`}>
          {slides.map((slide, index) => (
            <View
              key={slide.eyebrow}
              style={[styles.paginationDot, index === activeIndex && styles.paginationDotActive]}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (isLastSlide) {
              void completeOnboarding();
              return;
            }
            setActiveIndex(activeIndex + 1);
            // The button advances via the horizontal list's native paging.
            listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
          }}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
        >
          <Text style={styles.primaryButtonText}>{isLastSlide ? 'Get started' : 'Continue'}</Text>
          <Text style={styles.primaryButtonArrow}>{isLastSlide ? '✓' : '→'}</Text>
        </Pressable>
        <Text style={styles.footerNote}>A clearer way to explore business supply options</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  header: {
    height: 58,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerMark: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B2A4A',
  },
  headerMarkText: {
    color: '#A8D9FF',
    fontSize: 17,
    fontWeight: '900',
  },
  headerTitle: {
    color: '#17324D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.15,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  skipText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    paddingBottom: 8,
  },
  artworkCanvas: {
    height: 270,
    borderRadius: 28,
    backgroundColor: '#E8F1FB',
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  artworkCanvasCompact: {
    height: 220,
    marginBottom: 18,
  },
  artworkOrb: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#D5E6FA',
    position: 'absolute',
    top: -88,
    right: -78,
  },
  artworkAccent: {
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: '#D9E7F7',
    position: 'absolute',
    bottom: -96,
    left: -40,
  },
  phoneFrame: {
    width: 226,
    height: 228,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    padding: 13,
    borderWidth: 1,
    borderColor: '#DCE5F0',
    shadowColor: '#17324D',
    shadowOpacity: 0.13,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
    zIndex: 1,
  },
  phoneFrameCompact: {
    transform: [{ scale: 0.84 }],
  },
  phoneTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  brandMark: {
    width: 25,
    height: 25,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B2A4A',
  },
  brandMarkText: {
    color: '#A8D9FF',
    fontSize: 14,
    fontWeight: '900',
  },
  phoneTopCopy: {
    flex: 1,
  },
  phoneTitle: {
    color: '#1E293B',
    fontSize: 9,
    fontWeight: '800',
  },
  phoneSubtitle: {
    color: '#94A3B8',
    fontSize: 7,
    marginTop: 2,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0F2FE',
  },
  avatarText: {
    color: '#0284C7',
    fontSize: 10,
  },
  artworkContent: {
    flex: 1,
    paddingTop: 11,
  },
  phoneSectionTitle: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 9,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  categoryIcon: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 17,
  },
  productCard: {
    height: 66,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    gap: 9,
  },
  productThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCopy: {
    flex: 1,
    gap: 6,
  },
  copyLineWide: {
    height: 6,
    width: '85%',
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  copyLineShort: {
    height: 5,
    width: '57%',
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  priceText: {
    color: '#0284C7',
    fontSize: 8,
    fontWeight: '800',
  },
  detailCard: {
    padding: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    backgroundColor: '#FFFFFF',
  },
  detailHeader: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 7,
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 8,
  },
  detailValue: {
    color: '#0284C7',
    fontSize: 8,
    fontWeight: '800',
  },
  compareBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 7,
    backgroundColor: '#FFF7E8',
  },
  compareBadgeText: {
    color: '#9A5B00',
    fontSize: 7,
    fontWeight: '800',
  },
  formCard: {
    flex: 1,
    justifyContent: 'space-between',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    padding: 9,
  },
  formLine: {
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 6,
  },
  messageLine: {
    flex: 1,
    paddingTop: 6,
  },
  formLabel: {
    color: '#94A3B8',
    fontSize: 6,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  formValue: {
    color: '#334155',
    fontSize: 8,
    fontWeight: '600',
  },
  messagePlaceholder: {
    width: '80%',
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    marginTop: 5,
  },
  sendButton: {
    height: 28,
    borderRadius: 8,
    backgroundColor: '#0879B9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '800',
  },
  sendArrow: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  eyebrow: {
    color: '#0879B9',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.35,
    marginBottom: 9,
  },
  title: {
    color: '#14283D',
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  titleCompact: {
    fontSize: 26,
    lineHeight: 31,
  },
  body: {
    color: '#64748B',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    maxWidth: 340,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
  },
  pagination: {
    height: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginBottom: 13,
  },
  paginationDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  paginationDotActive: {
    width: 22,
    backgroundColor: '#0879B9',
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: '#0B2A4A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#0B2A4A',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  primaryButtonPressed: {
    opacity: 0.86,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  primaryButtonArrow: {
    color: '#8DD7FF',
    fontSize: 19,
    fontWeight: '700',
  },
  footerNote: {
    color: '#94A3B8',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 11,
  },
});
