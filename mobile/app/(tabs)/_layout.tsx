import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 4 },
        tabBarActiveTintColor: '#4f46e5',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Dashboard', tabBarLabel: 'Home', tabBarIcon: ({ color }) => <TabIcon emoji="🏠" color={color} /> }}
      />
      <Tabs.Screen
        name="employees"
        options={{ title: 'Employees', tabBarLabel: 'Team', tabBarIcon: ({ color }) => <TabIcon emoji="👥" color={color} /> }}
      />
      <Tabs.Screen
        name="sales"
        options={{ title: 'Sales Orders', tabBarLabel: 'Sales', tabBarIcon: ({ color }) => <TabIcon emoji="📊" color={color} /> }}
      />
      <Tabs.Screen
        name="pos"
        options={{ title: 'POS Billing', tabBarLabel: 'POS', tabBarIcon: ({ color }) => <TabIcon emoji="🛒" color={color} /> }}
      />
      <Tabs.Screen
        name="inventory"
        options={{ title: 'Inventory', tabBarLabel: 'Stock', tabBarIcon: ({ color }) => <TabIcon emoji="📦" color={color} /> }}
      />
      <Tabs.Screen
        name="purchases"
        options={{ title: 'Purchases', tabBarLabel: 'Purchase', tabBarIcon: ({ color }) => <TabIcon emoji="🛍️" color={color} /> }}
      />
      <Tabs.Screen
        name="manufacture"
        options={{ title: 'Manufacturing', tabBarLabel: 'Factory', tabBarIcon: ({ color }) => <TabIcon emoji="🏭" color={color} /> }}
      />
      <Tabs.Screen
        name="expenses"
        options={{ title: 'Expenses', tabBarLabel: 'Finance', tabBarIcon: ({ color }) => <TabIcon emoji="💰" color={color} /> }}
      />
    </Tabs>
  );
}

import { Text } from 'react-native';
function TabIcon({ emoji, color }: { emoji: string; color: string }) {
  return <Text style={{ fontSize: 18 }}>{emoji}</Text>;
}
