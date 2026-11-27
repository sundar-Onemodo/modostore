import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DateRangeBar } from '@/components/ui/date-range-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { EntitySwitcherModal } from '@/components/ui/entity-switcher-modal';
import { RecordCard } from '@/components/ui/record-card';
import { SearchBar } from '@/components/ui/search-bar';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchOrders } from '@/store/slices/operationsSlice';

export default function OrdersScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error } = useAppSelector((s) => s.operations.orders);

  const [search, setSearch] = useState('');
  const [entityModalVisible, setEntityModalVisible] = useState(false);
  const effectiveEntityId = entityId ?? userEntityId ?? 1;

  const loadOrders = useCallback(() => {
    dispatch(
      fetchOrders({
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, toDate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const items = useMemo(() => (data ? normalizeListItems(data, 'orders') : []), [data]);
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
            onRefresh={loadOrders}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <DateRangeBar onOpenEntitySwitcher={() => setEntityModalVisible(true)} />
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search order number, customer, status..."
            />
            {items.length > 0 ? (
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                Showing {filtered.length} of {items.length} orders
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.container}>
            <RecordCard
              item={item}
              icon="receipt-outline"
              showChevron
              onPress={() => router.push(`/(drawer)/orders/${item.id}` as never)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.container}>
            {loading && !data ? (
              <LoadingState message="Fetching Orders..." />
            ) : error && !data ? (
              <ErrorState message={error.message} onRetry={loadOrders} />
            ) : (
              <EmptyState
                icon="receipt-outline"
                title="No Orders Found"
                message="Try adjusting your date range, search query, or active entity."
                actionLabel="Reload"
                onAction={loadOrders}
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
  countText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
});
