import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DashboardBreakdown } from '@/services/normalizers';
import { formatCurrency, formatNumber } from '@/utils/date';

interface SalesPurchaseBarChartProps {
  data: DashboardBreakdown;
  loading?: boolean;
}

type ChartMetricMode = 'amount' | 'count';

function formatCompactValue(value: number, mode: ChartMetricMode): string {
  if (mode === 'count') {
    return formatNumber(Math.round(value));
  }
  if (value === 0) return '₹0';
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${Math.round(value)}`;
}

const CHART_HEIGHT = 172;

export function SalesPurchaseBarChart({ data, loading }: SalesPurchaseBarChartProps) {
  const theme = useTheme();
  const [mode, setMode] = useState<ChartMetricMode>('amount');

  const salesCash = mode === 'amount' ? data.sales.cash.amount : data.sales.cash.count;
  const salesCredit = mode === 'amount' ? data.sales.credit.amount : data.sales.credit.count;
  const purchaseCash = mode === 'amount' ? data.purchase.cash.amount : data.purchase.cash.count;
  const purchaseCredit =
    mode === 'amount' ? data.purchase.credit.amount : data.purchase.credit.count;

  const rawMax = Math.max(salesCash, salesCredit, purchaseCash, purchaseCredit, 1);
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => rawMax * ratio);

  const getBarHeight = (val: number) => {
    if (val <= 0) return 6;
    return Math.max(14, Math.round((val / rawMax) * CHART_HEIGHT));
  };

  const groups = [
    {
      key: 'sales',
      title: 'Sales',
      cashVal: salesCash,
      creditVal: salesCredit,
    },
    {
      key: 'purchase',
      title: 'Purchase',
      cashVal: purchaseCash,
      creditVal: purchaseCredit,
    },
  ];

  return (
    <View
      style={[
        styles.card,
        Shadows.sm,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <View style={styles.titleIcon}>
              <Ionicons name="bar-chart" size={16} color={Brand.indigo} />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>Sales vs Purchase</Text>
          </View>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Cash & Credit breakdown{loading ? ' • Syncing...' : ''}
          </Text>
        </View>

        <View style={[styles.toggleWrap, { backgroundColor: theme.backgroundElement }]}>
          <Pressable
            onPress={() => setMode('amount')}
            style={[styles.toggleBtn, mode === 'amount' && styles.toggleBtnActive]}>
            <Text
              style={[
                styles.toggleText,
                { color: mode === 'amount' ? '#FFFFFF' : theme.textSecondary },
              ]}>
              Amount
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('count')}
            style={[styles.toggleBtn, mode === 'count' && styles.toggleBtnActive]}>
            <Text
              style={[
                styles.toggleText,
                { color: mode === 'count' ? '#FFFFFF' : theme.textSecondary },
              ]}>
              Count
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Brand.emerald }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Cash</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Brand.indigo }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Credit</Text>
        </View>
      </View>

      <View style={styles.chartBody}>
        <View style={styles.yAxis}>
          {yTicks.map((tick, idx) => (
            <Text key={idx} style={[styles.yTickText, { color: theme.textMuted }]}>
              {formatCompactValue(tick, mode)}
            </Text>
          ))}
        </View>

        <View style={styles.plotArea}>
          <View style={styles.gridOverlay} pointerEvents="none">
            {yTicks.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.gridLine,
                  {
                    borderColor: idx === yTicks.length - 1 ? theme.borderStrong : theme.border,
                  },
                ]}
              />
            ))}
          </View>

          <View style={styles.groupsRow}>
            {groups.map((grp) => (
              <View key={grp.key} style={styles.groupCol}>
                <View style={styles.barsPair}>
                  <View style={styles.barWrap}>
                    <Text
                      style={[styles.barValue, { color: Brand.emeraldDark }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit>
                      {formatCompactValue(grp.cashVal, mode)}
                    </Text>
                    <LinearGradient
                      colors={['#34D399', '#10B981']}
                      style={[styles.bar, { height: getBarHeight(grp.cashVal) }]}
                    />
                  </View>

                  <View style={styles.barWrap}>
                    <Text
                      style={[styles.barValue, { color: Brand.indigo }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit>
                      {formatCompactValue(grp.creditVal, mode)}
                    </Text>
                    <LinearGradient
                      colors={['#818CF8', '#4F46E5']}
                      style={[styles.bar, { height: getBarHeight(grp.creditVal) }]}
                    />
                  </View>
                </View>

                <Text style={[styles.groupLabel, { color: theme.text }]}>{grp.title}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={[styles.summaryGrid, { borderTopColor: theme.border }]}>
        <View style={[styles.summaryBox, { backgroundColor: '#F8FAFC', borderColor: theme.border }]}>
          <View style={styles.summaryTop}>
            <Text style={[styles.summaryHeading, { color: theme.text }]}>Sales</Text>
            <Text style={[styles.summaryCountBadge, { color: Brand.emeraldDark }]}>
              {formatNumber(data.sales.totalCount)} total
            </Text>
          </View>
          <Text style={[styles.summaryAmount, { color: theme.text }]} numberOfLines={1}>
            {formatCurrency(data.sales.totalAmount)}
          </Text>
          <Text style={[styles.summarySplit, { color: theme.textSecondary }]} numberOfLines={1}>
            Cash: {formatNumber(data.sales.cash.count)} ({formatCompactValue(data.sales.cash.amount, 'amount')})
          </Text>
          <Text style={[styles.summarySplit, { color: theme.textSecondary }]} numberOfLines={1}>
            Credit: {formatNumber(data.sales.credit.count)} ({formatCompactValue(data.sales.credit.amount, 'amount')})
          </Text>
        </View>

        <View style={[styles.summaryBox, { backgroundColor: '#F8FAFC', borderColor: theme.border }]}>
          <View style={styles.summaryTop}>
            <Text style={[styles.summaryHeading, { color: theme.text }]}>Purchase</Text>
            <Text style={[styles.summaryCountBadge, { color: Brand.indigo }]}>
              {formatNumber(data.purchase.totalCount)} total
            </Text>
          </View>
          <Text style={[styles.summaryAmount, { color: theme.text }]} numberOfLines={1}>
            {formatCurrency(data.purchase.totalAmount)}
          </Text>
          <Text style={[styles.summarySplit, { color: theme.textSecondary }]} numberOfLines={1}>
            Cash: {formatNumber(data.purchase.cash.count)} ({formatCompactValue(data.purchase.cash.amount, 'amount')})
          </Text>
          <Text style={[styles.summarySplit, { color: theme.textSecondary }]} numberOfLines={1}>
            Credit: {formatNumber(data.purchase.credit.count)} ({formatCompactValue(data.purchase.credit.amount, 'amount')})
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Brand.indigoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  toggleWrap: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radius.pill,
  },
  toggleBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  toggleBtnActive: {
    backgroundColor: Brand.indigo,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  yAxis: {
    width: 50,
    height: CHART_HEIGHT + 24,
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 24,
    paddingRight: 6,
  },
  yTickText: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  plotArea: {
    flex: 1,
    height: CHART_HEIGHT + 46,
    position: 'relative',
  },
  gridOverlay: {
    position: 'absolute',
    top: 22,
    left: 0,
    right: 0,
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
  },
  gridLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
  groupsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingTop: 4,
  },
  groupCol: {
    alignItems: 'center',
    flex: 1,
  },
  barsPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    height: CHART_HEIGHT + 18,
  },
  barWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 42,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    width: 30,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  groupLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryBox: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryHeading: {
    fontSize: 13,
    fontWeight: '800',
  },
  summaryCountBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  summaryAmount: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  summarySplit: {
    fontSize: 11,
    fontWeight: '500',
  },
});
