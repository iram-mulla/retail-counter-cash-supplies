import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { useAuth } from '../context/AuthContext';

export function RegisterScreen() {
  const { register } = useAuth();
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({
    name: '', email: '', password: '', companyName: '', phone: '',
    country: 'India', state: '', city: '', postalCode: '', businessAddress: '', gstin: '',
  });
  const set = (key: keyof typeof values, value: string) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setBusy(true);
    try { await register(values); }
    catch (error: any) { Alert.alert('Registration failed', error.message); }
    finally { setBusy(false); }
  };

  const fields: Array<[keyof typeof values, string]> = [
    ['name', 'Full name'], ['email', 'Email address'], ['password', 'Password'], ['companyName', 'Company name'],
    ['phone', 'Mobile number'], ['state', 'State'], ['city', 'City'], ['postalCode', 'Postal PIN'],
    ['businessAddress', 'Business address'], ['gstin', 'GSTIN (optional)'],
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 10, backgroundColor: '#F8FAFC' }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 28, fontWeight: '900', color: '#0F172A', marginBottom: 8 }}>Create business account</Text>
      {fields.map(([key, placeholder]) => (
        <TextInput key={key} value={values[key]} onChangeText={(value) => set(key, value)}
          placeholder={placeholder} secureTextEntry={key === 'password'}
          autoCapitalize={key === 'email' ? 'none' : 'words'} keyboardType={key === 'email' ? 'email-address' : key === 'phone' || key === 'postalCode' ? 'phone-pad' : 'default'}
          style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 14 }} />
      ))}
      <Pressable disabled={busy} onPress={submit} style={{ backgroundColor: '#0369A1', borderRadius: 12, alignItems: 'center', padding: 16, marginTop: 6 }}>
        <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>{busy ? 'Creating account...' : 'Create account'}</Text>
      </Pressable>
    </ScrollView>
  );
}
