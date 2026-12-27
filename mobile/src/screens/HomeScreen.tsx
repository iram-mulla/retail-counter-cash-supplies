import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { api, formatINR } from '../lib/api';
import { Category, Product } from '../types';
import { useAuth } from '../context/AuthContext';

export function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    Promise.all([
      api<{ categories: Category[] }>('/categories'),
      api<{ products: Product[] }>('/products?isFeatured=true&limit=6'),
    ]).then(([categoryData, productData]) => {
      setCategories(categoryData.categories);
      setFeatured(productData.products);
      setLoadError('');
    }).catch((error: unknown) => {
      setLoadError(error instanceof Error ? error.message : 'Could not load catalogue data.');
    }).finally(() => setLoading(false));
  }, [retryCount]);

  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#0369A1" /></View>;

  if (loadError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#0F172A', fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Could not load the catalogue</Text>
        <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 8 }}>{loadError}</Text>
        <Pressable onPress={() => setRetryCount((count) => count + 1)} style={{ marginTop: 16, padding: 12 }}>
          <Text style={{ color: '#0369A1', fontWeight: '800' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, backgroundColor: '#F8FAFC', gap: 18 }}>
      <View style={{ backgroundColor: '#06142A', borderRadius: 20, padding: 20 }}>
        <Text style={{ color: '#38BDF8', fontWeight: '800', fontSize: 12 }}>INDIA-FOCUSED B2B PROCUREMENT</Text>
        <Text style={{ color: 'white', fontSize: 28, fontWeight: '900', lineHeight: 34, marginTop: 8 }}>Retail cash-handling supplies</Text>
        <Text style={{ color: '#CBD5E1', lineHeight: 21, marginTop: 10 }}>Essential counter supplies for modern retail businesses.</Text>
        <Pressable onPress={() => navigation.navigate('Catalogue')} style={{ backgroundColor: '#38BDF8', alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, marginTop: 16 }}>
          <Text style={{ color: '#06142A', fontWeight: '800' }}>Explore catalogue</Text>
        </Pressable>
      </View>

      <View>
        <Text style={{ color: '#0F172A', fontSize: 21, fontWeight: '900', marginBottom: 10 }}>Product divisions</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {categories.map((category) => (
            <Pressable
              key={category._id}
              onPress={() => navigation.navigate('Catalogue', {
                screen: 'CatalogueList',
                params: { category: category.slug },
              })}
              style={{ width: 190, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: 'white', padding: 14 }}>
              <Text style={{ color: '#0F172A', fontWeight: '800', fontSize: 16 }}>{category.name}</Text>
              <Text numberOfLines={3} style={{ color: '#64748B', lineHeight: 19, marginTop: 6 }}>{category.description}</Text>
              <Text style={{ color: '#0369A1', fontWeight: '700', marginTop: 10 }}>{category.productCount || 0} supplies</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View>
        <Text style={{ color: '#0F172A', fontSize: 21, fontWeight: '900', marginBottom: 10 }}>{user ? `Welcome, ${user.name}` : 'Featured supplies'}</Text>
        {featured.map((product) => (
          <Pressable key={product._id} onPress={() => navigation.navigate('Catalogue', { screen: 'ProductDetail', params: { slug: product.slug } })}
            style={{ backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 14, marginBottom: 10 }}>
            <Text style={{ color: '#0369A1', fontSize: 12, fontWeight: '800' }}>{product.brand}</Text>
            <Text style={{ color: '#0F172A', fontSize: 17, fontWeight: '800', marginTop: 3 }}>{product.name}</Text>
            <Text style={{ color: '#334155', marginTop: 6, fontWeight: '700' }}>{formatINR(product.price)}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
