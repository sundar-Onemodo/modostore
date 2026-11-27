import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { EmptyState, ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { Brand, MaxContentWidth, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchEntities, selectEntity } from '@/store/slices/filtersSlice';
import { showModal } from '@/store/slices/modalSlice';

export default function EntitiesScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const userEntityId = useAppSelector((s) => s.auth.user?.entity_id);
  const { entities, entityId, entitiesLoading, entitiesError } = useAppSelector(
    (s) => s.filters
  );

  const effectiveEntityId = entityId ?? userEntityId ?? 1;

  const loadEntities = useCallback(() => {
    dispatch(fetchEntities({ entity_id: effectiveEntityId }));
  }, [dispatch, effectiveEntityId]);

  useEffect(() => {
    if (entities.length === 0) {
      loadEntities();
    }
  }, [entities.length, loadEntities]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={entities}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={entitiesLoading && entities.length > 0}
            onRefresh={loadEntities}
            tintColor={Brand.indigo}
          />
        }
        ListHeaderComponent={
          <View style={styles.container}>
            <View
              style={[
                styles.banner,
                { backgroundColor: Brand.indigoSoft, borderColor: 'rgba(79, 70, 229, 0.25)' },
              ]}>
              <Ionicons name="business" size={20} color={Brand.indigo} />
              <Text style={[styles.bannerText, { color: theme.text }]}>
                Tap an assigned entity below to switch your active store context across all reports.
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const active = String(item.id) === String(effectiveEntityId);
          return (
            <View style={styles.container}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  dispatch(selectEntity(item.id));
                  dispatch(
                    showModal({
                      variant: 'success',
                      title: 'Active Entity Switched',
                      message: `All dashboard metrics and reports now point to ${item.name}.`,
                    })
                  );
                }}
                style={({ pressed }) => [
                  styles.card,
                  Shadows.sm,
                  {
                    backgroundColor: theme.surface,
                    borderColor: active ? Brand.indigo : theme.border,
                    borderWidth: active ? 2 : 1,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}>
                <View style={styles.cardTop}>
                  <View style={[styles.idBadge, { backgroundColor: Brand.indigoSoft }]}>
                    <Ionicons name="business-outline" size={20} color={Brand.indigo} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
                    {item.code ? (
                      <Text style={[styles.code, { color: theme.textMuted }]}>
                        Code: {item.code}
                      </Text>
                    ) : null}
                  </View>
                  {active ? (
                    <View style={styles.activePill}>
                      <Ionicons name="checkmark-circle" size={16} color={Brand.emerald} />
                      <Text style={styles.activeText}>Active</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.metaRow}>
                  <StatusBadge status={item.status || 'Assigned'} />
                  {item.city ? (
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {item.city}
                    </Text>
                  ) : null}
                  {item.phone ? (
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {item.phone}
                    </Text>
                  ) : null}
                </View>

                {item.address ? (
                  <Text style={[styles.address, { color: theme.textSecondary }]}>
                    {item.address}
                  </Text>
                ) : null}
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.container}>
            {entitiesLoading ? (
              <LoadingState message="Loading Assigned Entities..." />
            ) : entitiesError ? (
              <ErrorState message={entitiesError.message} onRetry={loadEntities} />
            ) : (
              <EmptyState
                icon="business-outline"
                title="No Entities Listed"
                message="No assigned entities were returned by the server."
                actionLabel="Reload"
                onAction={loadEntities}
              />
            )}
          </View>
        }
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
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  card: {
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  idBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.md,
  },
  idBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  code: {
    fontSize: 12,
    marginTop: 2,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  activeText: {
    color: Brand.emeraldDark,
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  address: {
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
});
