// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, Alert, Modal, ScrollView, SafeAreaView, TouchableOpacity
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../../src/components/Card';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Loader from '../../src/components/Loader';
import { getEmployees, createEmployee, updateEmployee, deleteEmployee } from '../../src/api/client';

const ROLES = ['admin', 'manager', 'supervisor', 'operator', 'guard', 'staff'];

const EMPTY_FORM = { name: '', email: '', role: 'operator', phone: '', salary: '' };

export default function EmployeesScreen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: () => getEmployees().then((r) => r.data).catch(() => []),
  });

  const saveMutation = useMutation({
    mutationFn: (data) =>
      editing ? updateEmployee(editing._id, data) : createEmployee(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      setModalVisible(false);
      setEditing(null);
      setForm({ ...EMPTY_FORM });
    },
    onError: (err) =>
      Alert.alert('Error', err.response?.data?.message || 'Could not save employee'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteEmployee(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
    onError: () => Alert.alert('Error', 'Could not delete employee'),
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return employees.filter((e) => {
      const n = (e.name || '').toLowerCase();
      const em = (e.userId?.email || '').toLowerCase();
      return !q || n.includes(q) || em.includes(q);
    });
  }, [employees, search]);

  const handleDelete = (emp) => {
    Alert.alert('Confirm', `Delete ${emp.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(emp._id) },
    ]);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalVisible(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      name: emp.name || emp.userId?.name || '',
      email: emp.userId?.email || '',
      role: emp.role || 'operator',
      phone: emp.phone || '',
      salary: String(emp.salary || ''),
    });
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) return Alert.alert('Validation', 'Name is required');
    if (!form.email.trim()) return Alert.alert('Validation', 'Email is required');
    saveMutation.mutate({ ...form, salary: Number(form.salary) || 0 });
  };

  const renderItem = ({ item }) => (
    <Card style={styles.cardRow}>
      <View style={styles.cardInfo}>
        <Text style={styles.name}>{item.name || item.userId?.name || 'Unknown'}</Text>
        <Text style={styles.email}>{item.userId?.email || 'No email'}</Text>
        <View style={styles.metaRow}>
          <View style={styles.roleBadge}>
            <Text style={styles.roleLabel}>{String(item.role || 'operator').toUpperCase()}</Text>
          </View>
          {item.salary ? (
            <Text style={styles.salary}>Rs. {Number(item.salary).toLocaleString()}/mo</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.actions}>
        <Button title="Edit" size="sm" onPress={() => openEdit(item)} />
        <Button title="Del" size="sm" variant="danger" onPress={() => handleDelete(item)} />
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Employees</Text>
        <Button title="+ Add" onPress={openAdd} />
      </View>

      <Input
        style={styles.search}
        placeholder="Search employees..."
        value={search}
        onChangeText={setSearch}
      />

      {isLoading ? (
        <Loader message="Loading employees..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={styles.empty}>No employees found.</Text>}
        />
      )}

      {/* Add / Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Employee' : 'New Employee'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Full Name *</Text>
            <Input
              placeholder="e.g. John Doe"
              value={form.name}
              onChangeText={(v) => setForm(f => ({ ...f, name: v }))}
            />

            <Text style={styles.fieldLabel}>Email *</Text>
            <Input
              placeholder="email@company.com"
              value={form.email}
              onChangeText={(v) => setForm(f => ({ ...f, email: v }))}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Phone</Text>
            <Input
              placeholder="+92 300 0000000"
              value={form.phone}
              onChangeText={(v) => setForm(f => ({ ...f, phone: v }))}
              keyboardType="phone-pad"
            />

            <Text style={styles.fieldLabel}>Monthly Salary (Rs.)</Text>
            <Input
              placeholder="0"
              value={form.salary}
              onChangeText={(v) => setForm(f => ({ ...f, salary: v }))}
              keyboardType="numeric"
            />

            <Text style={styles.fieldLabel}>Role</Text>
            <View style={styles.chipRow}>
              {ROLES.map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.chip, form.role === r && styles.chipActive]}
                  onPress={() => setForm(f => ({ ...f, role: r }))}
                >
                  <Text style={[styles.chipText, form.role === r && styles.chipTextActive]}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button
              title={saveMutation.isPending ? 'Saving...' : editing ? 'Update Employee' : 'Add Employee'}
              onPress={handleSave}
              disabled={saveMutation.isPending}
              style={{ marginTop: 8 }}
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setModalVisible(false)}
              style={{ marginTop: 10 }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  search: { marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flex: 1 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  email: { fontSize: 13, color: '#64748b', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  roleBadge: { backgroundColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  roleLabel: { fontSize: 10, color: '#475569', fontWeight: 'bold' },
  salary: { fontSize: 12, color: '#059669', fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 6 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  // Modal
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  closeX: { fontSize: 20, color: '#64748b', padding: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1' },
  chipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  chipTextActive: { color: 'white', fontWeight: '600' },
});
