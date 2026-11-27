import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { DetailView } from '@/components/ui/detail-view';
import { ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { normalizeDetail } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchPurchaseOrderDetail } from '@/store/slices/operationsSlice';

export default function PurchaseOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error, activeId } = useAppSelector(
    (s) => s.operations.purchaseOrderDetail
  );

  const effectiveEntityId = entityId ?? userEntityId ?? 1;
  const purchaseOrderId = String(id ?? '');

  const loadDetail = useCallback(() => {
    if (!purchaseOrderId) return;
    dispatch(
      fetchPurchaseOrderDetail({
        purchaseOrderId,
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, purchaseOrderId, toDate]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const isCurrent = data && activeId === purchaseOrderId;
  const detail = isCurrent ? normalizeDetail(data, 'purchaseOrder', purchaseOrderId) : null;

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
            <LoadingState message="Loading Purchase Order Details..." />
          ) : error && !detail ? (
            <ErrorState message={error.message} onRetry={loadDetail} />
          ) : detail ? (
            <DetailView
              detail={detail}
              typeLabel="Purchase Order Details"
              icon="cart-outline"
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
