import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// For Android emulator, use 10.0.2.2 instead of localhost
// For physical devices, change this to your machine's local IP (e.g. 192.168.1.5)
// IMPORTANT: For physical devices, change 'localhost' to your machine's local IP (e.g. 192.168.1.5)
export const baseURL =
  __DEV__ && Platform.OS === 'android'
    ? 'http://10.72.2.50:5001/api'  // Corrected Wi-Fi IP for physical device testing
    : 'http://localhost:5001/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) {
    config.headers['Content-Type'] = 'multipart/form-data';
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      const reqUrl = String(err.config?.url || '');
      const isAuthRequest = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/me');
      if (!isAuthRequest) {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const login = (email, password) => api.post('/auth/login', { email, password });
export const logout = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');

// ─── Employees ────────────────────────────────────────────────────────────────
export const getEmployees = () => api.get('/meta/employees');
export const getSections = () => api.get('/meta/sections');
export const createEmployee = (data) => api.post('/meta/employees', data);
export const updateEmployee = (id, data) => api.put(`/meta/employees/${id}`, data);
export const deleteEmployee = (id) => api.delete(`/meta/employees/${id}`);

// ─── Expenses ─────────────────────────────────────────────────────────────────
export const getExpenses = (params) => api.get('/expenses', { params });
export const createExpense = (data) => api.post('/expenses', data);
export const updateExpense = (id, data) => api.put(`/expenses/${id}`, data);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
export const getCategories = () => api.get('/expenses/categories');
export const createCategory = (data) => api.post('/expenses/categories', data);

// ─── Products / Inventory ─────────────────────────────────────────────────────
export const getProducts = () => api.get('/meta/products');
export const createProduct = (data) => api.post('/meta/products', data);
export const updateProduct = (id, data) => api.put(`/meta/products/${id}`, data);
export const deleteProduct = (id) => api.delete(`/meta/products/${id}`);
export const getStockOverview = () => api.get('/stock/overview');
// Stock adjustment: body = { adjustment: number, type: 'add'|'subtract'|'set' }
export const adjustStock = (id, data) => api.patch(`/meta/products/${id}/stock`, data);

// ─── Sales Orders ─────────────────────────────────────────────────────────────
export const getSalesOrders = (params) => api.get('/orders', { params });
export const getSalesOrder = (id) => api.get(`/orders/${id}`);
export const createSalesOrder = (data) => api.post('/orders', data);
export const updateSalesOrder = (id, data) => api.patch(`/orders/${id}`, data);
export const deleteSalesOrder = (id) => api.delete(`/orders/${id}`);

// ─── Manufacturing ────────────────────────────────────────────────────────────
export const getManufacturingOverview = () => api.get('/manufacturing/overview');
export const getManufacturingJobs = (params) => api.get('/manufacturing/jobs', { params });
export const createManufacturingJob = (data) => api.post('/manufacturing/jobs', data);
export const updateManufacturingJob = (id, data) => api.patch(`/manufacturing/jobs/${id}`, data);

// ─── Purchases ────────────────────────────────────────────────────────────────
export const getSuppliers = () => api.get('/purchase/suppliers');
export const createSupplier = (data) => api.post('/purchase/suppliers', data);
export const updateSupplier = (id, data) => api.put(`/purchase/suppliers/${id}`, data);
export const deleteSupplier = (id) => api.delete(`/purchase/suppliers/${id}`);

export const getPurchaseOrders = (params) => api.get('/purchase/orders', { params });
export const createPurchaseOrder = (data) => api.post('/purchase/orders', data);
export const updatePurchaseOrder = (id, data) => api.patch(`/purchase/orders/${id}`, data);
export const receivePurchaseOrder = (id) => api.post(`/purchase/orders/${id}/receive`);
export const deletePurchaseOrder = (id) => api.delete(`/purchase/orders/${id}`);
