import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { DetailView } from '@/components/ui/detail-view';
import { ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { normalizeDetail } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchOrderDetail } from '@/store/slices/operationsSlice';

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error, activeId } = useAppSelector(
    (s) => s.operations.orderDetail
  );

  const effectiveEntityId = entityId ?? userEntityId ?? 1;
  const orderId = String(id ?? '');

  const loadDetail = useCallback(() => {
    if (!orderId) return;
    dispatch(
      fetchOrderDetail({
        orderId,
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, orderId, toDate]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const isCurrent = data && activeId === orderId;
  const detail = isCurrent ? normalizeDetail(data, 'order', orderId) : null;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading && Boolean(detail)}
            onRefresh={loadDetail}
            tintColor={Brand.indigo}
          />
        }>
        <View style={styles.container}>
          {loading && !detail ? (
            <LoadingState message="Loading Order Details..." />
          ) : error && !detail ? (
            <ErrorState message={error.message} onRetry={loadDetail} />
          ) : detail ? (
            <DetailView
              detail={detail}
              typeLabel="Order Details"
              icon="receipt-outline"
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
