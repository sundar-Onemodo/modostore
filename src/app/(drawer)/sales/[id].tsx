import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { DetailView } from '@/components/ui/detail-view';
import { ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { normalizeDetail, normalizeListItems } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchSalesDetail } from '@/store/slices/operationsSlice';

export default function SalesDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entityId, fromDate, toDate } = useAppSelector((s) => s.filters);
  const { data, loading, error, activeId } = useAppSelector(
    (s) => s.operations.salesDetail
  );
  const salesListData = useAppSelector((s) => s.operations.sales.data);

  const effectiveEntityId = entityId ?? userEntityId ?? 1;
  const salesId = String(id ?? '');

  const loadDetail = useCallback(() => {
    if (!salesId) return;
    dispatch(
      fetchSalesDetail({
        salesId,
        entity_id: effectiveEntityId,
        from_date: fromDate,
        to_date: toDate,
      })
    );
  }, [dispatch, effectiveEntityId, fromDate, salesId, toDate]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const parentSummary = useMemo(() => {
    if (!salesListData || !salesId) return undefined;
    return normalizeListItems(salesListData, 'sales').find((s) => s.id === salesId);
  }, [salesId, salesListData]);

  const isCurrent = data && activeId === salesId;
  const detail = useMemo(() => {
    if (!isCurrent) return null;
    const base = normalizeDetail(data, 'sale', salesId);
    if (!parentSummary) return base;
    return {
      ...base,
      title: base.title === 'Sales Invoice' ? parentSummary.title : base.title,
      subtitle: base.subtitle ?? parentSummary.subtitle,
      status: base.status ?? parentSummary.status,
      date: base.date ?? parentSummary.date,
      totalAmount: base.totalAmount ?? parentSummary.amount,
    };
  }, [data, isCurrent, parentSummary, salesId]);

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
            <LoadingState message="Loading Sales Line Items..." />
          ) : error && !detail ? (
            <ErrorState message={error.message} onRetry={loadDetail} />
          ) : detail ? (
            <DetailView
              detail={detail}
              typeLabel="Sales Line Items"
              icon="trending-up-outline"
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
