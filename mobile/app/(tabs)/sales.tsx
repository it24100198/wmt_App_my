// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal,
  ScrollView, SafeAreaView
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../../src/components/Card';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Loader from '../../src/components/Loader';
import {
  getSalesOrders, createSalesOrder, updateSalesOrder, deleteSalesOrder, getProducts
} from '../../src/api/client';

const PIPELINE = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'];
const STATUS_COLORS = {
  pending: '#e2e8f0', confirmed: '#bfdbfe', processing: '#fef08a',
  dispatched: '#c7d2fe', delivered: '#bbf7d0', cancelled: '#fecaca',
};
const STATUS_TEXT = {
  pending: '#475569', confirmed: '#1d4ed8', processing: '#a16207',
  dispatched: '#4338ca', delivered: '#15803d', cancelled: '#b91c1c',
};

const EMPTY_CUSTOMER = { name: '', email: '', phone: '' };
const EMPTY_ITEM = { productName: '', quantity: '1', unitPrice: '' };

export default function SalesScreen() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [tab, setTab] = useState('all');
  const [customer, setCustomer] = useState({ ...EMPTY_CUSTOMER });
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['sales', tab],
    queryFn: () =>
      getSalesOrders(tab !== 'all' ? { status: tab } : {}).then(r => r.data.orders || r.data || []).catch(() => []),
  });

  const createMutation = useMutation({
    mutationFn: (data) => createSalesOrder(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      setShowModal(false);
      resetForm();
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not create order'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateSalesOrder(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sales'] }),
    onError: () => Alert.alert('Error', 'Could not update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteSalesOrder(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sales'] }),
    onError: () => Alert.alert('Error', 'Could not delete order'),
  });

  const resetForm = () => {
    setCustomer({ ...EMPTY_CUSTOMER });
    setItems([{ ...EMPTY_ITEM }]);
  };

  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));
  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const orderTotal = useMemo(() =>
    items.reduce((sum, item) => {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unitPrice) || 0;
      return sum + qty * price;
    }, 0), [items]);

  const handleCreate = () => {
    if (!customer.name.trim()) return Alert.alert('Validation', 'Customer name is required');
    const hasItems = items.some(i => i.productName.trim() && Number(i.quantity) > 0);
    if (!hasItems) return Alert.alert('Validation', 'Add at least one item with product name and quantity');

    const payload = {
      customer,
      items: items
        .filter(i => i.productName.trim())
        .map(i => ({
          productName: i.productName,
          quantity: Number(i.quantity) || 1,
          unitPrice: Number(i.unitPrice) || 0,
          totalPrice: (Number(i.quantity) || 1) * (Number(i.unitPrice) || 0),
        })),
      totalAmount: orderTotal,
      status: 'pending',
    };
    createMutation.mutate(payload);
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Order', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
    ]);
  };

  const advanceStatus = (item) => {
    const idx = PIPELINE.indexOf(item.status);
    if (idx < 0 || idx >= PIPELINE.length - 1) return;
    const next = PIPELINE[idx + 1];
    Alert.alert('Advance Status', `Move to "${next}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => statusMutation.mutate({ id: item._id, status: next }) },
    ]);
  };

  const renderItem = ({ item }) => {
    const isExpanded = expanded === item._id;
    return (
      <Card>
        <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded(isExpanded ? null : item._id)}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.orderNumber}>{item.orderNumber || '#ORD'}</Text>
            <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status || 'pending'] }]}>
              <Text style={{ color: STATUS_TEXT[item.status || 'pending'], fontSize: 10, fontWeight: 'bold' }}>
                {(item.status || 'pending').toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={styles.amount}>Rs. {(item.totalAmount || 0).toLocaleString()}</Text>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.cardBody}>
            <Text style={styles.detailLabel}>Customer</Text>
            <Text style={styles.detailValue}>{item.customer?.name || '—'}</Text>
            {item.customer?.phone ? (
              <Text style={styles.detailSub}>{item.customer.phone}</Text>
            ) : null}

            <Text style={[styles.detailLabel, { marginTop: 10 }]}>Items</Text>
            {(item.items || []).map((li, i) => (
              <Text key={i} style={styles.lineItem}>
                • {li.productName || li.product?.name} × {li.quantity}
                {li.unitPrice ? ` @ Rs.${li.unitPrice}` : ''}
              </Text>
            ))}

            <View style={styles.actions}>
              {item.status !== 'delivered' && item.status !== 'cancelled' && (
                <Button title="Advance ›" size="sm" onPress={() => advanceStatus(item)} />
              )}
              <Button title="Delete" size="sm" variant="danger" onPress={() => handleDelete(item._id)} />
            </View>
          </View>
        )}
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sales Orders</Text>
        <Button title="+ New" onPress={() => setShowModal(true)} />
      </View>

      {/* Status Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
        <View style={styles.tabsContainer}>
          {['all', ...PIPELINE].map(t => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tabBtn, tab === t && styles.activeTabBtn]}
            >
              <Text style={[styles.tabText, tab === t && styles.activeTabText]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {isLoading ? (
        <Loader message="Loading sales orders..." />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item, idx) => item._id || idx.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={styles.empty}>No orders for this filter.</Text>}
        />
      )}

      {/* New Sales Order Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Sales Order</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); resetForm(); }}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Customer Info */}
            <Text style={styles.sectionLabel}>Customer Info</Text>
            <Input placeholder="Customer Name *" value={customer.name} onChangeText={v => setCustomer(c => ({ ...c, name: v }))} />
            <Input placeholder="Email" value={customer.email} onChangeText={v => setCustomer(c => ({ ...c, email: v }))} keyboardType="email-address" />
            <Input placeholder="Phone" value={customer.phone} onChangeText={v => setCustomer(c => ({ ...c, phone: v }))} keyboardType="phone-pad" />

            {/* Line Items */}
            <View style={styles.itemsHeader}>
              <Text style={styles.sectionLabel}>Order Items</Text>
              <TouchableOpacity onPress={addItem} style={styles.addItemBtn}>
                <Text style={styles.addItemText}>+ Add Item</Text>
              </TouchableOpacity>
            </View>

            {items.map((item, idx) => (
              <View key={idx} style={styles.lineItemBox}>
                <View style={styles.lineItemRow}>
                  <Text style={styles.lineItemNum}>#{idx + 1}</Text>
                  {items.length > 1 && (
                    <TouchableOpacity onPress={() => removeItem(idx)}>
                      <Text style={styles.removeItem}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Input
                  placeholder="Product Name *"
                  value={item.productName}
                  onChangeText={v => updateItem(idx, 'productName', v)}
                />
                <View style={styles.row2}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Input
                      placeholder="Qty"
                      value={item.quantity}
                      onChangeText={v => updateItem(idx, 'quantity', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input
                      placeholder="Unit Price"
                      value={item.unitPrice}
                      onChangeText={v => updateItem(idx, 'unitPrice', v)}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
                {item.productName && item.unitPrice ? (
                  <Text style={styles.lineTotal}>
                    Line Total: Rs. {((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)).toLocaleString()}
                  </Text>
                ) : null}
              </View>
            ))}

            {/* Grand Total */}
            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalAmount}>Rs. {orderTotal.toLocaleString()}</Text>
            </View>

            <Button
              title={createMutation.isPending ? 'Creating...' : 'Create Order'}
              onPress={handleCreate}
              disabled={createMutation.isPending}
              style={{ marginTop: 12 }}
            />
            <Button title="Cancel" variant="secondary" onPress={() => { setShowModal(false); resetForm(); }} style={{ marginTop: 10 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  tabScroll: { maxHeight: 40, minHeight: 40, marginBottom: 12 },
  tabsContainer: { flexDirection: 'row', gap: 8 },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#e2e8f0' },
  activeTabBtn: { backgroundColor: '#9333ea' },
  tabText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  activeTabText: { color: 'white' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  cardHeaderLeft: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  orderNumber: { fontWeight: 'bold', color: '#1e293b', fontSize: 15 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  amount: { fontWeight: 'bold', color: '#0f172a', fontSize: 14 },
  cardBody: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderColor: '#f1f5f9' },
  detailLabel: { fontSize: 11, color: '#64748b', marginTop: 8 },
  detailValue: { fontSize: 14, color: '#1e293b', fontWeight: '600' },
  detailSub: { fontSize: 12, color: '#64748b' },
  lineItem: { fontSize: 13, color: '#374151', marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  // Modal
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  closeX: { fontSize: 20, color: '#64748b', padding: 4 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a', marginBottom: 8, marginTop: 4 },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addItemBtn: { backgroundColor: '#e0f2fe', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addItemText: { color: '#0284c7', fontWeight: '700', fontSize: 13 },
  lineItemBox: { backgroundColor: '#f8fafc', borderRadius: 10, padding: 12, marginVertical: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  lineItemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  lineItemNum: { fontWeight: 'bold', color: '#6366f1' },
  removeItem: { color: '#ef4444', fontWeight: 'bold', fontSize: 16 },
  row2: { flexDirection: 'row' },
  lineTotal: { textAlign: 'right', color: '#059669', fontWeight: '600', fontSize: 13, marginTop: 4 },
  totalBox: { backgroundColor: '#fef9c3', padding: 14, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  totalLabel: { fontSize: 14, fontWeight: '700', color: '#713f12' },
  totalAmount: { fontSize: 20, fontWeight: 'bold', color: '#78350f' },
});
