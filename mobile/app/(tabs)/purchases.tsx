// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, Modal, SafeAreaView,
  TouchableOpacity, ScrollView, Alert
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../../src/components/Card';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Loader from '../../src/components/Loader';
import {
  getPurchaseOrders, createPurchaseOrder, receivePurchaseOrder, deletePurchaseOrder,
  getSuppliers, createSupplier
} from '../../src/api/client';

const PO_STATUSES = ['pending', 'approved', 'ordered', 'received', 'cancelled'];
const STATUS_COLORS = {
  pending: '#fef9c3', approved: '#dbeafe', ordered: '#ede9fe',
  received: '#dcfce7', cancelled: '#fee2e2',
};
const STATUS_TEXT = {
  pending: '#a16207', approved: '#1d4ed8', ordered: '#6d28d9',
  received: '#15803d', cancelled: '#b91c1c',
};

const EMPTY_PO_ITEM = { productName: '', quantity: '1', unitCost: '' };
const EMPTY_SUPPLIER = { name: '', email: '', phone: '', address: '' };

export default function PurchasesScreen() {
  const qc = useQueryClient();
  const [tab, setTab] = useState('orders'); // 'orders' | 'suppliers'
  const [poModal, setPoModal] = useState(false);
  const [supplierModal, setSupplierModal] = useState(false);
  const [expanded, setExpanded] = useState(null);

  // PO Form
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [poItems, setPoItems] = useState([{ ...EMPTY_PO_ITEM }]);
  const [expectedDate, setExpectedDate] = useState('');

  // Supplier Form
  const [supplierForm, setSupplierForm] = useState({ ...EMPTY_SUPPLIER });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['purchaseOrders'],
    queryFn: () => getPurchaseOrders().then(r => r.data).catch(() => []),
  });

  const { data: suppliers = [], isLoading: suppliersLoading } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => getSuppliers().then(r => r.data).catch(() => []),
  });

  const createPOMutation = useMutation({
    mutationFn: (data) => createPurchaseOrder(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      setPoModal(false);
      resetPOForm();
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not create order'),
  });

  const receiveMutation = useMutation({
    mutationFn: (id) => receivePurchaseOrder(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Purchase order marked as received and stock updated!');
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not receive order'),
  });

  const deletePOMutation = useMutation({
    mutationFn: (id) => deletePurchaseOrder(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchaseOrders'] }),
    onError: () => Alert.alert('Error', 'Could not delete order'),
  });

  const createSupplierMutation = useMutation({
    mutationFn: (data) => createSupplier(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      setSupplierModal(false);
      setSupplierForm({ ...EMPTY_SUPPLIER });
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not save supplier'),
  });

  const resetPOForm = () => {
    setSelectedSupplier('');
    setPoItems([{ ...EMPTY_PO_ITEM }]);
    setExpectedDate('');
  };

  const addPOItem = () => setPoItems(prev => [...prev, { ...EMPTY_PO_ITEM }]);
  const removePOItem = (idx) => setPoItems(prev => prev.filter((_, i) => i !== idx));
  const updatePOItem = (idx, field, val) =>
    setPoItems(prev => prev.map((it, i) => i === idx ? { ...it, [field]: val } : it));

  const poTotal = useMemo(() =>
    poItems.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0), [poItems]);

  const handleCreatePO = () => {
    if (!selectedSupplier) return Alert.alert('Validation', 'Select a supplier');
    const hasItems = poItems.some(i => i.productName.trim() && Number(i.quantity) > 0);
    if (!hasItems) return Alert.alert('Validation', 'Add at least one item');
    createPOMutation.mutate({
      supplier: selectedSupplier,
      items: poItems.filter(i => i.productName.trim()).map(i => ({
        productName: i.productName,
        quantity: Number(i.quantity),
        unitCost: Number(i.unitCost) || 0,
        totalCost: (Number(i.quantity)) * (Number(i.unitCost) || 0),
      })),
      totalAmount: poTotal,
      expectedDate,
    });
  };

  const handleReceive = (po) => {
    Alert.alert('Receive Order', `Mark PO as received? This will update stock levels.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Receive', onPress: () => receiveMutation.mutate(po._id) },
    ]);
  };

  const handleDeletePO = (id) => {
    Alert.alert('Delete', 'Delete this purchase order?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePOMutation.mutate(id) },
    ]);
  };

  const renderOrder = ({ item }) => {
    const isExpanded = expanded === item._id;
    const supplierName = typeof item.supplier === 'object' ? item.supplier?.name : item.supplier;
    return (
      <Card>
        <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded(isExpanded ? null : item._id)}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.poNumber}>{item.poNumber || '#PO'}</Text>
            <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] || '#e2e8f0' }]}>
              <Text style={[styles.badgeText, { color: STATUS_TEXT[item.status] || '#475569' }]}>
                {(item.status || 'pending').toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={styles.amount}>Rs. {(item.totalAmount || 0).toLocaleString()}</Text>
        </TouchableOpacity>
        {isExpanded && (
          <View style={styles.cardBody}>
            <Text style={styles.detailLabel}>Supplier</Text>
            <Text style={styles.detailValue}>{supplierName || '—'}</Text>
            {item.expectedDate ? (
              <>
                <Text style={[styles.detailLabel, { marginTop: 8 }]}>Expected Date</Text>
                <Text style={styles.detailValue}>{item.expectedDate?.split('T')[0]}</Text>
              </>
            ) : null}
            <Text style={[styles.detailLabel, { marginTop: 8 }]}>Items ({(item.items || []).length})</Text>
            {(item.items || []).map((li, i) => (
              <Text key={i} style={styles.lineItem}>
                • {li.productName} × {li.quantity} {li.unitCost ? `@ Rs.${li.unitCost}` : ''}
              </Text>
            ))}
            <View style={styles.actions}>
              {item.status !== 'received' && item.status !== 'cancelled' && (
                <Button title="Mark Received" size="sm" onPress={() => handleReceive(item)} />
              )}
              <Button title="Delete" size="sm" variant="danger" onPress={() => handleDeletePO(item._id)} />
            </View>
          </View>
        )}
      </Card>
    );
  };

  const renderSupplier = ({ item }) => (
    <Card style={styles.supplierCard}>
      <Text style={styles.supplierName}>{item.name}</Text>
      {item.email ? <Text style={styles.supplierSub}>{item.email}</Text> : null}
      {item.phone ? <Text style={styles.supplierSub}>📞 {item.phone}</Text> : null}
      {item.address ? <Text style={styles.supplierSub}>📍 {item.address}</Text> : null}
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Purchases</Text>
        <Button
          title={tab === 'orders' ? '+ New PO' : '+ Add Supplier'}
          onPress={() => tab === 'orders' ? setPoModal(true) : setSupplierModal(true)}
        />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['orders', 'suppliers'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.activeTabBtn]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.activeTabText]}>
              {t === 'orders' ? '📋 Purchase Orders' : '🏢 Suppliers'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'orders' ? (
        ordersLoading ? <Loader message="Loading purchase orders..." /> : (
          <FlatList
            data={orders}
            keyExtractor={(item, idx) => item._id || idx.toString()}
            renderItem={renderOrder}
            contentContainerStyle={{ paddingBottom: 30 }}
            ListEmptyComponent={<Text style={styles.empty}>No purchase orders yet.</Text>}
          />
        )
      ) : (
        suppliersLoading ? <Loader message="Loading suppliers..." /> : (
          <FlatList
            data={suppliers}
            keyExtractor={(item, idx) => item._id || idx.toString()}
            renderItem={renderSupplier}
            contentContainerStyle={{ paddingBottom: 30 }}
            ListEmptyComponent={<Text style={styles.empty}>No suppliers yet.</Text>}
          />
        )
      )}

      {/* New Purchase Order Modal */}
      <Modal visible={poModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Purchase Order</Text>
              <TouchableOpacity onPress={() => { setPoModal(false); resetPOForm(); }}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Select Supplier *</Text>
            {suppliers.length === 0 ? (
              <Text style={styles.noSupplier}>No suppliers — switch to Suppliers tab to add one first.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {suppliers.map(s => (
                  <TouchableOpacity
                    key={s._id}
                    style={[styles.chip, selectedSupplier === s._id && styles.chipActive]}
                    onPress={() => setSelectedSupplier(s._id)}
                  >
                    <Text style={[styles.chipText, selectedSupplier === s._id && styles.chipTextActive]}>
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={styles.fieldLabel}>Expected Delivery Date</Text>
            <Input placeholder="YYYY-MM-DD" value={expectedDate} onChangeText={setExpectedDate} />

            <View style={styles.itemsHeader}>
              <Text style={styles.fieldLabel}>Order Items</Text>
              <TouchableOpacity onPress={addPOItem} style={styles.addItemBtn}>
                <Text style={styles.addItemText}>+ Add Item</Text>
              </TouchableOpacity>
            </View>

            {poItems.map((item, idx) => (
              <View key={idx} style={styles.lineItemBox}>
                <View style={styles.lineItemRow}>
                  <Text style={styles.lineItemNum}>Item #{idx + 1}</Text>
                  {poItems.length > 1 && (
                    <TouchableOpacity onPress={() => removePOItem(idx)}>
                      <Text style={styles.removeItem}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Input placeholder="Product Name *" value={item.productName} onChangeText={v => updatePOItem(idx, 'productName', v)} />
                <View style={styles.row2}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Input placeholder="Qty" value={item.quantity} onChangeText={v => updatePOItem(idx, 'quantity', v)} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input placeholder="Unit Cost" value={item.unitCost} onChangeText={v => updatePOItem(idx, 'unitCost', v)} keyboardType="numeric" />
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Order Total</Text>
              <Text style={styles.totalAmount}>Rs. {poTotal.toLocaleString()}</Text>
            </View>

            <Button
              title={createPOMutation.isPending ? 'Creating...' : 'Create Purchase Order'}
              onPress={handleCreatePO}
              disabled={createPOMutation.isPending}
              style={{ marginTop: 12 }}
            />
            <Button title="Cancel" variant="secondary" onPress={() => { setPoModal(false); resetPOForm(); }} style={{ marginTop: 10 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add Supplier Modal */}
      <Modal visible={supplierModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Supplier</Text>
              <TouchableOpacity onPress={() => setSupplierModal(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.fieldLabel}>Company Name *</Text>
            <Input placeholder="e.g. Karachi Fabric Co." value={supplierForm.name} onChangeText={v => setSupplierForm(f => ({ ...f, name: v }))} />
            <Text style={styles.fieldLabel}>Email</Text>
            <Input placeholder="contact@supplier.com" value={supplierForm.email} onChangeText={v => setSupplierForm(f => ({ ...f, email: v }))} keyboardType="email-address" />
            <Text style={styles.fieldLabel}>Phone</Text>
            <Input placeholder="+92 ..." value={supplierForm.phone} onChangeText={v => setSupplierForm(f => ({ ...f, phone: v }))} keyboardType="phone-pad" />
            <Text style={styles.fieldLabel}>Address</Text>
            <Input placeholder="Street, City" value={supplierForm.address} onChangeText={v => setSupplierForm(f => ({ ...f, address: v }))} />
            <Button
              title={createSupplierMutation.isPending ? 'Saving...' : 'Add Supplier'}
              onPress={() => {
                if (!supplierForm.name.trim()) return Alert.alert('Validation', 'Name required');
                createSupplierMutation.mutate(supplierForm);
              }}
              disabled={createSupplierMutation.isPending}
              style={{ marginTop: 12 }}
            />
            <Button title="Cancel" variant="secondary" onPress={() => setSupplierModal(false)} style={{ marginTop: 10 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 15 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  tabs: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#e2e8f0', alignItems: 'center' },
  activeTabBtn: { backgroundColor: '#1e40af' },
  tabText: { fontWeight: '600', color: '#475569', fontSize: 13 },
  activeTabText: { color: 'white' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  cardHeaderLeft: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  poNumber: { fontWeight: 'bold', color: '#1e293b', fontSize: 15 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  amount: { fontWeight: 'bold', color: '#0f172a', fontSize: 14 },
  cardBody: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderColor: '#f1f5f9' },
  detailLabel: { fontSize: 11, color: '#64748b' },
  detailValue: { fontSize: 14, color: '#1e293b', fontWeight: '600' },
  lineItem: { fontSize: 13, color: '#374151', marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  supplierCard: { marginBottom: 10 },
  supplierName: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  supplierSub: { fontSize: 13, color: '#64748b', marginTop: 3 },
  noSupplier: { color: '#e97316', fontStyle: 'italic', marginBottom: 14, fontSize: 13 },
  // Modal
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  closeX: { fontSize: 20, color: '#64748b', padding: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1', marginRight: 8 },
  chipActive: { backgroundColor: '#1e40af', borderColor: '#1e40af' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  chipTextActive: { color: 'white', fontWeight: '600' },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addItemBtn: { backgroundColor: '#eff6ff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addItemText: { color: '#1d4ed8', fontWeight: '700', fontSize: 13 },
  lineItemBox: { backgroundColor: '#f8fafc', borderRadius: 10, padding: 12, marginVertical: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  lineItemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  lineItemNum: { fontWeight: 'bold', color: '#1d4ed8' },
  removeItem: { color: '#ef4444', fontWeight: 'bold', fontSize: 16 },
  row2: { flexDirection: 'row' },
  totalBox: { backgroundColor: '#eff6ff', padding: 14, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  totalLabel: { fontSize: 14, fontWeight: '700', color: '#1e3a8a' },
  totalAmount: { fontSize: 20, fontWeight: 'bold', color: '#1d4ed8' },
});
