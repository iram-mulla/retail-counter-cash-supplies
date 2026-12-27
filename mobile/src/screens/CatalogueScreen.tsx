import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { api, formatINR } from '../lib/api';
import { Product } from '../types';

export function CatalogueScreen({ navigation, route }: any) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    const category = route.params?.category ? `&category=${encodeURIComponent(route.params.category)}` : '';
    api<{ products: Product[] }>(`/products?limit=50${category}`)
      .then((data) => {
        if (active) setProducts(data.products);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Could not load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [route.params?.category, retryCount]);

  const filtered = products.filter((product) =>
    `${product.name} ${product.brand} ${product.sku}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#0369A1" /></View>;

  if (loadError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#0F172A', fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Could not load products</Text>
        <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 8 }}>{loadError}</Text>
        <Pressable onPress={() => setRetryCount((count) => count + 1)} style={{ marginTop: 16, padding: 12 }}>
          <Text style={{ color: '#0369A1', fontWeight: '800' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC', padding: 12 }}>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search products, brands or SKU"
        style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', padding: 14, marginBottom: 10 }} />
      <FlatList data={filtered} keyExtractor={(item) => item._id} contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: '#64748B', padding: 30 }}>No products found.</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => navigation.navigate('ProductDetail', { slug: item.slug })}
            style={{ backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 14 }}>
            <Text style={{ color: '#0369A1', fontSize: 12, fontWeight: '800' }}>{item.brand} · {item.sku}</Text>
            <Text style={{ color: '#0F172A', fontSize: 17, fontWeight: '800', marginTop: 4 }}>{item.name}</Text>
            <Text numberOfLines={2} style={{ color: '#64748B', marginTop: 5 }}>{item.shortDescription}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
              <Text style={{ color: '#334155', fontWeight: '800' }}>{formatINR(item.price)}</Text>
              <Text style={{ color: '#0369A1', fontWeight: '800' }}>View details ›</Text>
            </View>
          </Pressable>
        )} />
    </View>
  );
}
