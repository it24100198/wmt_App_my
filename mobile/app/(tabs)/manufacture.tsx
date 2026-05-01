// @ts-nocheck
import { useQuery } from '@tanstack/react-query';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, FlatList } from 'react-native';
import Card from '../../src/components/Card';
import Loader from '../../src/components/Loader';
import { getManufacturingOverview } from '../../src/api/client';

const CARD_COLORS = [
  { bg: '#eff6ff', borderTop: '#3b82f6', text: '#1d4ed8' },
  { bg: '#f5f3ff', borderTop: '#8b5cf6', text: '#6d28d9' },
  { bg: '#ecfeff', borderTop: '#06b6d4', text: '#0e7490' },
  { bg: '#ecfdf5', borderTop: '#10b981', text: '#047857' },
  { bg: '#fffbeb', borderTop: '#f59e0b', text: '#b45309' },
  { bg: '#f0fdf4', borderTop: '#22c55e', text: '#15803d' },
];

export default function ManufactureScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['manufacturing'],
    queryFn: () => getManufacturingOverview().then(r => r.data).catch(() => ({ kpis: {}, recentJobs: [] }))
  });

  const kpis = data?.kpis || {};
  const recentJobs = data?.recentJobs || [];

  const cards = [
    { label: 'Total Jobs', value: kpis.totalJobs ?? 0, ...CARD_COLORS[0] },
    { label: 'Fabric / Cutting', value: kpis.fabricCutting ?? 0, ...CARD_COLORS[1] },
    { label: 'Line Assigned', value: kpis.lineAssigned ?? 0, ...CARD_COLORS[2] },
    { label: 'Washing', value: kpis.washing ?? 0, ...CARD_COLORS[3] },
    { label: 'After Wash / Packing', value: kpis.afterWashPacking ?? 0, ...CARD_COLORS[4] },
    { label: 'Warehouse', value: kpis.warehouse ?? 0, ...CARD_COLORS[5] },
  ];

  const renderJob = ({ item }) => (
    <Card style={styles.jobCard}>
      <Text style={styles.jobNumber}>{item.jobNumber}</Text>
      <View style={styles.jobInfo}>
        <Text style={styles.jobProduct}>{item.productId?.name}</Text>
        <Text style={styles.jobStatus}>{item.status}</Text>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 15 }}>
        <Text style={styles.title}>Manufacturing Overview</Text>
        <Text style={styles.subtitle}>Track production stages and jobs.</Text>

        <View style={styles.grid}>
          {cards.map((c) => (
            <View key={c.label} style={[styles.kpiCard, { backgroundColor: c.bg, borderTopColor: c.borderTop }]}>
              <Text style={styles.kpiLabel}>{c.label}</Text>
              <Text style={[styles.kpiValue, { color: c.text }]}>{c.value}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Recent Jobs</Text>
        {isLoading ? (
          <Loader message="Loading manufacturing data..." />
        ) : recentJobs.length === 0 ? (
          <Text style={styles.empty}>No recent jobs found.</Text>
        ) : (
          <FlatList
            data={recentJobs}
            keyExtractor={(j) => j._id || Math.random().toString()}
            renderItem={renderJob}
            scrollEnabled={false}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 13, color: '#64748b', marginBottom: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 20 },
  kpiCard: { width: '48%', padding: 15, borderRadius: 10, borderTopWidth: 4, marginBottom: 10 },
  kpiLabel: { fontSize: 12, color: '#475569', fontWeight: '500' },
  kpiValue: { fontSize: 20, fontWeight: 'bold', marginTop: 5 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 10 },
  jobCard: { marginBottom: 10 },
  jobNumber: { fontSize: 16, fontWeight: 'bold', color: '#3b82f6', marginBottom: 5 },
  jobInfo: { flexDirection: 'row', justifyContent: 'space-between' },
  jobProduct: { fontSize: 14, color: '#475569' },
  jobStatus: { fontSize: 12, fontWeight: 'bold', color: '#10b981', backgroundColor: '#dcfce7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  empty: { color: '#64748b', fontStyle: 'italic' }
});
