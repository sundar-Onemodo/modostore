import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, Radius } from '@/constants/theme';

interface StatusBadgeProps {
  status?: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (!status) return null;
  const normalized = status.trim().toLowerCase();

  let bg: string = Brand.indigoSoft;
  let color: string = Brand.indigo;

  if (
    /approved|completed|delivered|paid|active|in stock|success|confirmed|settled/i.test(normalized)
  ) {
    bg = Brand.emeraldSoft;
    color = Brand.emeraldDark;
  } else if (/pending|processing|partial|low stock|waiting|draft|open/i.test(normalized)) {
    bg = Brand.amberSoft;
    color = Brand.amberDark;
  } else if (
    /rejected|cancelled|canceled|failed|overdue|out of stock|expired|unpaid/i.test(normalized)
  ) {
    bg = Brand.roseSoft;
    color = Brand.roseDark;
  }

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
    letterSpacing: 0.2,
  },
});
