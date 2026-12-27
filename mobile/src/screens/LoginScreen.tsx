import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export function LoginScreen({ navigation }: any) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try { await login(email.trim(), password); }
    catch (error: any) { Alert.alert('Sign in failed', error.message); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 24, backgroundColor: '#F8FAFC', flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: '#0369A1', fontSize: 13, fontWeight: '800', marginBottom: 8 }}>WELCOME BACK</Text>
      <Text style={{ color: '#0F172A', fontSize: 30, fontWeight: '900', marginBottom: 28 }}>Sign in to your account</Text>
      <View style={{ gap: 12 }}>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" style={styles.input} />
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" style={styles.input} />
        <Pressable disabled={busy} onPress={submit} style={[styles.button, busy && { opacity: 0.6 }]}>
          <Text style={styles.buttonText}>{busy ? 'Signing in...' : 'Sign in'}</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Register')} style={{ alignItems: 'center', padding: 12 }}>
          <Text style={{ color: '#0369A1', fontWeight: '700' }}>Create a business account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = {
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, color: '#0F172A' },
  button: { backgroundColor: '#0369A1', borderRadius: 12, alignItems: 'center', paddingVertical: 16, marginTop: 4 },
  buttonText: { color: 'white', fontWeight: '800', fontSize: 16 },
} as const;
