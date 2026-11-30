import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { CatalogueScreen } from '../screens/CatalogueScreen';
import { ProductDetailScreen } from '../screens/ProductDetailScreen';
import { EnquiryScreen } from '../screens/EnquiryScreen';
import { AccountScreen } from '../screens/AccountScreen';

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function CatalogueStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShadowVisible: false }}>
      <Stack.Screen name="CatalogueList" component={CatalogueScreen} options={{ title: 'Catalogue' }} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Product details' }} />
    </Stack.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: '#0369A1', headerShadowVisible: false }}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: () => <Text>⌂</Text> }} />
      <Tabs.Screen name="Catalogue" component={CatalogueStack} options={{ headerShown: false, tabBarIcon: () => <Text>▦</Text> }} />
      <Tabs.Screen name="Enquiry" component={EnquiryScreen} options={{ tabBarIcon: () => <Text>✉</Text> }} />
      <Tabs.Screen name="Account" component={AccountScreen} options={{ tabBarIcon: () => <Text>●</Text> }} />
    </Tabs.Navigator>
  );
}
