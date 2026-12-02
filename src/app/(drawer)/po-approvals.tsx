import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { DateRangeBar } from '@/components/ui/date-range-bar';
import { DropdownOption, DropdownSelect } from '@/components/ui/dropdown-select';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { EntitySwitcherModal } from '@/components/ui/entity-switcher-modal';
import { RecordCard } from '@/components/ui/record-card';
import { SearchBar } from '@/components/ui/search-bar';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchPoApprovals, setApprovalStatus } from '@/store/slices/operationsSlice';
import { APPROVE_STATUS_LABELS, ApproveStatusCode } from '@/types/api';

const STATUS_OPTIONS: DropdownOption<ApproveStatusCode>[] = [
  {
    label: 'Pending',
    value: 0,
    description: 'Purchase orders awaiting manager approval',
    color: Brand.amber,
    icon: 'time-outline',
  },
  {
    label: 'Approved',
    value: 1,
    description: 'Purchase orders approved for procurement',
    color: Brand.emerald,
    icon: 'checkmark-circle-outline',
  },
  {
    label: 'Rejected',
    value: -1,
    description: 'Purchase orders declined during review',
    color: Brand.rose,
    icon: 'close-circle-outline',
  },
];

export default function PoApprovalsScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error, approveStatus } = useAppSelector(
    (s) => s.operations.poApprovals
  );

  const [search, setSearch] = useState('');
  const [entityModalVisible, setEntityModalVisible] = useState(false);
  const effectiveEntityId = entityId ?? userEntityId ?? 1;
  const statusLabel = APPROVE_STATUS_LABELS[approveStatus];

  const loadApprovals = useCallback(() => {
    dispatch(
      fetchPoApprovals({
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
        approve_status: approveStatus,
      })
    );
  }, [approveStatus, dispatch, effectiveEntityId, fromDate, toDate]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const items = useMemo(() => (data ? normalizeListItems(data, 'approvals') : []), [data]);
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
            onRefresh={loadApprovals}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <DateRangeBar onOpenEntitySwitcher={() => setEntityModalVisible(true)} />

            <View style={styles.dropdownWrap}>
              <DropdownSelect<ApproveStatusCode>
                label="Approval Status"
                value={approveStatus}
                options={STATUS_OPTIONS}
                onChange={(nextStatus) => dispatch(setApprovalStatus(nextStatus))}
              />
            </View>

            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search PO number, supplier..."
            />

            {items.length > 0 ? (
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                {filtered.length} {statusLabel.toLowerCase()} approvals
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.container}>
            <RecordCard
              item={{ ...item, status: item.status || statusLabel }}
              icon="checkmark-done-circle-outline"
              showChevron
              onPress={() => router.push(`/(drawer)/purchase-orders/${item.id}` as never)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.container}>
            {loading && !data ? (
              <LoadingState message={`Loading ${statusLabel} PO Approvals...`} />
            ) : error && !data ? (
              <ErrorState message={error.message} onRetry={loadApprovals} />
            ) : (
              <EmptyState
                icon="checkmark-done-circle-outline"
                title={`No ${statusLabel} Approvals`}
                message={`There are no ${statusLabel.toLowerCase()} purchase order approvals in this date range.`}
                actionLabel="Refresh"
                onAction={loadApprovals}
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
  dropdownWrap: {
    marginBottom: 14,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
});
