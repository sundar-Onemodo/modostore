import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface LoadingCardProps {
  message?: string;
}

export function LoadingState({ message = 'Loading live data...' }: LoadingCardProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.centerCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <ActivityIndicator size="large" color={Brand.indigo} />
      <Text style={[styles.title, { color: theme.text, marginTop: 14 }]}>{message}</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        Syncing with ModoStore Admin API
      </Text>
    </View>
  );
}

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'file-tray-outline',
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.centerCard,
        Shadows.sm,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: Brand.indigoSoft }]}>
        <Ionicons name={icon} size={28} color={Brand.indigo} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.85 : 1 }]}>
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.actionBtnText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to Load Data',
  message,
  onRetry,
}: ErrorStateProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.centerCard,
        Shadows.sm,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: Brand.roseSoft }]}>
        <Ionicons name="cloud-offline-outline" size={28} color={Brand.rose} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{message}</Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: Brand.rose, opacity: pressed ? 0.85 : 1 },
          ]}>
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.actionBtnText}>Try Again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centerCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  actionBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.indigo,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
