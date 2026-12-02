import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/tabs';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';

const TAB_ICONS: Record<
  string,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap; label: string }
> = {
  index: { active: 'grid', inactive: 'grid-outline', label: 'Dashboard' },
  sales: { active: 'trending-up', inactive: 'trending-up-outline', label: 'Sales' },
  outstanding: { active: 'wallet', inactive: 'wallet-outline', label: 'Outstanding' },
  profile: { active: 'person-circle', inactive: 'person-circle-outline', label: 'Profile' },
};

export function GlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const bottomOffset = Math.max(insets.bottom, 12) + 8;

  const content = (
    <View style={styles.tabRow}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const meta = TAB_ICONS[route.name] ?? {
          active: 'ellipse',
          inactive: 'ellipse-outline',
          label: options.title || route.name,
        };
        const label =
          typeof options.tabBarLabel === 'string' ? options.tabBarLabel : meta.label;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            Haptics.selectionAsync().catch(() => {});
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [
              styles.tabItem,
              isFocused && styles.tabItemFocused,
              { opacity: pressed ? 0.8 : 1 },
            ]}>
            <View style={[styles.tabPill, isFocused && styles.tabPillActive]}>
              <Ionicons
                name={isFocused ? meta.active : meta.inactive}
                size={isFocused ? 22 : 20}
                color={isFocused ? Brand.indigo : '#475569'}
              />
              <Text
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: bottomOffset }]}>
      <View style={styles.shadowShell}>
        {useLiquidGlass ? (
          <GlassView
            glassEffectStyle="regular"
            colorScheme="light"
            isInteractive
            tintColor="rgba(255, 255, 255, 0.78)"
            style={styles.glassContainer}>
            {content}
          </GlassView>
        ) : (
          <View style={styles.glassContainer}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={80}
                tint="systemChromeMaterialLight"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <LinearGradient
              colors={[
                'rgba(255, 255, 255, 0.94)',
                'rgba(244, 248, 255, 0.88)',
                'rgba(255, 255, 255, 0.92)',
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.topHighlight} pointerEvents="none" />
            {content}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  shadowShell: {
    width: '100%',
    maxWidth: 540,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    ...Platform.select({
      ios: {
        shadowColor: '#1E293B',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.14,
        shadowRadius: 22,
      },
      android: {
        elevation: 10,
      },
      default: {
        shadowColor: '#1E293B',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.14,
        shadowRadius: 22,
      },
    }),
  },
  glassContainer: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 1)',
    borderRadius: 1,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemFocused: {
    transform: [{ translateY: -2 }],
  },
  tabPill: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 24,
    gap: 2,
  },
  tabPillActive: {
    backgroundColor: 'rgba(79, 70, 229, 0.12)',
    borderRadius: 24,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
  },
  tabLabelActive: {
    color: Brand.indigo,
    fontWeight: '800',
  },
});
