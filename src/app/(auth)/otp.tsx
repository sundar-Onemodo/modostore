import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated as RNAnimated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  clearAuthError,
  requestLoginOtp,
  resetOtpSession,
  setOtpError,
  verifyLoginOtp,
} from '@/store/slices/authSlice';
import { showModal } from '@/store/slices/modalSlice';
import { formatCountdown } from '@/utils/date';

const OTP_LENGTH = 6;

export default function OtpVerificationScreen() {
  const dispatch = useAppDispatch();
  const { challenge, pendingMobile, otpExpiresAt, verifyLoading, loginLoading, error } =
    useAppSelector((s) => s.auth);

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    otpExpiresAt ? Math.max(0, Math.floor((otpExpiresAt - Date.now()) / 1000)) : 600
  );
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const lastSubmittedCodeRef = useRef<string>('');
  const [shakeX] = useState(() => new RNAnimated.Value(0));

  const triggerShake = useCallback(() => {
    RNAnimated.sequence([
      RNAnimated.timing(shakeX, { toValue: -9, duration: 55, useNativeDriver: true }),
      RNAnimated.timing(shakeX, { toValue: 9, duration: 55, useNativeDriver: true }),
      RNAnimated.timing(shakeX, { toValue: -7, duration: 55, useNativeDriver: true }),
      RNAnimated.timing(shakeX, { toValue: 7, duration: 55, useNativeDriver: true }),
      RNAnimated.timing(shakeX, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeX]);

  useEffect(() => {
    if (!challenge) {
      router.replace('/(auth)/login');
    }
  }, [challenge]);

  useEffect(() => {
    const updateTimer = () => {
      if (!otpExpiresAt) {
        setSecondsLeft(0);
        return;
      }
      const remaining = Math.max(0, Math.floor((otpExpiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [otpExpiresAt]);

  const submitOtp = useCallback(
    async (code: string) => {
      if (!challenge) {
        dispatch(
          showModal({
            variant: 'error',
            title: 'Session Missing',
            message: 'Login challenge expired. Please request a new OTP.',
          })
        );
        return;
      }
      if (secondsLeft <= 0) {
        dispatch(setOtpError('OTP has expired. Please tap Resend OTP to receive a new code.'));
        triggerShake();
        return;
      }
      if (!/^\d{6}$/.test(code)) {
        dispatch(setOtpError('Please enter all 6 numeric digits of your OTP.'));
        triggerShake();
        return;
      }
      if (verifyLoading || lastSubmittedCodeRef.current === code) return;

      lastSubmittedCodeRef.current = code;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

      const result = await dispatch(verifyLoginOtp({ challenge, otp: code }));
      if (verifyLoginOtp.fulfilled.match(result)) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        router.replace('/(drawer)');
      } else {
        lastSubmittedCodeRef.current = '';
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        triggerShake();
        const err = result.payload;
        if (err?.isRateLimited || err?.isNetworkError) {
          dispatch(
            showModal({
              variant: 'error',
              title: err.isRateLimited ? 'Too Many Requests' : 'Network Error',
              message: err.message,
            })
          );
        }
      }
    },
    [challenge, dispatch, secondsLeft, triggerShake, verifyLoading]
  );

  const handleDigitChange = (text: string, index: number) => {
    const clean = text.replace(/[^\d]/g, '');
    if (error) dispatch(clearAuthError());

    if (clean.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      clean
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((char, idx) => {
          next[idx] = char;
        });
      setDigits(next);
      const joined = next.join('');
      if (joined.length === OTP_LENGTH) {
        inputRefs.current[OTP_LENGTH - 1]?.blur();
        submitOtp(joined);
      } else {
        const focusIdx = Math.min(clean.length, OTP_LENGTH - 1);
        inputRefs.current[focusIdx]?.focus();
      }
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);

    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (joined.length === OTP_LENGTH && next.every((d) => d.length === 1)) {
      inputRefs.current[index]?.blur();
      submitOtp(joined);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (!pendingMobile) {
      router.replace('/(auth)/login');
      return;
    }
    dispatch(clearAuthError());
    lastSubmittedCodeRef.current = '';
    setDigits(Array(OTP_LENGTH).fill(''));

    const res = await dispatch(requestLoginOtp({ mobile: pendingMobile }));
    if (requestLoginOtp.fulfilled.match(res)) {
      dispatch(
        showModal({
          variant: 'success',
          title: 'OTP Resent',
          message: `A fresh 6-digit verification code has been sent via WhatsApp to ${pendingMobile}.`,
        })
      );
      setTimeout(() => inputRefs.current[0]?.focus(), 200);
    } else if (res.payload) {
      dispatch(
        showModal({
          variant: 'error',
          title: 'Resend Failed',
          message: res.payload.message,
        })
      );
    }
  };

  const handleChangeNumber = () => {
    dispatch(resetOtpSession());
    router.replace('/(auth)/login');
  };

  const isExpired = secondsLeft <= 0;
  const fullCode = digits.join('');

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#F8FAFF', '#EEF2FF', '#E8EEFA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Pressable onPress={handleChangeNumber} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={18} color="#0F172A" />
              <Text style={styles.backText}>Change Number</Text>
            </Pressable>

            <Animated.View
              entering={FadeInDown.duration(400)}
              style={[styles.card, Shadows.md]}>
              <View style={styles.waCircle}>
                <Ionicons name="logo-whatsapp" size={28} color="#16A34A" />
              </View>

              <Text style={styles.title}>Verify WhatsApp OTP</Text>
              <Text style={styles.subtitle}>
                Enter the 6-digit code sent to{' '}
                <Text style={styles.mobileHighlight}>{pendingMobile || 'your mobile'}</Text>
              </Text>

              <RNAnimated.View
                style={[styles.otpRow, { transform: [{ translateX: shakeX }] }]}>
                {digits.map((digit, index) => {
                  const hasValue = Boolean(digit);
                  return (
                    <TextInput
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      value={digit}
                      onChangeText={(txt) => handleDigitChange(txt, index)}
                      onKeyPress={({ nativeEvent }) =>
                        handleKeyPress(nativeEvent.key, index)
                      }
                      keyboardType="number-pad"
                      maxLength={index === 0 ? OTP_LENGTH : 1}
                      textContentType="oneTimeCode"
                      autoFocus={index === 0}
                      editable={!verifyLoading}
                      style={[
                        styles.otpBox,
                        hasValue && styles.otpBoxFilled,
                        error ? styles.otpBoxError : null,
                      ]}
                    />
                  );
                })}
              </RNAnimated.View>

              {error ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={Brand.roseDark} />
                  <Text style={styles.errorText}>{error.message}</Text>
                </View>
              ) : null}

              <View style={styles.timerCard}>
                <Ionicons
                  name={isExpired ? 'time-outline' : 'hourglass-outline'}
                  size={16}
                  color={isExpired ? Brand.roseDark : '#15803D'}
                />
                {isExpired ? (
                  <Text style={[styles.timerText, { color: Brand.roseDark }]}>
                    OTP expired after 10 minutes
                  </Text>
                ) : (
                  <Text style={styles.timerText}>
                    Code expires in{' '}
                    <Text style={styles.timerDigits}>{formatCountdown(secondsLeft)}</Text>
                  </Text>
                )}
              </View>

              <Pressable
                onPress={() => submitOtp(fullCode)}
                disabled={verifyLoading || fullCode.length !== OTP_LENGTH}
                style={({ pressed }) => [
                  styles.verifyWrap,
                  {
                    opacity:
                      verifyLoading || fullCode.length !== OTP_LENGTH
                        ? 0.55
                        : pressed
                          ? 0.88
                          : 1,
                  },
                ]}>
                <LinearGradient
                  colors={['#6366F1', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.verifyBtn}>
                  {verifyLoading ? (
                    <>
                      <ActivityIndicator color="#FFFFFF" size="small" />
                      <Text style={styles.verifyText}>Verifying OTP...</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.verifyText}>Verify & Continue</Text>
                      <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              {isExpired ? (
                <Pressable
                  onPress={handleResend}
                  disabled={loginLoading}
                  style={({ pressed }) => [
                    styles.resendBtn,
                    { opacity: pressed || loginLoading ? 0.8 : 1 },
                  ]}>
                  {loginLoading ? (
                    <ActivityIndicator size="small" color="#15803D" />
                  ) : (
                    <>
                      <Ionicons name="refresh" size={16} color="#15803D" />
                      <Text style={styles.resendText}>Resend OTP via WhatsApp</Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Text style={styles.autoVerifyHint}>
                  Verification starts automatically on entering the 6th digit.
                </Text>
              )}
            </Animated.View>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 22,
    alignItems: 'center',
  },
  waCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#0F172A',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 22,
  },
  mobileHighlight: {
    color: '#0F172A',
    fontWeight: '700',
  },
  otpRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    width: '100%',
    marginBottom: 16,
  },
  otpBox: {
    width: 45,
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    color: '#0F172A',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  otpBoxFilled: {
    borderColor: Brand.indigo,
    backgroundColor: '#EEF2FF',
  },
  otpBoxError: {
    borderColor: Brand.rose,
    backgroundColor: '#FEF2F2',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '100%',
    marginBottom: 14,
  },
  errorText: {
    color: Brand.roseDark,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  timerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    marginBottom: 18,
  },
  timerText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
  },
  timerDigits: {
    color: '#15803D',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  verifyWrap: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  verifyBtn: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  verifyText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resendBtn: {
    marginTop: 14,
    width: '100%',
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resendText: {
    color: '#15803D',
    fontSize: 14,
    fontWeight: '700',
  },
  autoVerifyHint: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 14,
  },
});
