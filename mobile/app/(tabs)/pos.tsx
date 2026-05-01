// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, ScrollView, SafeAreaView,
  TouchableOpacity, Alert, Modal
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Card from '../../src/components/Card';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Loader from '../../src/components/Loader';
import { getProducts, createSalesOrder } from '../../src/api/client';

export default function POSScreen() {
  const qc = useQueryClient();
  const [cart, setCart] = useState([]); // { product, quantity }
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProducts().then(r => r.data).catch(() => []),
  });

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter(p =>
      !q || (p.name || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const cartTotal = useMemo(() =>
    cart.reduce((sum, c) => sum + (Number(c.product.price) || 0) * c.quantity, 0),
    [cart]);

  const checkoutMutation = useMutation({
    mutationFn: (data) => createSalesOrder(data),
    onSuccess: (res) => {
      setLastOrder(res.data);
      setInvoiceModal(true);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => Alert.alert('Error', err.response?.data?.message || 'Checkout failed'),
  });

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(c => c.product._id === product._id);
      if (existing) {
        return prev.map(c =>
          c.product._id === product._id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId, qty) => {
    if (qty < 1) {
      setCart(prev => prev.filter(c => c.product._id !== productId));
    } else {
      setCart(prev => prev.map(c =>
        c.product._id === productId ? { ...c, quantity: qty } : c
      ));
    }
  };

  const removeFromCart = (productId) =>
    setCart(prev => prev.filter(c => c.product._id !== productId));

  const handleCheckout = () => {
    if (cart.length === 0) return Alert.alert('Empty Cart', 'Add products to cart first');
    Alert.alert('Confirm Checkout', `Total: Rs. ${cartTotal.toLocaleString()}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Checkout',
        onPress: () => checkoutMutation.mutate({
          customer: { name: customerName || 'Walk-in Customer', phone: customerPhone },
          items: cart.map(c => ({
            productName: c.product.name,
            productId: c.product._id,
            quantity: c.quantity,
            unitPrice: Number(c.product.price) || 0,
            totalPrice: c.quantity * (Number(c.product.price) || 0),
          })),
          totalAmount: cartTotal,
          status: 'confirmed',
          type: 'pos',
        }),
      },
    ]);
  };

  const renderProduct = ({ item }) => {
    const inCart = cart.find(c => c.product._id === item._id);
    const isOutOfStock = (item.quantity || 0) === 0;
    return (
      <TouchableOpacity
        style={[styles.productCard, isOutOfStock && styles.productCardDisabled]}
        onPress={() => !isOutOfStock && addToCart(item)}
        activeOpacity={isOutOfStock ? 1 : 0.7}
      >
        <View style={styles.productIconCircle}>
          <Text style={styles.productIcon}>
            {item.category === 'Finished Goods' ? '👗' : item.category === 'Raw Materials' ? '🧵' : '📦'}
          </Text>
        </View>
        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.productCat}>{item.category}</Text>
        <Text style={styles.productPrice}>
          {item.price ? `Rs. ${Number(item.price).toLocaleString()}` : 'No price'}
        </Text>
        <Text style={[styles.stockLabel, isOutOfStock && styles.stockOut]}>
          {isOutOfStock ? 'Out of Stock' : `${item.quantity} ${item.unit || 'pcs'}`}
        </Text>
        {inCart ? (
          <View style={styles.inCartBadge}><Text style={styles.inCartText}>✓ {inCart.quantity} in cart</Text></View>
        ) : !isOutOfStock ? (
          <View style={styles.addBadge}><Text style={styles.addBadgeText}>+ Add</Text></View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🛒 POS Billing</Text>
      </View>

      {/* Customer Info */}
      <View style={styles.customerRow}>
        <Input
          style={styles.customerInput}
          placeholder="Customer name"
          value={customerName}
          onChangeText={setCustomerName}
        />
        <Input
          style={styles.customerInput}
          placeholder="Phone"
          value={customerPhone}
          onChangeText={setCustomerPhone}
          keyboardType="phone-pad"
        />
      </View>

      {/* Cart */}
      {cart.length > 0 && (
        <View style={styles.cartBox}>
          <View style={styles.cartHeader}>
            <Text style={styles.cartTitle}>Cart ({cart.length} items)</Text>
            <Text style={styles.cartTotal}>Rs. {cartTotal.toLocaleString()}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {cart.map((c) => (
              <View key={c.product._id} style={styles.cartItem}>
                <Text style={styles.cartItemName} numberOfLines={1}>{c.product.name}</Text>
                <View style={styles.qtyControl}>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(c.product._id, c.quantity - 1)}>
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyNum}>{c.quantity}</Text>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(c.product._id, c.quantity + 1)}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
                {c.product.price ? (
                  <Text style={styles.cartItemTotal}>Rs. {(c.quantity * c.product.price).toLocaleString()}</Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
          <Button
            title={checkoutMutation.isPending ? 'Processing...' : `Checkout — Rs. ${cartTotal.toLocaleString()}`}
            onPress={handleCheckout}
            disabled={checkoutMutation.isPending}
            style={styles.checkoutBtn}
          />
        </View>
      )}

      {/* Product Search */}
      <Input placeholder="Search products..." value={search} onChangeText={setSearch} style={styles.search} />

      {isLoading ? (
        <Loader message="Loading products..." />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(p) => p._id || p.id}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={{ gap: 10 }}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={<Text style={styles.empty}>No products found.</Text>}
        />
      )}

      {/* Invoice Confirmation Modal */}
      <Modal visible={invoiceModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.invoiceContent}>
            <Text style={styles.invoiceCheck}>✅</Text>
            <Text style={styles.invoiceTitle}>Order Confirmed!</Text>
            {lastOrder && (
              <>
                <Text style={styles.invoiceOrderNum}>{lastOrder.orderNumber || 'Order Created'}</Text>
                <View style={styles.invoiceDivider} />
                <Text style={styles.invoiceCustomer}>
                  Customer: {lastOrder.customer?.name || 'Walk-in Customer'}
                </Text>
                {(lastOrder.items || []).map((item, i) => (
                  <View key={i} style={styles.invoiceRow}>
                    <Text style={styles.invoiceItem}>{item.productName}</Text>
                    <Text style={styles.invoiceItemRight}>
                      {item.quantity} × Rs.{item.unitPrice} = Rs.{item.totalPrice?.toLocaleString()}
                    </Text>
                  </View>
                ))}
                <View style={styles.invoiceDivider} />
                <View style={styles.invoiceTotalRow}>
                  <Text style={styles.invoiceTotalLabel}>TOTAL</Text>
                  <Text style={styles.invoiceTotalVal}>Rs. {(lastOrder.totalAmount || 0).toLocaleString()}</Text>
                </View>
              </>
            )}
            <Button title="Done" onPress={() => setInvoiceModal(false)} style={{ marginTop: 24 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 14, paddingTop: 10 },
  header: { marginBottom: 10 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  customerRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  customerInput: { flex: 1, marginBottom: 0 },
  cartBox: { backgroundColor: '#1e293b', borderRadius: 14, padding: 14, marginBottom: 12 },
  cartHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  cartTitle: { color: '#94a3b8', fontWeight: '600', fontSize: 13 },
  cartTotal: { color: '#4ade80', fontWeight: 'bold', fontSize: 16 },
  cartItem: { backgroundColor: '#334155', borderRadius: 10, padding: 10, marginRight: 10, minWidth: 130 },
  cartItemName: { color: 'white', fontWeight: '600', fontSize: 13, marginBottom: 6, maxWidth: 110 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  qtyBtn: { backgroundColor: '#475569', borderRadius: 6, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold', lineHeight: 22 },
  qtyNum: { color: 'white', fontWeight: 'bold', fontSize: 15, minWidth: 20, textAlign: 'center' },
  cartItemTotal: { color: '#4ade80', fontSize: 12, marginTop: 4, fontWeight: '600' },
  checkoutBtn: { marginTop: 12 },
  search: { marginBottom: 12 },
  productCard: { flex: 1, backgroundColor: 'white', borderRadius: 12, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  productCardDisabled: { opacity: 0.5 },
  productIconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  productIcon: { fontSize: 22 },
  productName: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', marginBottom: 2 },
  productCat: { fontSize: 11, color: '#94a3b8', marginBottom: 4 },
  productPrice: { fontSize: 14, fontWeight: 'bold', color: '#7c3aed', marginBottom: 2 },
  stockLabel: { fontSize: 11, color: '#059669', fontWeight: '500' },
  stockOut: { color: '#dc2626' },
  inCartBadge: { marginTop: 8, backgroundColor: '#dcfce7', borderRadius: 6, paddingVertical: 4, alignItems: 'center' },
  inCartText: { color: '#15803d', fontWeight: '700', fontSize: 12 },
  addBadge: { marginTop: 8, backgroundColor: '#ede9fe', borderRadius: 6, paddingVertical: 4, alignItems: 'center' },
  addBadgeText: { color: '#7c3aed', fontWeight: '700', fontSize: 12 },
  empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8', fontSize: 15 },
  // Invoice
  invoiceContent: { padding: 30, alignItems: 'center' },
  invoiceCheck: { fontSize: 60, marginBottom: 12 },
  invoiceTitle: { fontSize: 26, fontWeight: 'bold', color: '#0f172a', marginBottom: 6 },
  invoiceOrderNum: { fontSize: 16, color: '#6366f1', fontWeight: '700', marginBottom: 16 },
  invoiceDivider: { height: 1, backgroundColor: '#e2e8f0', width: '100%', marginVertical: 12 },
  invoiceCustomer: { fontSize: 14, color: '#374151', marginBottom: 12, alignSelf: 'flex-start' },
  invoiceRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 },
  invoiceItem: { fontSize: 14, color: '#374151', flex: 1 },
  invoiceItemRight: { fontSize: 14, color: '#374151', textAlign: 'right' },
  invoiceTotalRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  invoiceTotalLabel: { fontWeight: 'bold', fontSize: 16, color: '#0f172a' },
  invoiceTotalVal: { fontWeight: 'bold', fontSize: 22, color: '#15803d' },
});
