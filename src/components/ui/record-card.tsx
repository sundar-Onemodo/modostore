import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NormalizedListItem } from '@/types/api';

import { StatusBadge } from './status-badge';

interface RecordCardProps {
  item: NormalizedListItem;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  showChevron?: boolean;
}

export function RecordCard({
  item,
  icon = 'document-text-outline',
  onPress,
  showChevron = false,
}: RecordCardProps) {
  const theme = useTheme();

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
          opacity: pressed && onPress ? 0.88 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBox, { backgroundColor: Brand.indigoSoft }]}>
            <Ionicons name={icon} size={18} color={Brand.indigo} />
          </View>
          <View style={styles.titleBlock}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              {item.title}
            </Text>
            {item.subtitle ? (
              <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.rightTop}>
          {item.amount ? (
            <Text style={[styles.amount, { color: theme.text }]}>{item.amount}</Text>
          ) : null}
          {showChevron ? (
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          ) : null}
        </View>
      </View>

      <View style={styles.badgesRow}>
        <StatusBadge status={item.status} />
        {item.quantity ? (
          <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.tagText, { color: theme.textSecondary }]}>
              {item.quantity}
            </Text>
          </View>
        ) : null}
        {item.date ? (
          <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="time-outline" size={11} color={theme.textMuted} />
            <Text style={[styles.tagText, { color: theme.textSecondary }]}>{item.date}</Text>
          </View>
        ) : null}
        {item.badgeText ? (
          <View style={[styles.tag, { backgroundColor: Brand.amberSoft }]}>
            <Text style={[styles.tagText, { color: Brand.amberDark }]}>{item.badgeText}</Text>
          </View>
        ) : null}
      </View>

      {item.meta.length > 0 ? (
        <View style={[styles.metaGrid, { borderTopColor: theme.border }]}>
          {item.meta.map((m, idx) => (
            <View key={`${m.label}-${idx}`} style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {m.label}
              </Text>
              <Text style={[styles.metaValue, { color: theme.textSecondary }]} numberOfLines={1}>
                {m.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  rightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  amount: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaItem: {
    minWidth: '29%',
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
});
