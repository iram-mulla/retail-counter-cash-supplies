import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api, formatINR } from '../lib/api';
import { Product } from '../types';

export function ProductDetailScreen({ route, navigation }: any) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    api<{ product: Product }>(`/products/${route.params.slug}`)
      .then((data) => {
        if (active) setProduct(data.product);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Could not load this product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [route.params.slug, retryCount]);

  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#0369A1" /></View>;
  if (loadError || !product) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#0F172A', fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Product details unavailable</Text>
        <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 8 }}>{loadError || 'This product could not be found.'}</Text>
        <Pressable onPress={() => setRetryCount((count) => count + 1)} style={{ marginTop: 16, padding: 12 }}>
          <Text style={{ color: '#0369A1', fontWeight: '800' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
  const categoryName = typeof product.category === 'object' ? product.category.name : '';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, backgroundColor: '#F8FAFC', paddingBottom: 40 }}>
      {product.images?.[0] ? (
        <Image source={{ uri: product.images[0] }} style={{ width: '100%', height: 260, borderRadius: 16, backgroundColor: '#E2E8F0' }} contentFit="cover" />
      ) : (
        <View style={{ height: 220, borderRadius: 16, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 54 }}>📦</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Text style={{ color: '#0369A1', backgroundColor: '#E0F2FE', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, fontWeight: '800' }}>{product.brand}</Text>
        {categoryName ? <Text style={{ color: '#475569', paddingVertical: 5 }}>{categoryName}</Text> : null}
      </View>
      <Text style={{ color: '#0F172A', fontSize: 26, fontWeight: '900' }}>{product.name}</Text>
      <Text style={{ color: '#334155', fontSize: 18, fontWeight: '800' }}>{formatINR(product.price)}</Text>
      <Text style={{ color: '#64748B', lineHeight: 22 }}>{product.description}</Text>
      <View style={{ backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 14, gap: 9 }}>
        <Text style={{ color: '#0F172A', fontSize: 17, fontWeight: '900' }}>Product details</Text>
        <Text style={{ color: '#475569' }}>SKU: {product.sku}</Text>
        <Text style={{ color: '#475569' }}>Pack: {product.packQuantity}</Text>
        <Text style={{ color: '#475569' }}>Minimum order: {product.minOrderQuantity}</Text>
        {Object.entries(product.specifications || {}).map(([key, value]) => (
          <Text key={key} style={{ color: '#475569' }}>{key}: {value}</Text>
        ))}
      </View>
      {product.disclaimer ? <Text style={{ color: '#64748B', fontSize: 12, lineHeight: 18 }}>{product.disclaimer}</Text> : null}
      <Pressable onPress={() => navigation.getParent()?.navigate('Enquiry', { product })}
        style={{ backgroundColor: '#0369A1', borderRadius: 12, alignItems: 'center', padding: 16 }}>
        <Text style={{ color: 'white', fontSize: 16, fontWeight: '800' }}>Request a wholesale quote</Text>
      </Pressable>
    </ScrollView>
  );
}
