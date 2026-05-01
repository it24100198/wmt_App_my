// @ts-nocheck
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  KeyboardAvoidingView, ScrollView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/api/client';
import Input from '../../src/components/Input';

// Password strength helpers
const checkStrength = (pw) => {
  const checks = {
    length: pw.length >= 12,
    lower: /[a-z]/.test(pw),
    upper: /[A-Z]/.test(pw),
    number: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score };
};

const strengthLabel = (score) => {
  if (score <= 1) return { label: 'Very Weak', color: '#ef4444' };
  if (score === 2) return { label: 'Weak', color: '#f97316' };
  if (score === 3) return { label: 'Fair', color: '#eab308' };
  if (score === 4) return { label: 'Strong', color: '#22c55e' };
  return { label: 'Very Strong', color: '#16a34a' };
};

export default function RegisterScreen() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    reasonForAccess: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [requestId, setRequestId] = useState('');

  const set = (field) => (val) => setForm(f => ({ ...f, [field]: val }));

  const { checks, score } = checkStrength(form.password);
  const { label: strengthText, color: strengthColor } = strengthLabel(score);

  const validate = () => {
    if (!form.fullName.trim()) return 'Full name is required.';
    if (!form.email.trim()) return 'Email is required.';
    if (!/\S+@\S+\.\S+/.test(form.email)) return 'Enter a valid email address.';
    if (!form.phoneNumber.trim() || form.phoneNumber.length < 7) return 'Enter a valid phone number.';
    if (!form.password) return 'Password is required.';
    if (form.password.length < 12) return 'Password must be at least 12 characters.';
    if (score < 4) return 'Password must include uppercase, lowercase, number, and special character.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return null;
  };

  const handleRegister = async () => {
    const err = validate();
    if (err) return Alert.alert('Validation Error', err);

    setLoading(true);
    try {
      // Try /register first (direct registration)
      const res = await api.post('/auth/register', {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim(),
        password: form.password,
        reasonForAccess: form.reasonForAccess.trim(),
      });

      // Direct registration succeeded — go to login
      Alert.alert(
        'Account Created! ✅',
        'Your account has been created successfully. You can now log in.',
        [{ text: 'Go to Login', onPress: () => router.replace('/(auth)/login') }]
      );
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || '';

      // If direct register fails with 403 (admin approval required), try register-request
      if (status === 403 || msg.toLowerCase().includes('approval') || msg.toLowerCase().includes('request')) {
        try {
          const res2 = await api.post('/auth/register-request', {
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            phoneNumber: form.phoneNumber.trim(),
            password: form.password,
            reasonForAccess: form.reasonForAccess.trim(),
          });
          setRequestId(res2.data?.requestId || res2.data?._id || '');
          setSubmittedEmail(form.email.trim().toLowerCase());
          setSubmitted(true);
        } catch (err2) {
          Alert.alert('Registration Failed', err2.response?.data?.message || 'An error occurred. Please try again.');
        }
      } else {
        Alert.alert('Registration Failed', msg || 'An error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Success / Pending approval screen
  if (submitted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.successContainer}>
          <Text style={styles.successEmoji}>📬</Text>
          <Text style={styles.successTitle}>Request Submitted!</Text>
          <Text style={styles.successSub}>
            Your registration request is pending admin approval.
            You'll be able to log in once your account is approved.
          </Text>
          <View style={styles.successDetail}>
            <Text style={styles.successLabel}>Email</Text>
            <Text style={styles.successValue}>{submittedEmail}</Text>
            {!!requestId && (
              <>
                <Text style={[styles.successLabel, { marginTop: 10 }]}>Request ID</Text>
                <Text style={styles.successValue}>{requestId}</Text>
                <Text style={styles.successHint}>Save this ID to check your request status later.</Text>
              </>
            )}
          </View>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.backBtnText}>← Back to Login</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* Header */}
          <View style={styles.headerSection}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>👗</Text>
            </View>
            <Text style={styles.brandName}>Dermas ERP</Text>
            <Text style={styles.brandTagline}>Create Your Account</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Register</Text>
            <Text style={styles.cardSubtitle}>Join your team's workspace</Text>

            {/* Full Name */}
            <Text style={styles.label}>Full Name *</Text>
            <Input
              placeholder="e.g. John Doe"
              value={form.fullName}
              onChangeText={set('fullName')}
              autoCapitalize="words"
            />

            {/* Email */}
            <Text style={styles.label}>Email Address *</Text>
            <Input
              placeholder="john@company.com"
              value={form.email}
              onChangeText={set('email')}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            {/* Phone */}
            <Text style={styles.label}>Phone Number *</Text>
            <Input
              placeholder="+92 300 0000000"
              value={form.phoneNumber}
              onChangeText={set('phoneNumber')}
              keyboardType="phone-pad"
            />

            {/* Password */}
            <Text style={styles.label}>Password *</Text>
            <Input
              placeholder="Min. 12 characters"
              value={form.password}
              onChangeText={set('password')}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(s => !s)} style={styles.toggleBtn}>
              <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'} password</Text>
            </TouchableOpacity>

            {/* Password Strength Meter */}
            {form.password.length > 0 && (
              <View style={styles.strengthBox}>
                <View style={styles.strengthBarRow}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <View
                      key={i}
                      style={[styles.strengthBar, { backgroundColor: i <= score ? strengthColor : '#e2e8f0' }]}
                    />
                  ))}
                  <Text style={[styles.strengthText, { color: strengthColor }]}>{strengthText}</Text>
                </View>
                <View style={styles.checksGrid}>
                  {[
                    { key: 'length', label: '12+ chars' },
                    { key: 'lower', label: 'Lowercase' },
                    { key: 'upper', label: 'Uppercase' },
                    { key: 'number', label: 'Number' },
                    { key: 'special', label: 'Special (!@#…)' },
                  ].map(c => (
                    <View key={c.key} style={styles.checkItem}>
                      <Text style={[styles.checkDot, checks[c.key] && styles.checkDotOk]}>
                        {checks[c.key] ? '✓' : '○'}
                      </Text>
                      <Text style={[styles.checkLabel, checks[c.key] && styles.checkLabelOk]}>
                        {c.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Confirm Password */}
            <Text style={styles.label}>Confirm Password *</Text>
            <Input
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChangeText={set('confirmPassword')}
              secureTextEntry={!showConfirm}
            />
            {form.confirmPassword.length > 0 && (
              <Text style={[styles.matchLabel, form.password === form.confirmPassword ? styles.matchOk : styles.matchErr]}>
                {form.password === form.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
              </Text>
            )}
            <TouchableOpacity onPress={() => setShowConfirm(s => !s)} style={styles.toggleBtn}>
              <Text style={styles.toggleText}>{showConfirm ? 'Hide' : 'Show'} confirm password</Text>
            </TouchableOpacity>

            {/* Reason */}
            <Text style={styles.label}>Reason for Access <Text style={styles.optional}>(optional)</Text></Text>
            <Input
              placeholder="Brief reason why you need access..."
              value={form.reasonForAccess}
              onChangeText={set('reasonForAccess')}
            />

            {/* Submit */}
            <TouchableOpacity
              style={[styles.registerBtn, loading && styles.registerBtnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.registerBtnText}>Create Account →</Text>
              )}
            </TouchableOpacity>

            {/* Back to Login */}
            <TouchableOpacity style={styles.loginLink} onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.loginLinkText}>
                Already have an account? <Text style={styles.loginLinkBold}>Sign In</Text>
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
  container: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 40 },
  headerSection: { alignItems: 'center', marginBottom: 28 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#4f46e5', alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#4f46e5', shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  logoEmoji: { fontSize: 32 },
  brandName: { fontSize: 26, fontWeight: 'bold', color: 'white' },
  brandTagline: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  card: {
    backgroundColor: 'white', borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, elevation: 8,
  },
  cardTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 6 },
  optional: { fontWeight: '400', color: '#94a3b8' },
  toggleBtn: { alignSelf: 'flex-end', marginBottom: 10, marginTop: -4 },
  toggleText: { color: '#4f46e5', fontSize: 12, fontWeight: '500' },
  // Strength meter
  strengthBox: { backgroundColor: '#f8fafc', borderRadius: 10, padding: 12, marginBottom: 10 },
  strengthBarRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  strengthBar: { flex: 1, height: 5, borderRadius: 3 },
  strengthText: { fontSize: 12, fontWeight: '700', marginLeft: 8, minWidth: 72 },
  checksGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: '45%' },
  checkDot: { fontSize: 12, color: '#cbd5e1', fontWeight: 'bold' },
  checkDotOk: { color: '#22c55e' },
  checkLabel: { fontSize: 11, color: '#94a3b8' },
  checkLabelOk: { color: '#16a34a', fontWeight: '600' },
  // Match label
  matchLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  matchOk: { color: '#22c55e' },
  matchErr: { color: '#ef4444' },
  // Buttons
  registerBtn: {
    backgroundColor: '#4f46e5', padding: 16, borderRadius: 12, alignItems: 'center',
    marginTop: 8, shadowColor: '#4f46e5', shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  registerBtnDisabled: { backgroundColor: '#818cf8' },
  registerBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  loginLink: { marginTop: 18, alignItems: 'center' },
  loginLinkText: { color: '#64748b', fontSize: 14 },
  loginLinkBold: { color: '#4f46e5', fontWeight: '700' },
  footer: { textAlign: 'center', color: '#475569', fontSize: 11, marginTop: 24 },
  // Success screen
  successContainer: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  successEmoji: { fontSize: 72, marginBottom: 16 },
  successTitle: { fontSize: 26, fontWeight: 'bold', color: 'white', marginBottom: 10 },
  successSub: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  successDetail: { backgroundColor: '#1e293b', borderRadius: 14, padding: 18, width: '100%', marginBottom: 28 },
  successLabel: { fontSize: 11, color: '#64748b', fontWeight: '700', textTransform: 'uppercase' },
  successValue: { fontSize: 14, color: 'white', fontWeight: '600', marginTop: 4, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  successHint: { fontSize: 11, color: '#64748b', marginTop: 6, fontStyle: 'italic' },
  backBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  backBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
});
