import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Updates from 'expo-updates';
import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { logoutUser } from '@/store/slices/authSlice';
import { hideModal } from '@/store/slices/modalSlice';

const VARIANT_META = {
  info: {
    icon: 'information-circle' as const,
    color: Brand.sky,
    bg: Brand.skySoft,
  },
  success: {
    icon: 'checkmark-circle' as const,
    color: Brand.emerald,
    bg: Brand.emeraldSoft,
  },
  warning: {
    icon: 'warning' as const,
    color: Brand.amber,
    bg: Brand.amberSoft,
  },
  error: {
    icon: 'alert-circle' as const,
    color: Brand.rose,
    bg: Brand.roseSoft,
  },
  confirm: {
    icon: 'help-circle' as const,
    color: Brand.indigo,
    bg: Brand.indigoSoft,
  },
};

export function AppModal() {
  const dispatch = useAppDispatch();
  const theme = useTheme();
  const modal = useAppSelector((s) => s.modal);
  const meta = VARIANT_META[modal.variant];

  useEffect(() => {
    if (modal.visible) {
      if (modal.variant === 'error') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      } else if (modal.variant === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    }
  }, [modal.visible, modal.variant]);

  const handleConfirm = () => {
    const actionId = modal.actionId;
    dispatch(hideModal());
    if (actionId === 'LOGOUT_CONFIRM') {
      dispatch(logoutUser());
    } else if (actionId === 'OTA_RELOAD_CONFIRM') {
      Updates.reloadAsync().catch(() => {});
    }
  };

  const handleClose = () => {
    dispatch(hideModal());
  };

  const isConfirm = modal.variant === 'confirm' || Boolean(modal.cancelLabel);

  return (
    <Modal
      visible={modal.visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <Animated.View entering={FadeIn.duration(160)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <Animated.View
          entering={ZoomIn.duration(200).springify()}
          style={[
            styles.card,
            Shadows.lg,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}>
          <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
            <Ionicons name={meta.icon} size={30} color={meta.color} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{modal.title}</Text>
          <Text style={[styles.message, { color: theme.textSecondary }]}>{modal.message}</Text>

          <View style={styles.actions}>
            {isConfirm && (
              <Pressable
                onPress={handleClose}
                style={({ pressed }) => [
                  styles.btn,
                  styles.secondaryBtn,
                  {
                    borderColor: theme.borderStrong,
                    backgroundColor: theme.backgroundElement,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={[styles.btnText, { color: theme.text }]}>
                  {modal.cancelLabel || 'Cancel'}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleConfirm}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor:
                    modal.actionId === 'LOGOUT_CONFIRM' || modal.variant === 'error'
                      ? Brand.rose
                      : Brand.indigo,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <Text style={[styles.btnText, { color: '#FFFFFF' }]}>
                {modal.confirmLabel || 'OK'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    borderWidth: 1,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
