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
import { normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchStock } from '@/store/slices/operationsSlice';

export default function StockScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId } = useAppSelector((s) => s.filters);
  const { data, loading, error } = useAppSelector((s) => s.operations.stock);

  const [search, setSearch] = useState('');
  const [entityModalVisible, setEntityModalVisible] = useState(false);
  const effectiveEntityId = entityId ?? userEntityId ?? 1;

  const loadStock = useCallback(() => {
    dispatch(fetchStock({ entity_id: effectiveEntityId }));
  }, [dispatch, effectiveEntityId]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const items = useMemo(() => (data ? normalizeListItems(data, 'stock') : []), [data]);

  const stats = useMemo(() => {
    let low = 0;
    let out = 0;
    items.forEach((item) => {
      const s = (item.status || '').toLowerCase();
      if (s.includes('out')) out += 1;
      else if (s.includes('low')) low += 1;
    });
    return { total: items.length, low, out };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.subtitle && i.subtitle.toLowerCase().includes(q)) ||
        (i.status && i.status.toLowerCase().includes(q)) ||
        i.id.toLowerCase().includes(q)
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
            onRefresh={loadStock}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <DateRangeBar
              showDateFilter={false}
              onOpenEntitySwitcher={() => setEntityModalVisible(true)}
            />

            {items.length > 0 ? (
              <View style={styles.kpiRow}>
                <KpiCard
                  label="Total SKUs"
                  value={String(stats.total)}
                  icon="layers-outline"
                  accent="indigo"
                />
                <KpiCard
                  label="Low / Out Stock"
                  value={`${stats.low} / ${stats.out}`}
                  icon="alert-circle-outline"
                  accent={stats.out > 0 ? 'rose' : 'amber'}
                />
              </View>
            ) : null}

            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search item, SKU, warehouse..."
            />

            {items.length > 0 ? (
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                Showing {filtered.length} of {items.length} inventory items
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.container}>
            <RecordCard item={item} icon="layers-outline" />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.container}>
            {loading && !data ? (
              <LoadingState message="Fetching Current Stock..." />
            ) : error && !data ? (
              <ErrorState message={error.message} onRetry={loadStock} />
            ) : (
              <EmptyState
                icon="layers-outline"
                title="No Stock Records"
                message="No inventory stock records found for this entity."
                actionLabel="Reload"
                onAction={loadStock}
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
    paddingBottom: 36,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
});
