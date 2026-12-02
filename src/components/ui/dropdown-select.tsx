import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface DropdownOption<T extends string | number = string | number> {
  label: string;
  value: T;
  description?: string;
  color?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface DropdownSelectProps<T extends string | number = string | number> {
  label?: string;
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
}

export function DropdownSelect<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: DropdownSelectProps<T>) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          Shadows.sm,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <View style={styles.triggerLeft}>
          {label ? (
            <Text style={[styles.triggerLabel, { color: theme.textMuted }]}>{label}</Text>
          ) : null}
          <View style={styles.selectedRow}>
            {selected?.icon ? (
              <Ionicons
                name={selected.icon}
                size={16}
                color={selected.color ?? Brand.indigo}
              />
            ) : null}
            <Text style={[styles.triggerValue, { color: theme.text }]}>
              {selected?.label ?? value}
            </Text>
          </View>
        </View>
        <View style={[styles.chevronWrap, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="chevron-down" size={16} color={theme.textSecondary} />
        </View>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <Animated.View
            entering={FadeInDown.duration(220).springify()}
            style={[
              styles.sheet,
              Shadows.lg,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {label || 'Select Option'}
              </Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.optionsList}>
              {options.map((opt) => {
                const active = opt.value === value;
                const accentColor = opt.color ?? Brand.indigo;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        backgroundColor: active ? `${accentColor}18` : theme.background,
                        borderColor: active ? accentColor : theme.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}>
                    <View style={styles.optionLeft}>
                      {opt.icon ? (
                        <View
                          style={[
                            styles.optionIcon,
                            { backgroundColor: `${accentColor}20` },
                          ]}>
                          <Ionicons name={opt.icon} size={18} color={accentColor} />
                        </View>
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: theme.text }]}>
                          {opt.label}
                        </Text>
                        {opt.description ? (
                          <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                            {opt.description}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    {active ? (
                      <Ionicons name="checkmark-circle" size={22} color={accentColor} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  triggerLeft: {
    gap: 2,
  },
  triggerLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  triggerValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  chevronWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  optionsList: {
    gap: 10,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
});
