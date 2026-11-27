import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { clearAuthError, requestLoginOtp } from '@/store/slices/authSlice';
import { showModal } from '@/store/slices/modalSlice';

export default function LoginScreen() {
  const dispatch = useAppDispatch();
  const { loginLoading, error } = useAppSelector((s) => s.auth);

  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const sanitizePhone = (val: string) => val.replace(/[^\d]/g, '');

  const handleSendOtp = async () => {
    setLocalError(null);
    dispatch(clearAuthError());

    const cleanCode = countryCode.trim().startsWith('+')
      ? countryCode.trim()
      : `+${countryCode.trim().replace(/[^\d]/g, '')}`;
    const cleanDigits = sanitizePhone(phoneNumber);

    if (!/^\+\d{1,4}$/.test(cleanCode)) {
      setLocalError('Enter a valid country code (e.g. +91).');
      return;
    }
    if (cleanDigits.length < 7 || cleanDigits.length > 15) {
      setLocalError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const fullMobile = `${cleanCode}${cleanDigits}`;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    const result = await dispatch(requestLoginOtp({ mobile: fullMobile }));
    if (requestLoginOtp.fulfilled.match(result)) {
      router.push('/(auth)/otp');
    } else if (result.payload) {
      const errMsg = result.payload.message;
      if (result.payload.isRateLimited || result.payload.isNetworkError) {
        dispatch(
          showModal({
            variant: 'error',
            title: result.payload.isRateLimited ? 'Too Many Attempts' : 'Connection Error',
            message: errMsg,
          })
        );
      } else {
        setLocalError(errMsg);
      }
    }
  };

  const displayError = localError || error?.message || null;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#F8FAFF', '#EEF2FF', '#E8EEFA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.orbTop} />
      <View style={styles.orbBottom} />

      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Animated.View entering={FadeInUp.duration(500)} style={styles.brandBlock}>
              <LinearGradient
                colors={['#6366F1', '#4F46E5']}
                style={[styles.logoBox, Shadows.md]}>
                <Ionicons name="storefront" size={32} color="#FFFFFF" />
              </LinearGradient>
              <Text style={styles.brandTitle}>ModoStore</Text>
              <Text style={styles.brandSubtitle}>EXECUTIVE ADMIN PORTAL</Text>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(100).duration(500)}
              style={[styles.card, Shadows.md]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Sign in with Mobile</Text>
                <Text style={styles.cardDesc}>
                  Enter your registered admin mobile number to receive a 6-digit OTP on WhatsApp.
                </Text>
              </View>

              <View style={styles.whatsappBadge}>
                <Ionicons name="logo-whatsapp" size={16} color="#16A34A" />
                <Text style={styles.whatsappText}>
                  6-digit verification code • Valid for 10 minutes
                </Text>
              </View>

              <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
              <View
                style={[
                  styles.phoneRow,
                  displayError ? styles.phoneRowError : null,
                ]}>
                <TextInput
                  value={countryCode}
                  onChangeText={(txt) => {
                    setCountryCode(txt);
                    setLocalError(null);
                  }}
                  style={styles.codeInput}
                  keyboardType="phone-pad"
                  maxLength={5}
                  placeholder="+91"
                  placeholderTextColor="#94A3B8"
                />
                <View style={styles.divider} />
                <TextInput
                  value={phoneNumber}
                  onChangeText={(txt) => {
                    setPhoneNumber(sanitizePhone(txt));
                    setLocalError(null);
                    if (error) dispatch(clearAuthError());
                  }}
                  style={styles.numberInput}
                  keyboardType="number-pad"
                  maxLength={15}
                  placeholder="98765 43210"
                  placeholderTextColor="#94A3B8"
                  returnKeyType="done"
                  onSubmitEditing={handleSendOtp}
                />
                {phoneNumber.length > 0 ? (
                  <Pressable onPress={() => setPhoneNumber('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color="#94A3B8" />
                  </Pressable>
                ) : null}
              </View>

              {displayError ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color={Brand.roseDark} />
                  <Text style={styles.errorText}>{displayError}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleSendOtp}
                disabled={loginLoading}
                style={({ pressed }) => [
                  styles.submitWrap,
                  { opacity: pressed || loginLoading ? 0.86 : 1 },
                ]}>
                <LinearGradient
                  colors={['#6366F1', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitBtn}>
                  {loginLoading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.submitText}>Send WhatsApp OTP</Text>
                      <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </Animated.View>

            <View style={styles.footerNote}>
              <Ionicons name="shield-checkmark-outline" size={15} color="#64748B" />
              <Text style={styles.footerText}>
                Secured by ModoStore Token Auth • Multi-Entity Admin
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4F7FC',
  },
  flex: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  orbTop: {
    position: 'absolute',
    top: -90,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(79, 70, 229, 0.08)',
  },
  orbBottom: {
    position: 'absolute',
    bottom: -100,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandTitle: {
    color: '#0F172A',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    color: Brand.indigo,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 22,
  },
  cardHeader: {
    marginBottom: 14,
  },
  cardTitle: {
    color: '#0F172A',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  cardDesc: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 5,
  },
  whatsappBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 20,
  },
  whatsappText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputLabel: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: Radius.lg,
    height: 54,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  phoneRowError: {
    borderColor: Brand.rose,
    backgroundColor: '#FEF2F2',
  },
  codeInput: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    width: 48,
    textAlign: 'center',
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 10,
  },
  numberInput: {
    flex: 1,
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: {
    color: Brand.roseDark,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  submitWrap: {
    marginTop: 4,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  submitBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 22,
  },
  footerText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
});
