// @ts-nocheck
import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Card from '../../src/components/Card';
import Loader from '../../src/components/Loader';
import { getStockOverview, getSalesOrders, getExpenses, getEmployees } from '../../src/api/client';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const { data: stockData } = useQuery({
    queryKey: ['stockOverview'],
    queryFn: () => getStockOverview().then(r => r.data || r).catch(() => ({})),
  });

  const { data: salesOrders = [] } = useQuery({
    queryKey: ['sales', 'all'],
    queryFn: () => getSalesOrders().then(r => r.data.orders || r.data || []).catch(() => []),
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => getExpenses().then(r => r.data.items || r.data || []).catch(() => []),
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: () => getEmployees().then(r => r.data).catch(() => []),
  });

  // Derived KPIs
  const safeSales = Array.isArray(salesOrders) ? salesOrders : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];

  const totalSales = safeSales.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
  const totalExpenses = safeExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const pendingOrders = (safeSales || []).filter(o => o.status === 'pending').length;
  const lowStock = stockData?.lowStock ?? stockData?.lowStockCount ?? 0;
  const outOfStock = stockData?.outOfStock ?? stockData?.outOfStockCount ?? 0;
  const totalEmployees = safeEmployees.length;

  const METRICS = [
    { label: 'Total Sales', value: `Rs. ${totalSales.toLocaleString()}`, icon: '↗', accentBg: '#0ea5e9', note: `${safeSales.length} orders total` },
    { label: 'Total Expenses', value: `Rs. ${totalExpenses.toLocaleString()}`, icon: '📋', accentBg: '#f43f5e', note: `${safeExpenses.length} records` },
    { label: 'Pending Orders', value: String(pendingOrders), icon: '⏳', accentBg: '#f59e0b', note: 'Awaiting confirmation' },
    { label: 'Team Size', value: String(totalEmployees), icon: '👥', accentBg: '#10b981', note: 'Active employees' },
  ];

  const QUICK_LINKS = [
    { label: '🛒 POS', route: '/(tabs)/pos', color: '#7c3aed' },
    { label: '📊 Sales', route: '/(tabs)/sales', color: '#0284c7' },
    { label: '📦 Inventory', route: '/(tabs)/inventory', color: '#059669' },
    { label: '🛍️ Purchases', route: '/(tabs)/purchases', color: '#1d4ed8' },
    { label: '👥 Employees', route: '/(tabs)/employees', color: '#0891b2' },
    { label: '💰 Expenses', route: '/(tabs)/expenses', color: '#e11d48' },
  ];

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', onPress: logout, style: 'destructive' },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <Card style={styles.heroBox}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroTag}>Unified System Snapshot</Text>
              <Text style={styles.heroTitle}>Central Command</Text>
              <Text style={styles.heroSub}>
                Welcome back, {user?.name || user?.email?.split('@')[0] || 'Admin'} 👋
              </Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statGrid}>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatTitle}>LOW STOCK</Text>
              <Text style={[styles.miniStatValue, lowStock > 0 && styles.warnVal]}>{lowStock}</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatTitle}>OUT OF STOCK</Text>
              <Text style={[styles.miniStatValue, outOfStock > 0 && styles.dangerVal]}>{outOfStock}</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatTitle}>ORDERS</Text>
              <Text style={styles.miniStatValue}>{safeSales.length}</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatTitle}>PENDING</Text>
              <Text style={[styles.miniStatValue, pendingOrders > 0 && styles.warnVal]}>{pendingOrders}</Text>
            </View>
          </View>
        </Card>

        {/* KPI Grid */}
        <View style={styles.metricsGrid}>
          {METRICS.map((item, idx) => (
            <Card key={idx} style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <View style={styles.metricLabels}>
                  <Text style={styles.metricTitle}>{item.label}</Text>
                  <Text style={styles.metricValue}>{item.value}</Text>
                  <Text style={styles.metricNote}>{item.note}</Text>
                </View>
                <View style={[styles.metricIconBox, { backgroundColor: item.accentBg }]}>
                  <Text style={styles.metricIcon}>{item.icon}</Text>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Quick Links */}
        <Card style={styles.quickCard}>
          <Text style={styles.sectionTag}>Quick Access</Text>
          <Text style={styles.sectionTitle}>Jump to module</Text>
          <View style={styles.linksGrid}>
            {QUICK_LINKS.map((link, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.linkBtn, { backgroundColor: link.color }]}
                onPress={() => router.push(link.route)}
                activeOpacity={0.8}
              >
                <Text style={styles.linkBtnText}>{link.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Recent Sales */}
        {safeSales.length > 0 && (
          <Card style={styles.activityBox}>
            <Text style={styles.sectionTag}>Recent Activity</Text>
            <Text style={styles.sectionTitle}>Latest Sales Orders</Text>
            <View style={styles.activityList}>
              {safeSales.slice(0, 5).map((order, i) => (
                <View key={i} style={styles.actRow}>
                  <View style={[styles.actDot, {
                    backgroundColor: order.status === 'delivered' ? '#10b981' : order.status === 'cancelled' ? '#ef4444' : '#3b82f6'
                  }]} />
                  <View style={styles.actInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.actTitle}>{order.orderNumber || '#ORD'}</Text>
                      <View style={styles.actBadge}>
                        <Text style={styles.actBadgeText}>{(order.status || 'pending').toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={styles.actDetail}>
                      {order.customer?.name || 'Customer'} · Rs. {(order.totalAmount || 0).toLocaleString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { padding: 16, paddingBottom: 30 },
  heroBox: { marginBottom: 16 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 12 },
  heroTag: { color: '#0ea5e9', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 },
  heroTitle: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  heroSub: { fontSize: 13, color: '#64748b' },
  logoutBtn: { backgroundColor: '#fee2e2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  logoutText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },
  statGrid: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: '#f1f5f9', paddingTop: 14, marginTop: 4 },
  miniStat: { alignItems: 'center' },
  miniStatTitle: { fontSize: 9, color: '#64748b', fontWeight: 'bold', letterSpacing: 0.5 },
  miniStatValue: { fontSize: 18, color: '#0f172a', fontWeight: '800', marginTop: 4 },
  warnVal: { color: '#b45309' },
  dangerVal: { color: '#dc2626' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16 },
  metricCard: { width: (width - 40) / 2, marginBottom: 10 },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  metricLabels: { flex: 1 },
  metricTitle: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  metricValue: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 5, marginBottom: 3 },
  metricNote: { fontSize: 10, color: '#94a3b8' },
  metricIconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricIcon: { color: 'white', fontSize: 14 },
  quickCard: { marginBottom: 16 },
  sectionTag: { color: '#0ea5e9', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: '#0f172a', marginBottom: 14 },
  linksGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  linkBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  linkBtnText: { color: 'white', fontWeight: '700', fontSize: 13 },
  activityBox: { marginBottom: 10 },
  activityList: { borderLeftWidth: 2, borderColor: '#f1f5f9', paddingLeft: 12, marginLeft: 6 },
  actRow: { marginBottom: 14, position: 'relative' },
  actDot: { position: 'absolute', left: -19, top: 4, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: 'white' },
  actInfo: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 10 },
  actTitle: { fontSize: 14, fontWeight: 'bold', color: '#0f172a' },
  actBadge: { backgroundColor: '#e2e8f0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  actBadgeText: { fontSize: 9, fontWeight: 'bold', color: '#475569' },
  actDetail: { fontSize: 12, color: '#64748b', marginTop: 3 },
});
