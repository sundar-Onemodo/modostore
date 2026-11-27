import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchEntities, selectEntity } from '@/store/slices/filtersSlice';

interface EntitySwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export function EntitySwitcherModal({ visible, onClose }: EntitySwitcherModalProps) {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const { entities, entityId, entitiesLoading, entitiesError } = useAppSelector(
    (s) => s.filters
  );
  const fallbackId = useAppSelector((s) => s.auth.user?.entity_id);

  const handleRefresh = () => {
    const id = entityId ?? fallbackId;
    if (id !== null && id !== undefined) {
      dispatch(fetchEntities({ entity_id: id }));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          entering={FadeInDown.duration(220).springify()}
          style={[
            styles.sheet,
            Shadows.lg,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>Switch Entity</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Select active store or business branch
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleRefresh}
                style={[styles.iconBtn, { backgroundColor: theme.backgroundElement }]}>
                <Ionicons name="refresh" size={17} color={theme.text} />
              </Pressable>
              <Pressable onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          {entitiesLoading ? (
            <View style={styles.center}>
              <ActivityIndicator color={Brand.indigo} />
              <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                Loading assigned entities...
              </Text>
            </View>
          ) : entitiesError ? (
            <View style={[styles.errorBox, { backgroundColor: Brand.roseSoft }]}>
              <Text style={[styles.errorText, { color: Brand.rose }]}>
                {entitiesError.message}
              </Text>
            </View>
          ) : (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {entities.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No assigned entities loaded yet. Tap refresh above.
                </Text>
              ) : (
                entities.map((entity) => {
                  const active = String(entity.id) === String(entityId);
                  return (
                    <Pressable
                      key={String(entity.id)}
                      onPress={() => {
                        dispatch(selectEntity(entity.id));
                        onClose();
                      }}
                      style={({ pressed }) => [
                        styles.row,
                        {
                          backgroundColor: active ? Brand.indigoSoft : theme.background,
                          borderColor: active ? Brand.indigo : theme.border,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}>
                      <View style={[styles.badge, { backgroundColor: Brand.indigoSoft }]}>
                        <Ionicons name="business-outline" size={18} color={Brand.indigo} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.entityName, { color: theme.text }]}>
                          {entity.name}
                        </Text>
                        <Text style={[styles.entitySub, { color: theme.textSecondary }]}>
                          {[entity.code, entity.city, entity.address]
                            .filter(Boolean)
                            .join(' • ') || 'Assigned Store Entity'}
                        </Text>
                      </View>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={22} color={Brand.indigo} />
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.65)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    maxHeight: '72%',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  center: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
  },
  errorBox: {
    padding: 12,
    borderRadius: Radius.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    maxHeight: 340,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  entityName: {
    fontSize: 15,
    fontWeight: '700',
  },
  entitySub: {
    fontSize: 12,
    marginTop: 2,
  },
});
