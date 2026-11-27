import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NormalizedDetail } from '@/types/api';

import { StatusBadge } from './status-badge';

interface DetailViewProps {
  detail: NormalizedDetail;
  typeLabel: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function DetailView({
  detail,
  typeLabel,
  icon = 'receipt-outline',
}: DetailViewProps) {
  const theme = useTheme();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#4F46E5', '#2563EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroCard, Shadows.md]}>
        <View style={styles.heroTop}>
          <View style={styles.heroTypeBadge}>
            <Ionicons name={icon} size={14} color="#FFFFFF" />
            <Text style={styles.heroTypeText}>{typeLabel}</Text>
          </View>
          <StatusBadge status={detail.status} />
        </View>

        <Text style={styles.heroTitle}>{detail.title}</Text>
        {detail.subtitle ? (
          <Text style={styles.heroSubtitle}>{detail.subtitle}</Text>
        ) : null}

        <View style={styles.heroFooter}>
          {detail.date ? (
            <View style={styles.heroMeta}>
              <Text style={styles.heroMetaLabel}>DATE</Text>
              <Text style={styles.heroMetaValue}>{detail.date}</Text>
            </View>
          ) : null}
          {detail.totalAmount ? (
            <View style={[styles.heroMeta, { alignItems: 'flex-end' }]}>
              <Text style={styles.heroMetaLabel}>TOTAL AMOUNT</Text>
              <Text style={styles.heroTotal}>{detail.totalAmount}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Line Items ({detail.lineItems.length})
          </Text>
        </View>

        {detail.lineItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Ionicons name="list-outline" size={22} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No individual line items returned for this record.
            </Text>
          </View>
        ) : (
          detail.lineItems.map((line, index) => (
            <View
              key={`${line.id}-${index}`}
              style={[
                styles.lineCard,
                Shadows.sm,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.lineTop}>
                <View style={styles.lineIndex}>
                  <Text style={styles.lineIndexText}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lineName, { color: theme.text }]}>{line.name}</Text>
                  {line.sku ? (
                    <Text style={[styles.lineSku, { color: theme.textMuted }]}>
                      SKU: {line.sku}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.lineTotal, { color: theme.text }]}>{line.total}</Text>
              </View>

              <View style={[styles.lineMetaRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.lineMeta, { color: theme.textSecondary }]}>
                  Qty: <Text style={{ fontWeight: '700', color: theme.text }}>{line.quantity}</Text>
                </Text>
                {line.unitPrice ? (
                  <Text style={[styles.lineMeta, { color: theme.textSecondary }]}>
                    Rate: <Text style={{ fontWeight: '700', color: theme.text }}>{line.unitPrice}</Text>
                  </Text>
                ) : null}
                {line.tax ? (
                  <Text style={[styles.lineMeta, { color: theme.textSecondary }]}>
                    Tax: <Text style={{ fontWeight: '700', color: theme.text }}>{line.tax}</Text>
                  </Text>
                ) : null}
              </View>
            </View>
          ))
        )}
      </View>

      {detail.fields.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 10 }]}>
            Record Metadata
          </Text>
          <View
            style={[
              styles.metaCard,
              Shadows.sm,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            {detail.fields.map((field, idx) => (
              <View
                key={`${field.label}-${idx}`}
                style={[
                  styles.fieldRow,
                  idx < detail.fields.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.border,
                  },
                ]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {field.label}
                </Text>
                <Text style={[styles.fieldValue, { color: theme.text }]} numberOfLines={2}>
                  {field.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 18,
  },
  heroCard: {
    borderRadius: Radius.xl,
    padding: 20,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  heroTypeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    color: '#E0E7FF',
    fontSize: 14,
    marginTop: 4,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
  },
  heroMeta: {
    gap: 2,
  },
  heroMetaLabel: {
    color: '#C7D2FE',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroMetaValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  heroTotal: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  lineCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lineIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Brand.indigoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineIndexText: {
    color: Brand.indigo,
    fontSize: 12,
    fontWeight: '800',
  },
  lineName: {
    fontSize: 14,
    fontWeight: '700',
  },
  lineSku: {
    fontSize: 11,
    marginTop: 2,
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  lineMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lineMeta: {
    fontSize: 12,
  },
  metaCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  fieldValue: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
});
