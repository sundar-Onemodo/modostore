import { Ionicons } from '@expo/vector-icons';
import { DrawerContentComponentProps, DrawerContentScrollView } from 'expo-router/drawer';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Radius } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { showModal } from '@/store/slices/modalSlice';

interface NavItem {
  label: string;
  route: string;
  matchPrefix: string;
  icon: keyof typeof Ionicons.glyphMap;
  section: 'OVERVIEW' | 'COMMERCE & INVENTORY' | 'PROCUREMENT & ENTITIES';
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Order Dashboard',
    route: '/(drawer)',
    matchPrefix: '/',
    icon: 'grid-outline',
    section: 'OVERVIEW',
  },
  {
    label: 'View Orders',
    route: '/(drawer)/orders',
    matchPrefix: '/orders',
    icon: 'receipt-outline',
    section: 'COMMERCE & INVENTORY',
  },
  {
    label: 'Sales Report',
    route: '/(drawer)/sales',
    matchPrefix: '/sales',
    icon: 'trending-up-outline',
    section: 'COMMERCE & INVENTORY',
  },
  {
    label: 'Outstanding Customers',
    route: '/(drawer)/outstanding',
    matchPrefix: '/outstanding',
    icon: 'wallet-outline',
    section: 'COMMERCE & INVENTORY',
  },
  {
    label: 'Products',
    route: '/(drawer)/products',
    matchPrefix: '/products',
    icon: 'cube-outline',
    section: 'COMMERCE & INVENTORY',
  },
  {
    label: 'Current Stock',
    route: '/(drawer)/stock',
    matchPrefix: '/stock',
    icon: 'layers-outline',
    section: 'COMMERCE & INVENTORY',
  },
  {
    label: 'Purchase Orders',
    route: '/(drawer)/purchase-orders',
    matchPrefix: '/purchase-orders',
    icon: 'cart-outline',
    section: 'PROCUREMENT & ENTITIES',
  },
  {
    label: 'PO Approvals',
    route: '/(drawer)/po-approvals',
    matchPrefix: '/po-approvals',
    icon: 'checkmark-done-circle-outline',
    section: 'PROCUREMENT & ENTITIES',
  },
  {
    label: 'Assigned Entities',
    route: '/(drawer)/entities',
    matchPrefix: '/entities',
    icon: 'business-outline',
    section: 'PROCUREMENT & ENTITIES',
  },
  {
    label: 'Admin Profile',
    route: '/(drawer)/profile',
    matchPrefix: '/profile',
    icon: 'person-circle-outline',
    section: 'PROCUREMENT & ENTITIES',
  },
];

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { entityId, entities } = useAppSelector((s) => s.filters);

  const activeEntity = entities.find((e) => String(e.id) === String(entityId));
  const initials = (user?.user_name || 'MA')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const isRouteActive = (item: NavItem) => {
    if (item.matchPrefix === '/') {
      return pathname === '/' || pathname === '/index';
    }
    return pathname.startsWith(item.matchPrefix);
  };

  const handleLogoutPress = () => {
    props.navigation.closeDrawer();
    dispatch(
      showModal({
        variant: 'confirm',
        title: 'Sign Out',
        message: 'Are you sure you want to log out of ModoStore Admin?',
        confirmLabel: 'Log Out',
        cancelLabel: 'Stay Signed In',
        actionId: 'LOGOUT_CONFIRM',
      })
    );
  };

  const sections: NavItem['section'][] = [
    'OVERVIEW',
    'COMMERCE & INVENTORY',
    'PROCUREMENT & ENTITIES',
  ];

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.brandRow}>
          <LinearGradient colors={['#6366F1', '#4F46E5']} style={styles.brandIcon}>
            <Ionicons name="storefront" size={18} color="#FFFFFF" />
          </LinearGradient>
          <View>
            <Text style={styles.brandName}>ModoStore</Text>
            <Text style={styles.brandSub}>ADMIN SUITE</Text>
          </View>
        </View>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.user_name || 'ModoStore Admin'}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email_address || 'admin@modostores.com'}
            </Text>
          </View>
        </View>

        <View style={styles.entityPill}>
          <View style={styles.entityDot} />
          <Text style={styles.entityPillText} numberOfLines={1}>
            {activeEntity ? activeEntity.name : 'Active Store'}
          </Text>
        </View>
      </View>

      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {sections.map((section) => (
          <View key={section} style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>{section}</Text>
            {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
              const active = isRouteActive(item);
              return (
                <Pressable
                  key={item.route}
                  onPress={() => {
                    props.navigation.closeDrawer();
                    router.push(item.route as never);
                  }}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && styles.navItemActive,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}>
                  <Ionicons
                    name={item.icon}
                    size={19}
                    color={active ? Brand.indigo : '#64748B'}
                  />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                  {active ? <View style={styles.activeIndicator} /> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </DrawerContentScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          onPress={handleLogoutPress}
          style={({ pressed }) => [styles.logoutBtn, { opacity: pressed ? 0.8 : 1 }]}>
          <Ionicons name="log-out-outline" size={19} color={Brand.roseDark} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    backgroundColor: '#F8FAFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandSub: {
    color: Brand.indigo,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Brand.indigo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  userName: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  userEmail: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 1,
  },
  entityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  entityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.emerald,
  },
  entityPillText: {
    color: '#047857',
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 20,
  },
  sectionBlock: {
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginBottom: 2,
  },
  navItemActive: {
    backgroundColor: '#EEF2FF',
  },
  navLabel: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  navLabelActive: {
    color: Brand.indigo,
    fontWeight: '700',
  },
  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.indigo,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  logoutText: {
    color: Brand.roseDark,
    fontSize: 14,
    fontWeight: '700',
  },
});
