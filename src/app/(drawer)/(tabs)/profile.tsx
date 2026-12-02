import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ErrorState, LoadingState } from '@/components/ui/empty-error-state';
import { Brand, MaxContentWidth, Radius, Shadows } from '@/constants/theme';
import { useOtaUpdates } from '@/hooks/use-ota-updates';
import { useTheme } from '@/hooks/use-theme';
import { unwrapDataPayload } from '@/services/normalizers';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchProfile } from '@/store/slices/authSlice';
import { showModal } from '@/store/slices/modalSlice';

function formatFieldLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function isIdKey(key: string): boolean {
  return /(^|_)id$/i.test(key) || /Id$/.test(key) || /^uuid$/i.test(key);
}

export default function ProfileScreen() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const { user, profile, profileLoading, logoutLoading, error } = useAppSelector(
    (s) => s.auth
  );
  const { entityId, entities } = useAppSelector((s) => s.filters);
  const { currentlyRunning, isBusy, checkForUpdatesManually } = useOtaUpdates();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const updateChannel = currentlyRunning.channel || (__DEV__ ? 'Development' : 'Default');
  const launchSource = currentlyRunning.isEmbeddedLaunch ? 'Embedded Build' : 'OTA Update';

  const loadProfile = useCallback(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  useEffect(() => {
    if (!profile) {
      loadProfile();
    }
  }, [loadProfile, profile]);

  const activeEntity = entities.find(
    (e) => String(e.id) === String(entityId ?? user?.entity_id)
  );

  const profileFields = useMemo(() => {
    const raw = unwrapDataPayload(profile);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
    const obj =
      'user' in raw && raw.user && typeof raw.user === 'object'
        ? (raw.user as Record<string, unknown>)
        : (raw as Record<string, unknown>);
    return Object.entries(obj)
      .filter(
        ([k, val]) =>
          !isIdKey(k) &&
          val !== null &&
          val !== undefined &&
          val !== '' &&
          typeof val !== 'object'
      )
      .map(([k, v]) => ({
        label: formatFieldLabel(k),
        value: String(v),
      }));
  }, [profile]);

  const displayName =
    profileFields.find((f) => /name/i.test(f.label))?.value ||
    user?.user_name ||
    'Admin User';
  const displayEmail =
    profileFields.find((f) => /email/i.test(f.label))?.value ||
    user?.email_address ||
    '—';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = () => {
    dispatch(
      showModal({
        variant: 'confirm',
        title: 'Sign Out',
        message: 'Are you sure you want to end your current ModoStore Admin session?',
        confirmLabel: 'Sign Out',
        cancelLabel: 'Cancel',
        actionId: 'LOGOUT_CONFIRM',
      })
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={profileLoading && Boolean(profile)}
            onRefresh={loadProfile}
            tintColor={Brand.indigo}
          />
        }>
        <View style={styles.container}>
          <LinearGradient
            colors={['#4F46E5', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, Shadows.lg]}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{displayEmail}</Text>

            <View style={styles.sessionRow}>
              <View style={styles.badge}>
                <Ionicons name="business-outline" size={13} color="#A5B4FC" />
                <Text style={styles.badgeText}>
                  {activeEntity ? activeEntity.name : 'Assigned Store'}
                </Text>
              </View>
              {user?.expires_in ? (
                <View style={styles.badge}>
                  <Ionicons name="shield-checkmark-outline" size={13} color="#86EFAC" />
                  <Text style={styles.badgeText}>
                    Session {Math.round(user.expires_in / 3600)}h
                  </Text>
                </View>
              ) : null}
            </View>
          </LinearGradient>

          {profileLoading && !profile ? (
            <LoadingState message="Fetching Profile..." />
          ) : error && !profile ? (
            <ErrorState message={error.message} onRetry={loadProfile} />
          ) : (
            <View
              style={[
                styles.detailsCard,
                Shadows.sm,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Account Information
              </Text>
              {profileFields.length > 0 ? (
                profileFields.map((field, idx) => (
                  <View
                    key={`${field.label}-${idx}`}
                    style={[
                      styles.row,
                      idx < profileFields.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.border,
                      },
                    ]}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                      {field.label}
                    </Text>
                    <Text style={[styles.rowValue, { color: theme.text }]} numberOfLines={2}>
                      {field.value}
                    </Text>
                  </View>
                ))
              ) : (
                <>
                  <View
                    style={[
                      styles.row,
                      {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.border,
                      },
                    ]}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>Name</Text>
                    <Text style={[styles.rowValue, { color: theme.text }]}>{displayName}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>Email</Text>
                    <Text style={[styles.rowValue, { color: theme.text }]}>{displayEmail}</Text>
                  </View>
                </>
              )}
            </View>
          )}

          <View
            style={[
              styles.detailsCard,
              Shadows.sm,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              App & Updates
            </Text>
            <View
              style={[
                styles.row,
                {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}>
              <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                App Version
              </Text>
              <Text style={[styles.rowValue, { color: theme.text }]}>{appVersion}</Text>
            </View>
            <View
              style={[
                styles.row,
                {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}>
              <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                Runtime Version
              </Text>
              <Text style={[styles.rowValue, { color: theme.text }]}>
                {currentlyRunning.runtimeVersion || appVersion}
              </Text>
            </View>
            <View
              style={[
                styles.row,
                {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}>
              <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                Update Channel
              </Text>
              <Text style={[styles.rowValue, { color: theme.text }]}>{updateChannel}</Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                Bundle Source
              </Text>
              <Text style={[styles.rowValue, { color: theme.text }]}>{launchSource}</Text>
            </View>

            <Pressable
              onPress={checkForUpdatesManually}
              disabled={isBusy}
              style={({ pressed }) => [
                styles.updateBtn,
                { opacity: pressed || isBusy ? 0.82 : 1 },
              ]}>
              {isBusy ? (
                <ActivityIndicator color={Brand.indigo} size="small" />
              ) : (
                <Ionicons name="cloud-download-outline" size={18} color={Brand.indigo} />
              )}
              <Text style={styles.updateBtnText}>
                {isBusy ? 'Checking for Updates...' : 'Check for Updates'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleLogout}
            disabled={logoutLoading}
            style={({ pressed }) => [
              styles.logoutBtn,
              { opacity: pressed || logoutLoading ? 0.85 : 1 },
            ]}>
            {logoutLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
                <Text style={styles.logoutText}>Sign Out of ModoStore</Text>
              </>
            )}
          </Pressable>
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
    paddingBottom: 116,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  heroCard: {
    borderRadius: Radius.xl,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.indigo,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  email: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 4,
  },
  sessionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  badgeText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  detailsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 14,
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  logoutBtn: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Brand.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  updateBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Brand.indigoSoft,
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  updateBtnText: {
    color: Brand.indigo,
    fontSize: 14,
    fontWeight: '700',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
