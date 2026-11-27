import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DateRangeBar } from '@/components/ui/date-range-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { EntitySwitcherModal } from '@/components/ui/entity-switcher-modal';
import { KpiCard } from '@/components/ui/kpi-card';
import { RecordCard } from '@/components/ui/record-card';
import { Brand, MaxContentWidth, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { extractDashboardData, normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchProfile } from '@/store/slices/authSlice';
import { fetchEntities, selectEntity } from '@/store/slices/filtersSlice';
import { showModal } from '@/store/slices/modalSlice';
import {
  fetchDashboard,
  fetchOrders,
  fetchOutstanding,
  fetchPoApprovals,
  fetchProducts,
  fetchPurchaseOrders,
  fetchSales,
  fetchStock,
} from '@/store/slices/operationsSlice';
import { formatCurrency, formatDisplayDate, formatNumber } from '@/utils/date';

const METRIC_ICONS: (keyof typeof Ionicons.glyphMap)[] = [
  'cash-outline',
  'receipt-outline',
  'trending-up-outline',
  'cube-outline',
  'people-outline',
  'stats-chart-outline',
];

export default function DashboardScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { entityId, fromDate, toDate, entities } = useAppSelector((s) => s.filters);
  const {
    dashboard,
    orders,
    sales,
    products,
    stock,
    outstanding,
    purchaseOrders,
    poApprovals,
  } = useAppSelector((s) => s.operations);
  const [entityModalVisible, setEntityModalVisible] = useState(false);

  const effectiveEntityId = entityId ?? user?.entity_id ?? 1;

  const loadDashboard = useCallback(() => {
    const rangeParams = {
      entity_id: effectiveEntityId,
      from_date: fromDate,
      to_date: toDate,
    };
    dispatch(fetchDashboard(rangeParams));
    dispatch(fetchOrders(rangeParams));
    dispatch(fetchSales(rangeParams));
    dispatch(fetchProducts(rangeParams));
    dispatch(fetchOutstanding(rangeParams));
    dispatch(fetchPurchaseOrders(rangeParams));
    dispatch(fetchStock({ entity_id: effectiveEntityId }));
    dispatch(fetchPoApprovals({ ...rangeParams, status: 'Pending' }));
  }, [dispatch, effectiveEntityId, fromDate, toDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    dispatch(fetchEntities({ entity_id: effectiveEntityId }));
    dispatch(fetchProfile());
  }, [dispatch, effectiveEntityId]);

  const activeEntity = entities.find((e) => String(e.id) === String(effectiveEntityId));

  const parsedDashboard = useMemo(
    () =>
      dashboard.data
        ? extractDashboardData(dashboard.data)
        : { metrics: [], groups: [], lists: [] },
    [dashboard.data]
  );

  const orderItems = useMemo(
    () => (orders.data ? normalizeListItems(orders.data, 'orders') : []),
    [orders.data]
  );
  const salesItems = useMemo(
    () => (sales.data ? normalizeListItems(sales.data, 'sales') : []),
    [sales.data]
  );
  const productItems = useMemo(
    () => (products.data ? normalizeListItems(products.data, 'products') : []),
    [products.data]
  );
  const stockItems = useMemo(
    () => (stock.data ? normalizeListItems(stock.data, 'stock') : []),
    [stock.data]
  );
  const outstandingItems = useMemo(
    () => (outstanding.data ? normalizeListItems(outstanding.data, 'outstanding') : []),
    [outstanding.data]
  );
  const purchaseOrderItems = useMemo(
    () => (purchaseOrders.data ? normalizeListItems(purchaseOrders.data, 'purchaseOrders') : []),
    [purchaseOrders.data]
  );
  const pendingApprovalItems = useMemo(
    () => (poApprovals.data ? normalizeListItems(poApprovals.data, 'approvals') : []),
    [poApprovals.data]
  );

  const orderTotal = useMemo(
    () => orderItems.reduce((sum, item) => sum + (item.rawAmount ?? 0), 0),
    [orderItems]
  );
  const salesTotal = useMemo(
    () => salesItems.reduce((sum, item) => sum + (item.rawAmount ?? 0), 0),
    [salesItems]
  );
  const purchaseOrderTotal = useMemo(
    () => purchaseOrderItems.reduce((sum, item) => sum + (item.rawAmount ?? 0), 0),
    [purchaseOrderItems]
  );
  const outstandingTotal = useMemo(
    () => outstandingItems.reduce((sum, item) => sum + (item.rawAmount ?? 0), 0),
    [outstandingItems]
  );
  const lowStockItems = useMemo(
    () =>
      stockItems.filter((item) => {
        const s = (item.status || '').toLowerCase();
        return s.includes('low') || s.includes('out');
      }),
    [stockItems]
  );

  const heroPrimaryValue =
    parsedDashboard.metrics[0]?.value ??
    (salesItems.length > 0
      ? formatCurrency(salesTotal)
      : dashboard.loading
        ? '...'
        : formatNumber(orderItems.length));
  const heroPrimaryLabel =
    parsedDashboard.metrics[0]?.label ??
    (salesItems.length > 0 ? 'Sales Revenue' : 'Total Orders');

  const heroSecondaryValue =
    parsedDashboard.metrics[1]?.value ??
    (orderItems.length > 0
      ? formatNumber(orderItems.length)
      : dashboard.loading
        ? '...'
        : '0');
  const heroSecondaryLabel = parsedDashboard.metrics[1]?.label ?? 'Total Orders';

  const recentOrders = orderItems.slice(0, 3);
  const recentPurchaseOrders = purchaseOrderItems.slice(0, 3);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={dashboard.loading && Boolean(dashboard.data)}
            onRefresh={loadDashboard}
            tintColor={Brand.indigo}
          />
        }>
        <View style={styles.container}>
          <Animated.View entering={FadeInDown.duration(350)}>
            <LinearGradient
              colors={['#4F46E5', '#4338CA', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.heroCard, Shadows.lg]}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroGreeting}>
                    Hello, {user?.user_name || 'Admin'}
                  </Text>
                  <Text style={styles.heroSub}>
                    {activeEntity ? activeEntity.name : 'Active Store'} •{' '}
                    {formatDisplayDate(fromDate)} – {formatDisplayDate(toDate)}
                  </Text>
                </View>

                <Pressable
                  onPress={loadDashboard}
                  style={({ pressed }) => [
                    styles.heroRefreshBtn,
                    { opacity: pressed ? 0.75 : 1 },
                  ]}>
                  <Ionicons name="refresh" size={18} color="#FFFFFF" />
                </Pressable>
              </View>

              <View style={styles.heroStatsRow}>
                <View style={styles.heroStatItem}>
                  <Text style={styles.heroStatLabel}>PRIMARY KPI</Text>
                  <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit>
                    {heroPrimaryValue}
                  </Text>
                  <Text style={styles.heroStatCaption} numberOfLines={1}>
                    {heroPrimaryLabel}
                  </Text>
                </View>

                <View style={styles.heroDivider} />

                <View style={styles.heroStatItem}>
                  <Text style={styles.heroStatLabel}>SECONDARY KPI</Text>
                  <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit>
                    {heroSecondaryValue}
                  </Text>
                  <Text style={styles.heroStatCaption} numberOfLines={1}>
                    {heroSecondaryLabel}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          <DateRangeBar onOpenEntitySwitcher={() => setEntityModalVisible(true)} />

          {dashboard.loading &&
          !dashboard.data &&
          orderItems.length === 0 &&
          purchaseOrderItems.length === 0 ? (
            <LoadingState message="Loading Executive Dashboard..." />
          ) : dashboard.error &&
            !dashboard.data &&
            orderItems.length === 0 &&
            purchaseOrderItems.length === 0 ? (
            <ErrorState message={dashboard.error.message} onRetry={loadDashboard} />
          ) : (
            <>
              {/* Clickable Live Summary Cards -> Redirect to each Screen */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Operations Overview
                </Text>
                <View style={styles.kpiGrid}>
                  <KpiCard
                    label="View Orders"
                    value={orders.loading && !orders.data ? '...' : formatNumber(orderItems.length)}
                    subtitle={
                      orderTotal > 0 ? `${formatCurrency(orderTotal)} • Open` : 'Tap to open orders'
                    }
                    icon="receipt-outline"
                    accent="indigo"
                    onPress={() => router.push('/(drawer)/orders')}
                  />
                  <KpiCard
                    label="Purchase Orders"
                    value={
                      purchaseOrders.loading && !purchaseOrders.data
                        ? '...'
                        : formatNumber(purchaseOrderItems.length)
                    }
                    subtitle={
                      purchaseOrderTotal > 0
                        ? `${formatCurrency(purchaseOrderTotal)} • Open`
                        : 'Tap to open POs'
                    }
                    icon="cart-outline"
                    accent="sky"
                    onPress={() => router.push('/(drawer)/purchase-orders')}
                  />
                  <KpiCard
                    label="Sales Report"
                    value={
                      sales.loading && !sales.data
                        ? '...'
                        : salesTotal > 0
                          ? formatCurrency(salesTotal)
                          : formatNumber(salesItems.length)
                    }
                    subtitle={`${formatNumber(salesItems.length)} invoices • Open`}
                    icon="trending-up-outline"
                    accent="emerald"
                    onPress={() => router.push('/(drawer)/(tabs)/sales')}
                  />
                  <KpiCard
                    label="PO Approvals"
                    value={
                      poApprovals.loading && !poApprovals.data
                        ? '...'
                        : formatNumber(pendingApprovalItems.length)
                    }
                    subtitle="Pending review • Open"
                    icon="checkmark-done-circle-outline"
                    accent="amber"
                    onPress={() => router.push('/(drawer)/po-approvals')}
                  />
                  <KpiCard
                    label="Assigned Entities"
                    value={formatNumber(entities.length)}
                    subtitle={activeEntity ? activeEntity.name : 'Tap to manage'}
                    icon="business-outline"
                    accent="indigo"
                    onPress={() => router.push('/(drawer)/entities')}
                  />
                  <KpiCard
                    label="Outstanding"
                    value={
                      outstanding.loading && !outstanding.data
                        ? '...'
                        : formatCurrency(outstandingTotal)
                    }
                    subtitle={`${formatNumber(outstandingItems.length)} customers • Open`}
                    icon="wallet-outline"
                    accent="rose"
                    onPress={() => router.push('/(drawer)/(tabs)/outstanding')}
                  />
                  <KpiCard
                    label="Products"
                    value={
                      products.loading && !products.data
                        ? '...'
                        : formatNumber(productItems.length)
                    }
                    subtitle="Catalog items • Open"
                    icon="cube-outline"
                    accent="indigo"
                    onPress={() => router.push('/(drawer)/products')}
                  />
                  <KpiCard
                    label="Current Stock"
                    value={stock.loading && !stock.data ? '...' : formatNumber(stockItems.length)}
                    subtitle={
                      lowStockItems.length > 0
                        ? `${lowStockItems.length} low/out • Open`
                        : 'Live stock • Open'
                    }
                    icon="layers-outline"
                    accent={lowStockItems.length > 0 ? 'amber' : 'emerald'}
                    onPress={() => router.push('/(drawer)/stock')}
                  />
                </View>
              </View>

              {/* Scalar Metrics from GET /dashboard */}
              {parsedDashboard.metrics.length > 0 ? (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Dashboard Summary
                  </Text>
                  <View style={styles.kpiGrid}>
                    {parsedDashboard.metrics.map((metric, idx) => (
                      <KpiCard
                        key={metric.key}
                        label={metric.label}
                        value={metric.value}
                        icon={METRIC_ICONS[idx % METRIC_ICONS.length]}
                        accent={metric.accent}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Nested Object Breakdowns from GET /dashboard */}
              {parsedDashboard.groups.map((group) => (
                <View key={group.key} style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {group.title}
                  </Text>
                  <View style={styles.kpiGrid}>
                    {group.metrics.map((metric, idx) => (
                      <KpiCard
                        key={`${group.key}-${metric.key}`}
                        label={metric.label}
                        value={metric.value}
                        icon={METRIC_ICONS[idx % METRIC_ICONS.length]}
                        accent={metric.accent}
                      />
                    ))}
                  </View>
                </View>
              ))}

              {/* Nested Lists from GET /dashboard */}
              {parsedDashboard.lists.map((listSec) => (
                <View key={listSec.key} style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {listSec.title}
                  </Text>
                  {listSec.items.slice(0, 4).map((item, idx) => (
                    <RecordCard
                      key={`${listSec.key}-${item.id}-${idx}`}
                      item={item}
                      icon="stats-chart-outline"
                    />
                  ))}
                </View>
              ))}

              {/* View Orders Preview -> Tap item or View All */}
              {recentOrders.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Recent Orders
                    </Text>
                    <Pressable onPress={() => router.push('/(drawer)/orders')}>
                      <Text style={styles.seeAllText}>View Orders →</Text>
                    </Pressable>
                  </View>
                  {recentOrders.map((order) => (
                    <RecordCard
                      key={`order-${order.id}`}
                      item={order}
                      icon="receipt-outline"
                      showChevron
                      onPress={() => router.push(`/(drawer)/orders/${order.id}` as never)}
                    />
                  ))}
                </View>
              ) : null}

              {/* Purchase Orders Preview -> Tap item or View All */}
              {recentPurchaseOrders.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Recent Purchase Orders
                    </Text>
                    <Pressable onPress={() => router.push('/(drawer)/purchase-orders')}>
                      <Text style={styles.seeAllText}>All POs →</Text>
                    </Pressable>
                  </View>
                  {recentPurchaseOrders.map((po) => (
                    <RecordCard
                      key={`po-${po.id}`}
                      item={po}
                      icon="cart-outline"
                      showChevron
                      onPress={() =>
                        router.push(`/(drawer)/purchase-orders/${po.id}` as never)
                      }
                    />
                  ))}
                </View>
              ) : null}

              {/* Assigned Entities Preview -> Tap to switch or Manage */}
              {entities.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Assigned Entities
                    </Text>
                    <Pressable onPress={() => router.push('/(drawer)/entities')}>
                      <Text style={styles.seeAllText}>Manage →</Text>
                    </Pressable>
                  </View>
                  {entities.slice(0, 3).map((entity) => {
                    const active = String(entity.id) === String(effectiveEntityId);
                    return (
                      <Pressable
                        key={`entity-${entity.id}`}
                        onPress={() => {
                          if (!active) {
                            dispatch(selectEntity(entity.id));
                            dispatch(
                              showModal({
                                variant: 'success',
                                title: 'Entity Switched',
                                message: `Active store switched to ${entity.name}.`,
                              })
                            );
                          } else {
                            router.push('/(drawer)/entities');
                          }
                        }}
                        style={({ pressed }) => [
                          styles.entityCard,
                          Shadows.sm,
                          {
                            backgroundColor: theme.surface,
                            borderColor: active ? Brand.indigo : theme.border,
                            opacity: pressed ? 0.88 : 1,
                          },
                        ]}>
                        <View style={styles.entityIcon}>
                          <Ionicons name="business-outline" size={18} color={Brand.indigo} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.entityName, { color: theme.text }]}>
                            {entity.name}
                          </Text>
                          <Text
                            style={[styles.entitySub, { color: theme.textSecondary }]}
                            numberOfLines={1}>
                            {[entity.code, entity.city, entity.address]
                              .filter(Boolean)
                              .join(' • ') || 'Assigned Store'}
                          </Text>
                        </View>
                        {active ? (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>Active</Text>
                          </View>
                        ) : (
                          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Pending PO Approvals Preview */}
              {pendingApprovalItems.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Pending PO Approvals
                    </Text>
                    <Pressable onPress={() => router.push('/(drawer)/po-approvals')}>
                      <Text style={styles.seeAllText}>Review All →</Text>
                    </Pressable>
                  </View>
                  {pendingApprovalItems.slice(0, 3).map((po) => (
                    <RecordCard
                      key={`po-approval-${po.id}`}
                      item={{ ...po, status: po.status || 'Pending' }}
                      icon="checkmark-done-circle-outline"
                      showChevron
                      onPress={() => router.push('/(drawer)/po-approvals')}
                    />
                  ))}
                </View>
              ) : null}

              {/* Stock Health Watchlist */}
              {stockItems.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Stock Health ({formatNumber(stockItems.length)} SKUs)
                    </Text>
                    <Pressable onPress={() => router.push('/(drawer)/stock')}>
                      <Text style={styles.seeAllText}>View Stock →</Text>
                    </Pressable>
                  </View>
                  {(lowStockItems.length > 0 ? lowStockItems : stockItems)
                    .slice(0, 3)
                    .map((item) => (
                      <RecordCard
                        key={`stock-${item.id}`}
                        item={item}
                        icon="layers-outline"
                        showChevron
                        onPress={() => router.push('/(drawer)/stock')}
                      />
                    ))}
                </View>
              ) : null}

              {parsedDashboard.metrics.length === 0 &&
              parsedDashboard.groups.length === 0 &&
              orderItems.length === 0 &&
              purchaseOrderItems.length === 0 &&
              salesItems.length === 0 ? (
                <EmptyState
                  icon="analytics-outline"
                  title="No Dashboard Data"
                  message="No metrics were returned for the selected entity and date range."
                  actionLabel="Refresh"
                  onAction={loadDashboard}
                />
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <EntitySwitcherModal
        visible={entityModalVisible}
        onClose={() => setEntityModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  heroCard: {
    borderRadius: Radius.xl,
    padding: 20,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  heroGreeting: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroSub: {
    color: '#C7D2FE',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
  },
  heroRefreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  heroStatItem: {
    flex: 1,
  },
  heroDivider: {
    width: 1,
    height: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    marginHorizontal: 14,
  },
  heroStatLabel: {
    color: '#A5B4FC',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  heroStatCaption: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  section: {
    marginTop: 8,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  seeAllText: {
    color: Brand.indigo,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  entityIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Brand.indigoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entityName: {
    fontSize: 15,
    fontWeight: '700',
  },
  entitySub: {
    fontSize: 12,
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: Brand.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  activeBadgeText: {
    color: Brand.emeraldDark,
    fontSize: 11,
    fontWeight: '700',
  },
});
