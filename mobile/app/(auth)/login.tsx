// @ts-nocheck
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  KeyboardAvoidingView, ScrollView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { login as loginApi } from '../../src/api/client';
import Input from '../../src/components/Input';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth() as any;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const showAlert = (title, msg) => {
    if (Platform.OS === 'web') {
      alert(`${title}: ${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      showAlert('Validation Error', 'Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await loginApi(email.trim(), password);
      await login(res.data.user, res.data.token);
    } catch (err: any) {
      console.error('[Login Error]', err);
      showAlert('Login Failed', err.response?.data?.message || 'Invalid credentials or server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Logo Header */}
          <View style={styles.logoSection}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>👗</Text>
            </View>
            <Text style={styles.brandName}>Dermas ERP</Text>
            <Text style={styles.brandTagline}>Garment Factory Management</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome Back</Text>
            <Text style={styles.cardSubtitle}>Sign in to access your dashboard</Text>

            <Text style={styles.fieldLabel}>Email Address</Text>
            <Input
              placeholder="admin@dermas.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.fieldLabel}>Password</Text>
            <Input
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.showPassToggle}
              onPress={() => setShowPassword(s => !s)}
            >
              <Text style={styles.showPassText}>{showPassword ? 'Hide password' : 'Show password'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginBtnText}>Sign In →</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.registerLink} onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.registerLinkText}>
                Don't have an account? <Text style={styles.registerLinkBold}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>Dermas Apparel ERP v2.0</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0f172a' },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 40 },
  logoSection: { alignItems: 'center', marginBottom: 32 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#4f46e5',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#4f46e5', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  logoEmoji: { fontSize: 36 },
  brandName: { fontSize: 28, fontWeight: 'bold', color: 'white', letterSpacing: 0.5 },
  brandTagline: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  card: {
    backgroundColor: 'white', borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, elevation: 8,
  },
  cardTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 22 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  showPassToggle: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -4 },
  showPassText: { color: '#4f46e5', fontSize: 13, fontWeight: '500' },
  loginBtn: {
    backgroundColor: '#4f46e5', padding: 16, borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#4f46e5', shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  loginBtnDisabled: { backgroundColor: '#818cf8' },
  loginBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.3 },
  registerLink: { marginTop: 20, alignItems: 'center' },
  registerLinkText: { color: '#64748b', fontSize: 14 },
  registerLinkBold: { color: '#4f46e5', fontWeight: '700' },
  footer: { textAlign: 'center', color: '#475569', fontSize: 12, marginTop: 24 },
});
