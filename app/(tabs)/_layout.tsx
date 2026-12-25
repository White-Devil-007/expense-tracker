import { Tabs } from 'expo-router';
import { BarChart3, Landmark, SlidersHorizontal, Wallet } from 'lucide-react-native';
import React from 'react';
import { colors } from '@/src/theme/tokens';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.indigo,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: colors.canvas,
        },
        headerShadowVisible: false,
        headerTitleStyle: {
          color: colors.indigo,
          fontSize: 18,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Track',
          headerTitle: 'Personal Ledger',
          tabBarIcon: ({ color, size }) => (
            <Wallet size={size - 2} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="savings"
        options={{
          title: 'Savings',
          headerTitle: 'Wallet Savings',
          tabBarIcon: ({ color, size }) => (
            <Landmark size={size - 2} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          headerTitle: 'Spend Insights',
          tabBarIcon: ({ color, size }) => (
            <BarChart3 size={size - 2} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerTitle: 'Budget & Backup',
          tabBarIcon: ({ color, size }) => (
            <SlidersHorizontal size={size - 2} color={color} strokeWidth={2} />
          ),
        }}
      />
    </Tabs>
  );
}
