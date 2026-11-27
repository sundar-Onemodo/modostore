import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface KpiCardProps {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
  subtitle?: string;
  onPress?: () => void;
}

const ACCENTS = {
  indigo: { color: Brand.indigo, bg: Brand.indigoSoft },
  emerald: { color: Brand.emerald, bg: Brand.emeraldSoft },
  amber: { color: Brand.amber, bg: Brand.amberSoft },
  rose: { color: Brand.rose, bg: Brand.roseSoft },
  sky: { color: Brand.sky, bg: Brand.skySoft },
};

export function KpiCard({
  label,
  value,
  icon = 'stats-chart',
  accent = 'indigo',
  subtitle,
  onPress,
}: KpiCardProps) {
  const theme = useTheme();
  const palette = ACCENTS[accent];

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        Shadows.sm,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed && onPress ? 0.86 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <View style={[styles.iconBadge, { backgroundColor: palette.bg }]}>
          <Ionicons name={icon} size={18} color={palette.color} />
        </View>
        <View style={[styles.accentBar, { backgroundColor: palette.color }]} />
      </View>

      <Text style={[styles.value, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[styles.label, { color: theme.textSecondary }]} numberOfLines={2}>
        {label}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentBar: {
    width: 18,
    height: 4,
    borderRadius: 2,
    opacity: 0.75,
  },
  value: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 4,
  },
});
