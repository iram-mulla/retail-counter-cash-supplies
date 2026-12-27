import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export function AccountScreen() {
  const { user, logout } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC', padding: 16, gap: 14 }}>
      <View style={{ backgroundColor: '#06142A', borderRadius: 18, padding: 18 }}>
        <Text style={{ color: '#38BDF8', fontSize: 12, fontWeight: '800' }}>BUSINESS ACCOUNT</Text>
        <Text style={{ color: 'white', fontSize: 24, fontWeight: '900', marginTop: 5 }}>{user?.name}</Text>
        <Text style={{ color: '#CBD5E1', marginTop: 5 }}>{user?.email}</Text>
      </View>
      <View style={{ backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 16, gap: 8 }}>
        <Text style={{ color: '#0F172A', fontSize: 17, fontWeight: '900' }}>Business profile</Text>
        <Text style={{ color: '#475569' }}>{user?.companyName || 'Company not set'}</Text>
        <Text style={{ color: '#475569' }}>{user?.phone || 'Phone not set'}</Text>
        <Text style={{ color: '#475569' }}>{[user?.city, user?.state, user?.postalCode].filter(Boolean).join(', ') || 'Location not set'}</Text>
      </View>
      <Pressable onPress={logout} style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 12, alignItems: 'center', padding: 15 }}>
        <Text style={{ color: '#DC2626', fontWeight: '800' }}>Sign out</Text>
      </Pressable>
    </View>
  );
}
