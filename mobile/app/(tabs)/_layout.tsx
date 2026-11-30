import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCompare } from '../../context/CompareContext';
import { colors } from '../../theme/tokens';

export default function TabsLayout() {
  const { compareList } = useCompare();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.navy900,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.navy900,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          headerTitle: 'Retail Cash Supplies',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={focused ? colors.navy900 : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="categories"
        options={{
          title: 'Categories',
          headerTitle: 'Product Categories',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'grid' : 'grid-outline'}
              size={size}
              color={focused ? colors.navy900 : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="compare"
        options={{
          title: 'Compare',
          headerTitle: 'Compare Supplies',
          tabBarBadge: compareList.length > 0 ? compareList.length : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.sky600, color: colors.white, fontSize: 11 },
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'git-compare' : 'git-compare-outline'}
              size={size}
              color={focused ? colors.navy900 : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="enquiry"
        options={{
          title: 'Enquiry',
          headerTitle: 'Request Quote',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'chatbox-ellipses' : 'chatbox-ellipses-outline'}
              size={size}
              color={focused ? colors.navy900 : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Account',
          headerTitle: 'Business Account',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={focused ? colors.navy900 : colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
