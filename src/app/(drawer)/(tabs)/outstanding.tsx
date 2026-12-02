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
import { fetchOutstanding } from '@/store/slices/operationsSlice';
import { formatCurrency } from '@/utils/date';

export default function OutstandingScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error } = useAppSelector((s) => s.operations.outstanding);

  const [search, setSearch] = useState('');
  const [entityModalVisible, setEntityModalVisible] = useState(false);
  const effectiveEntityId = entityId ?? userEntityId ?? 1;

  const loadOutstanding = useCallback(() => {
    dispatch(
      fetchOutstanding({
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, toDate]);

  useEffect(() => {
    loadOutstanding();
  }, [loadOutstanding]);

  const items = useMemo(
    () => (data ? normalizeListItems(data, 'outstanding') : []),
    [data]
  );

  const summary = useMemo(() => {
    const apiMetrics = data ? extractSummaryMetrics(data).slice(0, 2) : [];
    if (apiMetrics.length > 0) return apiMetrics;
    const totalDue = items.reduce((acc, item) => acc + (item.rawAmount ?? 0), 0);
    return [
      {
        key: 'customers',
        label: 'Customers Due',
        value: String(items.length),
        accent: 'amber' as const,
      },
      {
        key: 'total_due',
        label: 'Total Outstanding',
        value: formatCurrency(totalDue),
        accent: 'rose' as const,
      },
    ];
  }, [data, items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.subtitle && i.subtitle.toLowerCase().includes(q))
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
            onRefresh={loadOutstanding}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <DateRangeBar onOpenEntitySwitcher={() => setEntityModalVisible(true)} />
            {items.length > 0 || summary.length > 0 ? (
              <View style={styles.kpiRow}>
                {summary.map((m) => (
                  <KpiCard
                    key={m.key}
                    label={m.label}
                    value={m.value}
                    icon="wallet-outline"
                    accent={m.accent}
                  />
                ))}
              </View>
            ) : null}
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search customer name, mobile, city..."
            />
            {items.length > 0 ? (
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                Showing {filtered.length} of {items.length} outstanding accounts
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.container}>
            <RecordCard item={item} icon="wallet-outline" />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.container}>
            {loading && !data ? (
              <LoadingState message="Loading Outstanding Customers..." />
            ) : error && !data ? (
              <ErrorState message={error.message} onRetry={loadOutstanding} />
            ) : (
              <EmptyState
                icon="wallet-outline"
                title="No Outstanding Balances"
                message="No outstanding customer dues found for this period."
                actionLabel="Refresh"
                onAction={loadOutstanding}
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
