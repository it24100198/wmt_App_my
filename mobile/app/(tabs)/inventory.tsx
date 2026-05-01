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
import { getProducts, createProduct, updateProduct, deleteProduct, adjustStock } from '../../src/api/client';

const CATEGORIES = ['Raw Materials', 'Finished Goods', 'Accessories', 'Packaging', 'Other'];
const UNITS = ['pcs', 'kg', 'meters', 'liters', 'rolls', 'boxes'];
const LOW_STOCK_THRESHOLD = 50;

const EMPTY_PRODUCT = { name: '', category: 'Raw Materials', unit: 'pcs', quantity: '', reorderLevel: '50' };

export default function InventoryScreen() {
  const qc = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [productModal, setProductModal] = useState(false);
  const [stockModal, setStockModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT });
  const [adjustment, setAdjustment] = useState({ qty: '', type: 'add' });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProducts().then(r => r.data.products || r.data || []).catch(() => []),
  });

  const saveMutation = useMutation({
    mutationFn: (data) =>
      editingProduct ? updateProduct(editingProduct._id, data) : createProduct(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      setProductModal(false);
      setEditingProduct(null);
      setForm({ ...EMPTY_PRODUCT });
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not save product'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
    onError: () => Alert.alert('Error', 'Could not delete product'),
  });

  const stockMutation = useMutation({
    mutationFn: ({ id, data }) => adjustStock(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      setStockModal(false);
      setAdjustment({ qty: '', type: 'add' });
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Could not adjust stock'),
  });

  const metrics = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
    const lowStockCount = products.filter(p => p.quantity > 0 && p.quantity <= LOW_STOCK_THRESHOLD).length;
    const outOfStockCount = products.filter(p => p.quantity === 0).length;
    return { totalStock, lowStockCount, outOfStockCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = (p.name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = !categoryFilter || p.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [products, searchTerm, categoryFilter]);

  const openAddProduct = () => {
    setEditingProduct(null);
    setForm({ ...EMPTY_PRODUCT });
    setProductModal(true);
  };

  const openEditProduct = (item) => {
    setEditingProduct(item);
    setForm({
      name: item.name || '',
      category: item.category || 'Raw Materials',
      unit: item.unit || 'pcs',
      quantity: String(item.quantity || ''),
      reorderLevel: String(item.reorderLevel || '50'),
    });
    setProductModal(true);
  };

  const openAdjust = (item) => {
    setSelectedProduct(item);
    setAdjustment({ qty: '', type: 'add' });
    setStockModal(true);
  };

  const handleDeleteProduct = (item) => {
    Alert.alert('Delete Product', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item._id) },
    ]);
  };

  const handleSaveProduct = () => {
    if (!form.name.trim()) return Alert.alert('Validation', 'Product name is required');
    saveMutation.mutate({
      ...form,
      quantity: Number(form.quantity) || 0,
      reorderLevel: Number(form.reorderLevel) || 50,
    });
  };

  const handleAdjustStock = () => {
    if (!adjustment.qty || isNaN(Number(adjustment.qty))) {
      return Alert.alert('Validation', 'Enter a valid quantity');
    }
    stockMutation.mutate({
      id: selectedProduct._id,
      data: { adjustment: Number(adjustment.qty), type: adjustment.type },
    });
  };

  const renderItem = ({ item }) => {
    const isOutOfStock = item.quantity === 0;
    const isLowStock = !isOutOfStock && item.quantity <= LOW_STOCK_THRESHOLD;
    return (
      <Card style={styles.cardRow}>
        <View style={styles.cardInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemCat}>{item.category}</Text>
          <View style={{ flexDirection: 'row', marginTop: 8, gap: 8 }}>
            <View style={[styles.qtyBadge, isOutOfStock ? styles.qtyOut : isLowStock ? styles.qtyLow : styles.qtyOk]}>
              <Text style={[styles.qtyText, isOutOfStock ? styles.textOut : isLowStock ? styles.textLow : styles.textOk]}>
                {item.quantity} {item.unit}
              </Text>
            </View>
            {isLowStock && <Text style={styles.alertTag}>⚠ Low Stock</Text>}
            {isOutOfStock && <Text style={styles.alertTagOut}>✗ Out of Stock</Text>}
          </View>
        </View>
        <View style={styles.actions}>
          <Button title="Adjust" size="sm" variant="secondary" onPress={() => openAdjust(item)} />
          <Button title="Edit" size="sm" onPress={() => openEditProduct(item)} />
          <Button title="Del" size="sm" variant="danger" onPress={() => handleDeleteProduct(item)} />
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inventory</Text>
        <Button title="+ Add" onPress={openAddProduct} />
      </View>

      {/* Metric Cards */}
      <View style={styles.metricsContainer}>
        <View style={[styles.metricCard, { borderTopColor: '#22c55e' }]}>
          <Text style={styles.metricLabel}>Total Units</Text>
          <Text style={styles.metricVal}>{metrics.totalStock.toLocaleString()}</Text>
        </View>
        <View style={[styles.metricCard, { borderTopColor: '#eab308' }]}>
          <Text style={styles.metricLabel}>Low Stock</Text>
          <Text style={styles.metricVal}>{metrics.lowStockCount}</Text>
        </View>
        <View style={[styles.metricCard, { borderTopColor: '#ef4444' }]}>
          <Text style={styles.metricLabel}>Out of Stock</Text>
          <Text style={styles.metricVal}>{metrics.outOfStockCount}</Text>
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        {['', ...CATEGORIES].map(cat => (
          <TouchableOpacity
            key={cat || 'all'}
            style={[styles.filterChip, categoryFilter === cat && styles.filterChipActive]}
            onPress={() => setCategoryFilter(cat)}
          >
            <Text style={[styles.filterText, categoryFilter === cat && styles.filterTextActive]}>
              {cat || 'All'}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Input placeholder="Search inventory..." value={searchTerm} onChangeText={setSearchTerm} style={styles.searchInput} />

      {isLoading ? (
        <Loader message="Loading inventory..." />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(p) => p._id || p.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={styles.empty}>No products found.</Text>}
        />
      )}

      {/* Stock Adjustment Modal */}
      <Modal visible={stockModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adjust Stock</Text>
              <TouchableOpacity onPress={() => setStockModal(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.productName}>{selectedProduct?.name}</Text>
            <Text style={styles.currentQty}>Current: {selectedProduct?.quantity} {selectedProduct?.unit}</Text>

            <Text style={styles.fieldLabel}>Adjustment Type</Text>
            <View style={styles.chipRow}>
              {[
                { key: 'add', label: '+ Add' },
                { key: 'subtract', label: '− Subtract' },
                { key: 'set', label: '= Set to' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.chip, adjustment.type === opt.key && styles.chipActive]}
                  onPress={() => setAdjustment(a => ({ ...a, type: opt.key }))}
                >
                  <Text style={[styles.chipText, adjustment.type === opt.key && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Quantity</Text>
            <Input
              placeholder="Enter quantity"
              value={adjustment.qty}
              onChangeText={(v) => setAdjustment(a => ({ ...a, qty: v }))}
              keyboardType="numeric"
            />

            <Button
              title={stockMutation.isPending ? 'Saving...' : 'Apply Adjustment'}
              onPress={handleAdjustStock}
              disabled={stockMutation.isPending}
              style={{ marginTop: 8 }}
            />
            <Button title="Cancel" variant="secondary" onPress={() => setStockModal(false)} style={{ marginTop: 10 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add / Edit Product Modal */}
      <Modal visible={productModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingProduct ? 'Edit Product' : 'New Product'}</Text>
              <TouchableOpacity onPress={() => setProductModal(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Product Name *</Text>
            <Input placeholder="e.g. Blue Denim Fabric" value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} />

            <Text style={styles.fieldLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {CATEGORIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, form.category === c && styles.chipActive]}
                  onPress={() => setForm(f => ({ ...f, category: c }))}
                >
                  <Text style={[styles.chipText, form.category === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>Unit</Text>
            <View style={styles.chipRow}>
              {UNITS.map(u => (
                <TouchableOpacity
                  key={u}
                  style={[styles.chip, form.unit === u && styles.chipActive]}
                  onPress={() => setForm(f => ({ ...f, unit: u }))}
                >
                  <Text style={[styles.chipText, form.unit === u && styles.chipTextActive]}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Opening Quantity</Text>
            <Input placeholder="0" value={form.quantity} onChangeText={v => setForm(f => ({ ...f, quantity: v }))} keyboardType="numeric" />

            <Text style={styles.fieldLabel}>Reorder Level</Text>
            <Input placeholder="50" value={form.reorderLevel} onChangeText={v => setForm(f => ({ ...f, reorderLevel: v }))} keyboardType="numeric" />

            <Button
              title={saveMutation.isPending ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
              onPress={handleSaveProduct}
              disabled={saveMutation.isPending}
              style={{ marginTop: 8 }}
            />
            <Button title="Cancel" variant="secondary" onPress={() => setProductModal(false)} style={{ marginTop: 10 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 15, paddingTop: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  metricsContainer: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  metricCard: { flex: 1, backgroundColor: 'white', padding: 12, borderRadius: 8, borderTopWidth: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  metricLabel: { fontSize: 11, color: '#64748b', marginBottom: 5 },
  metricVal: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
  filterScroll: { maxHeight: 36, marginBottom: 12 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#e2e8f0', marginRight: 8 },
  filterChipActive: { backgroundColor: '#4f46e5' },
  filterText: { fontSize: 12, color: '#475569', fontWeight: '500' },
  filterTextActive: { color: 'white' },
  searchInput: { marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  itemCat: { fontSize: 12, color: '#64748b', marginTop: 2 },
  qtyBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  qtyText: { fontSize: 12, fontWeight: 'bold' },
  qtyOk: { backgroundColor: '#dcfce7' }, textOk: { color: '#166534' },
  qtyLow: { backgroundColor: '#fef08a' }, textLow: { color: '#854d0e' },
  qtyOut: { backgroundColor: '#fee2e2' }, textOut: { color: '#991b1b' },
  alertTag: { fontSize: 11, color: '#b45309', fontWeight: '600', alignSelf: 'center' },
  alertTagOut: { fontSize: 11, color: '#991b1b', fontWeight: '600', alignSelf: 'center' },
  actions: { flexDirection: 'row', gap: 5, flexShrink: 0 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  // Modal
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  closeX: { fontSize: 20, color: '#64748b', padding: 4 },
  productName: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  currentQty: { fontSize: 14, color: '#64748b', marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1' },
  chipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  chipTextActive: { color: 'white', fontWeight: '600' },
});
