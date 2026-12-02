import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Drawer, DrawerToggleButton } from 'expo-router/drawer';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CustomDrawerContent } from '@/components/ui/custom-drawer-content';
import { Brand } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function DrawerMenuButton() {
  return (
    <View style={styles.headerBtn}>
      <DrawerToggleButton tintColor={Brand.indigo} />
    </View>
  );
}

function BackButton({ fallback }: { fallback: string }) {
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace(fallback as never);
        }
      }}
      style={({ pressed }) => [styles.headerBtn, { opacity: pressed ? 0.75 : 1 }]}
      hitSlop={10}>
      <Ionicons name="arrow-back" size={21} color={Brand.indigo} />
    </Pressable>
  );
}

function HeaderRightActions() {
  return (
    <View style={styles.rightRow}>
      <Pressable
        onPress={() => router.push('/(drawer)/(tabs)/profile')}
        style={({ pressed }) => [styles.avatarBtn, { opacity: pressed ? 0.8 : 1 }]}
        hitSlop={8}>
        <Ionicons name="person" size={16} color={Brand.indigo} />
      </Pressable>
    </View>
  );
}

export default function DrawerLayout() {
  const theme = useTheme();

  return (
    <Drawer
      backBehavior="initialRoute"
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.headerBg,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        },
        headerTintColor: theme.headerText,
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 17,
          color: theme.headerText,
        },
        headerShadowVisible: false,
        drawerStyle: {
          width: 300,
          backgroundColor: '#FFFFFF',
        },
        headerLeft: () => <DrawerMenuButton />,
        headerRight: () => <HeaderRightActions />,
      }}>
      <Drawer.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          title: 'Order Dashboard',
          drawerLabel: 'Order Dashboard',
        }}
      />
      <Drawer.Screen
        name="orders/index"
        options={{
          title: 'View Orders',
          drawerLabel: 'View Orders',
        }}
      />
      <Drawer.Screen
        name="orders/[id]"
        options={{
          title: 'Order Details',
          drawerItemStyle: { display: 'none' },
          headerLeft: () => <BackButton fallback="/(drawer)/orders" />,
        }}
      />
      <Drawer.Screen
        name="products"
        options={{
          title: 'Products',
          drawerLabel: 'Products',
        }}
      />
      <Drawer.Screen
        name="stock"
        options={{
          title: 'Current Stock',
          drawerLabel: 'Current Stock',
        }}
      />
      <Drawer.Screen
        name="sales/[id]"
        options={{
          title: 'Sales Line Items',
          drawerItemStyle: { display: 'none' },
          headerLeft: () => <BackButton fallback="/(drawer)/sales" />,
        }}
      />
      <Drawer.Screen
        name="purchase-orders/index"
        options={{
          title: 'Purchase Orders',
          drawerLabel: 'Purchase Orders',
        }}
      />
      <Drawer.Screen
        name="purchase-orders/[id]"
        options={{
          title: 'Purchase Order Details',
          drawerItemStyle: { display: 'none' },
          headerLeft: () => <BackButton fallback="/(drawer)/purchase-orders" />,
        }}
      />
      <Drawer.Screen
        name="po-approvals"
        options={{
          title: 'PO Approvals',
          drawerLabel: 'PO Approvals',
        }}
      />
      <Drawer.Screen
        name="entities"
        options={{
          title: 'Assigned Entities',
          drawerLabel: 'Assigned Entities',
        }}
      />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  headerBtn: {
    marginLeft: 14,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightRow: {
    marginRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
