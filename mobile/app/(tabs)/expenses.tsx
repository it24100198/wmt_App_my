// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  SafeAreaView, ScrollView, Alert, Platform
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../../src/components/Card';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Loader from '../../src/components/Loader';
import {
  getExpenses, createExpense, updateExpense, deleteExpense, getCategories
} from '../../src/api/client';

const STATUS_COLORS = {
  recorded: '#e2e8f0', pending: '#fef3c7', approved: '#dcfce7', rejected: '#fee2e2',
};
const STATUS_TEXT = {
  recorded: '#475569', pending: '#b45309', approved: '#15803d', rejected: '#b91c1c',
};

const EMPTY_FORM = {
  description: '', vendorName: '', amount: '', date: '', category: '', status: 'pending',
};

export default function ExpensesScreen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => getExpenses().then(r => r.data.items || r.data || []).catch(() => []),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['expenseCategories'],
    queryFn: () => getCategories().then(r => r.data).catch(() => []),
  });

  const saveMutation = useMutation({
    mutationFn: (data) =>
      editing ? updateExpense(editing._id, data) : createExpense(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      setShowModal(false);
      setEditing(null);
      setForm({ ...EMPTY_FORM });
    },
    onError: (err) =>
      Alert.alert('Error', err.response?.data?.message || 'Could not save expense'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteExpense(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
    onError: () => Alert.alert('Error', 'Could not delete expense'),
  });

  const handleDelete = (item) => {
    Alert.alert('Delete Expense', `Delete "${item.vendorName || 'this expense'}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item._id) },
    ]);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, date: new Date().toISOString().split('T')[0] });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      description: item.description || '',
      vendorName: item.vendorName || '',
      amount: String(item.amount || ''),
      date: item.date || '',
      category: item.category?._id || item.category || '',
      status: item.status || 'pending',
    });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.vendorName.trim()) return Alert.alert('Validation', 'Vendor name is required');
    if (!form.amount || isNaN(Number(form.amount))) return Alert.alert('Validation', 'Valid amount is required');
    saveMutation.mutate({ ...form, amount: Number(form.amount) });
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return expenses.filter(e => {
      const vendor = (e.vendorName || '').toLowerCase();
      const desc = (e.description || '').toLowerCase();
      return !q || vendor.includes(q) || desc.includes(q);
    });
  }, [expenses, search]);

  const total = filtered.reduce((sum, e) => sum + Number(e.amount), 0);

  const renderItem = ({ item }) => {
    const title = (item.description || '').split('||')[0]?.trim() || 'Expense';
    return (
      <Card style={styles.cardContainer}>
        <View style={styles.cardHeader}>
          <Text style={styles.date}>{item.date}</Text>
          <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] || '#f1f5f9' }]}>
            <Text style={{ fontSize: 10, fontWeight: 'bold', color: STATUS_TEXT[item.status] || '#475569' }}>
              {String(item.status || 'pending').toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.titleText}>{title}</Text>
        <Text style={styles.vendor}>{item.vendorName}</Text>
        <View style={styles.cardFooter}>
          <Text style={styles.amount}>Rs. {Number(item.amount).toLocaleString()}</Text>
          <View style={styles.actionRow}>
            <Button title="Edit" size="sm" variant="secondary" onPress={() => openEdit(item)} />
            <Button title="Del" size="sm" variant="danger" onPress={() => handleDelete(item)} />
          </View>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Expenses</Text>
        <Button title="+ Add" onPress={openAdd} />
      </View>

      {/* Summary */}
      <View style={styles.summaryBox}>
        <Text style={styles.summaryLabel}>Total Filtered</Text>
        <Text style={styles.summaryVal}>Rs. {total.toLocaleString()}</Text>
      </View>

      {/* Search */}
      <Input
        placeholder="Search vendor or description..."
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />

      {isLoading ? (
        <Loader message="Loading expenses..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={styles.empty}>No expenses found.</Text>}
        />
      )}

      {/* Add / Edit Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Expense' : 'New Expense'}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Vendor Name *</Text>
            <Input
              placeholder="e.g. ABC Suppliers"
              value={form.vendorName}
              onChangeText={(v) => setForm(f => ({ ...f, vendorName: v }))}
            />

            <Text style={styles.fieldLabel}>Description</Text>
            <Input
              placeholder="Brief description"
              value={form.description}
              onChangeText={(v) => setForm(f => ({ ...f, description: v }))}
            />

            <Text style={styles.fieldLabel}>Amount (Rs.) *</Text>
            <Input
              placeholder="0.00"
              value={form.amount}
              onChangeText={(v) => setForm(f => ({ ...f, amount: v }))}
              keyboardType="numeric"
            />

            <Text style={styles.fieldLabel}>Date</Text>
            <Input
              placeholder="YYYY-MM-DD"
              value={form.date}
              onChangeText={(v) => setForm(f => ({ ...f, date: v }))}
            />

            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.pickerRow}>
              {['pending', 'approved', 'rejected', 'recorded'].map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.chip, form.status === s && styles.chipActive]}
                  onPress={() => setForm(f => ({ ...f, status: s }))}
                >
                  <Text style={[styles.chipText, form.status === s && styles.chipTextActive]}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {categories.length > 0 && (
              <>
                <Text style={styles.fieldLabel}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                  {categories.map(c => (
                    <TouchableOpacity
                      key={c._id}
                      style={[styles.chip, form.category === c._id && styles.chipActive]}
                      onPress={() => setForm(f => ({ ...f, category: c._id }))}
                    >
                      <Text style={[styles.chipText, form.category === c._id && styles.chipTextActive]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Button
              title={saveMutation.isPending ? 'Saving...' : editing ? 'Update Expense' : 'Add Expense'}
              onPress={handleSave}
              disabled={saveMutation.isPending}
              style={{ marginTop: 8 }}
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setShowModal(false)}
              style={{ marginTop: 10 }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 15, paddingTop: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  summaryBox: { backgroundColor: '#e0e7ff', padding: 15, borderRadius: 10, marginBottom: 12 },
  summaryLabel: { fontSize: 12, color: '#4338ca', fontWeight: '600', textTransform: 'uppercase' },
  summaryVal: { fontSize: 22, fontWeight: 'bold', color: '#312e81' },
  search: { marginBottom: 12, padding: 12 },
  cardContainer: { marginBottom: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  date: { fontSize: 12, color: '#64748b' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  titleText: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', marginBottom: 2 },
  vendor: { fontSize: 13, color: '#64748b', marginBottom: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amount: { fontSize: 16, fontWeight: 'bold', color: '#16a34a' },
  actionRow: { flexDirection: 'row', gap: 6 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  // Modal
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  closeX: { fontSize: 20, color: '#64748b', padding: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 4 },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1' },
  chipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  chipTextActive: { color: 'white', fontWeight: '600' },
});
