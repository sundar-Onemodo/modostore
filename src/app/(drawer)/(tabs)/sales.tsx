import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { DateRangeBar } from '@/components/ui/date-range-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { EntitySwitcherModal } from '@/components/ui/entity-switcher-modal';
import { KpiCard } from '@/components/ui/kpi-card';
import { RecordCard } from '@/components/ui/record-card';
import { SearchBar } from '@/components/ui/search-bar';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { extractSummaryMetrics, normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchSales } from '@/store/slices/operationsSlice';

export default function SalesReportScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error } = useAppSelector((s) => s.operations.sales);

  const [search, setSearch] = useState('');
  const [entityModalVisible, setEntityModalVisible] = useState(false);
  const effectiveEntityId = entityId ?? userEntityId ?? 1;

  const loadSales = useCallback(() => {
    dispatch(
      fetchSales({
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, toDate]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const metrics = useMemo(() => (data ? extractSummaryMetrics(data).slice(0, 4) : []), [data]);
  const items = useMemo(() => (data ? normalizeListItems(data, 'sales') : []), [data]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.subtitle && i.subtitle.toLowerCase().includes(q)) ||
        (i.status && i.status.toLowerCase().includes(q))
    );
  }, [items, search]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={filtered}
        keyExtractor={(item, idx) => `${item.id}-${idx}`}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={loading && Boolean(data)}
            onRefresh={loadSales}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <DateRangeBar onOpenEntitySwitcher={() => setEntityModalVisible(true)} />
            {metrics.length > 0 ? (
              <View style={styles.kpiRow}>
                {metrics.map((m) => (
                  <KpiCard
                    key={m.key}
                    label={m.label}
                    value={m.value}
                    icon="trending-up-outline"
                    accent={m.accent}
                  />
                ))}
              </View>
            ) : null}
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search invoice, customer, payment mode..."
            />
            {items.length > 0 ? (
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                Showing {filtered.length} of {items.length} sales records • Tap to inspect line items
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.container}>
            <RecordCard
              item={item}
              icon="trending-up-outline"
              showChevron
              onPress={() => router.push(`/(drawer)/sales/${item.id}` as never)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.container}>
            {loading && !data ? (
              <LoadingState message="Loading Sales Report..." />
            ) : error && !data ? (
              <ErrorState message={error.message} onRetry={loadSales} />
            ) : (
              <EmptyState
                icon="trending-up-outline"
                title="No Sales Records"
                message="No sales found for the selected entity and date range."
                actionLabel="Reload"
                onAction={loadSales}
              />
            )}
          </View>
        }
      />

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
  listContent: {
    padding: 16,
    paddingBottom: 116,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
});
