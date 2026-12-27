import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Product } from '../types';

export function EnquiryScreen({ route }: any) {
  const { user } = useAuth();
  const product: Product | undefined = route.params?.product;
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({
    customerName: '', businessName: '', email: '', phone: '', country: 'India',
    state: '', city: '', postalCode: '', businessAddress: '', gstin: '',
    requiredQuantity: '1', message: '',
  });

  useEffect(() => {
    if (user) setValues((current) => ({
      ...current,
      customerName: user.name || '',
      businessName: user.companyName || '',
      email: user.email || '',
      phone: user.phone || '',
      state: user.state || '',
      city: user.city || '',
      postalCode: user.postalCode || '',
      businessAddress: user.businessAddress || '',
      gstin: user.gstin || '',
    }));
  }, [user]);

  const set = (key: keyof typeof values, value: string) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setBusy(true);
    try {
      await api('/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          requiredQuantity: Number(values.requiredQuantity),
          productId: product?._id,
          productName: product?.name,
        }),
      });
      Alert.alert('Enquiry sent', 'Our team has received your quotation request.');
    } catch (error: any) {
      Alert.alert('Could not send enquiry', error.message);
    } finally {
      setBusy(false);
    }
  };

  const fields: Array<[keyof typeof values, string]> = [
    ['customerName', 'Customer name'], ['businessName', 'Business name'], ['email', 'Email'],
    ['phone', 'Mobile number'], ['country', 'Country'], ['state', 'State'], ['city', 'City'],
    ['postalCode', 'Postal PIN'], ['businessAddress', 'Business address'], ['gstin', 'GSTIN (optional)'],
    ['requiredQuantity', 'Required quantity'], ['message', 'Requirement details'],
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10, backgroundColor: '#F8FAFC', paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: '#0F172A', fontSize: 25, fontWeight: '900' }}>Request commercial quote</Text>
      {product ? <Text style={{ color: '#0369A1', fontWeight: '800', marginBottom: 4 }}>For: {product.name}</Text> : null}
      {fields.map(([key, placeholder]) => (
        <TextInput key={key} value={values[key]} onChangeText={(value) => set(key, value)}
          placeholder={placeholder} multiline={key === 'message' || key === 'businessAddress'}
          keyboardType={key === 'email' ? 'email-address' : key === 'phone' || key === 'postalCode' || key === 'requiredQuantity' ? 'phone-pad' : 'default'}
          style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, minHeight: key === 'message' || key === 'businessAddress' ? 80 : 48, padding: 14 }} />
      ))}
      <Pressable disabled={busy} onPress={submit} style={{ backgroundColor: '#0369A1', borderRadius: 12, alignItems: 'center', padding: 16, marginTop: 4 }}>
        <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>{busy ? 'Sending...' : 'Send enquiry'}</Text>
      </Pressable>
    </ScrollView>
  );
}
