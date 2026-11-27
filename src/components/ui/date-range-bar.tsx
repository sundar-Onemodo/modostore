import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Brand, Radius, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { setDateRange } from '@/store/slices/filtersSlice';
import {
  formatDateYYYYMMDD,
  formatDisplayDate,
  getPresetDateRange,
  isValidYYYYMMDD,
} from '@/utils/date';

interface DateRangeBarProps {
  showDateFilter?: boolean;
  onOpenEntitySwitcher?: () => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function DateRangeBar({
  showDateFilter = true,
  onOpenEntitySwitcher,
}: DateRangeBarProps) {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const { entityId, fromDate, toDate, entities } = useAppSelector((s) => s.filters);

  const [modalVisible, setModalVisible] = useState(false);
  const [draftFrom, setDraftFrom] = useState(fromDate);
  const [draftTo, setDraftTo] = useState(toDate);
  const [selectingField, setSelectingField] = useState<'from' | 'to'>('from');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeEntity = entities.find((e) => String(e.id) === String(entityId));
  const entityLabel = activeEntity ? activeEntity.name : 'Active Store';

  const openDateModal = () => {
    setDraftFrom(fromDate);
    setDraftTo(toDate);
    setValidationError(null);
    setSelectingField('from');
    setModalVisible(true);
  };

  const applyPreset = (preset: 'today' | '7d' | 'month' | '30d') => {
    const range = getPresetDateRange(preset);
    setDraftFrom(range.fromDate);
    setDraftTo(range.toDate);
    setValidationError(null);
  };

  const handleApply = () => {
    if (!isValidYYYYMMDD(draftFrom) || !isValidYYYYMMDD(draftTo)) {
      setValidationError('Dates must be valid in YYYY-MM-DD format.');
      return;
    }
    if (draftFrom > draftTo) {
      setValidationError('From date cannot be later than To date.');
      return;
    }
    dispatch(setDateRange({ fromDate: draftFrom, toDate: draftTo }));
    setModalVisible(false);
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handleSelectCalendarDay = (day: number) => {
    const picked = formatDateYYYYMMDD(new Date(year, month, day));
    setValidationError(null);
    if (selectingField === 'from') {
      setDraftFrom(picked);
      if (picked > draftTo) {
        setDraftTo(picked);
      }
      setSelectingField('to');
    } else {
      if (picked < draftFrom) {
        setDraftFrom(picked);
      } else {
        setDraftTo(picked);
      }
    }
  };

  const monthTitle = calendarMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <View style={styles.bar}>
        <Pressable
          onPress={onOpenEntitySwitcher}
          style={({ pressed }) => [
            styles.chip,
            Shadows.sm,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <View style={[styles.chipDot, { backgroundColor: Brand.emerald }]} />
          <Ionicons name="business-outline" size={14} color={Brand.indigo} />
          <Text style={[styles.chipText, { color: theme.text }]} numberOfLines={1}>
            {entityLabel}
          </Text>
          {onOpenEntitySwitcher ? (
            <Ionicons name="chevron-down" size={13} color={theme.textMuted} />
          ) : null}
        </Pressable>

        {showDateFilter ? (
          <Pressable
            onPress={openDateModal}
            style={({ pressed }) => [
              styles.chip,
              styles.dateChip,
              Shadows.sm,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <Ionicons name="calendar-outline" size={14} color={Brand.indigo} />
            <Text style={[styles.chipText, { color: theme.text }]} numberOfLines={1}>
              {fromDate === toDate
                ? formatDisplayDate(fromDate)
                : `${formatDisplayDate(fromDate)} – ${formatDisplayDate(toDate)}`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}>
        <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />
          <Animated.View
            entering={FadeInDown.duration(220).springify()}
            style={[
              styles.modalCard,
              Shadows.lg,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>
                    Filter Date Range
                  </Text>
                  <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
                    API format: YYYY-MM-DD
                  </Text>
                </View>
                <Pressable onPress={() => setModalVisible(false)} hitSlop={10}>
                  <Ionicons name="close" size={22} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.presetRow}>
                {[
                  { key: 'today', label: 'Today' },
                  { key: '7d', label: 'Last 7D' },
                  { key: 'month', label: 'This Month' },
                  { key: '30d', label: 'Last 30D' },
                ].map((preset) => (
                  <Pressable
                    key={preset.key}
                    onPress={() =>
                      applyPreset(preset.key as 'today' | '7d' | 'month' | '30d')
                    }
                    style={({ pressed }) => [
                      styles.presetBtn,
                      {
                        backgroundColor: Brand.indigoSoft,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}>
                    <Text style={styles.presetText}>{preset.label}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.inputsRow}>
                <Pressable
                  onPress={() => setSelectingField('from')}
                  style={[
                    styles.dateInputBox,
                    {
                      backgroundColor: theme.background,
                      borderColor:
                        selectingField === 'from' ? Brand.indigo : theme.border,
                    },
                  ]}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>
                    FROM DATE
                  </Text>
                  <TextInput
                    value={draftFrom}
                    onChangeText={(txt) => {
                      setDraftFrom(txt);
                      setValidationError(null);
                    }}
                    onFocus={() => setSelectingField('from')}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.dateInput, { color: theme.text }]}
                    maxLength={10}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setSelectingField('to')}
                  style={[
                    styles.dateInputBox,
                    {
                      backgroundColor: theme.background,
                      borderColor: selectingField === 'to' ? Brand.indigo : theme.border,
                    },
                  ]}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>
                    TO DATE
                  </Text>
                  <TextInput
                    value={draftTo}
                    onChangeText={(txt) => {
                      setDraftTo(txt);
                      setValidationError(null);
                    }}
                    onFocus={() => setSelectingField('to')}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.dateInput, { color: theme.text }]}
                    maxLength={10}
                  />
                </Pressable>
              </View>

              <View
                style={[
                  styles.calendarCard,
                  { backgroundColor: theme.background, borderColor: theme.border },
                ]}>
                <View style={styles.calendarHeader}>
                  <Pressable
                    onPress={() => setCalendarMonth(new Date(year, month - 1, 1))}
                    style={[styles.calNavBtn, { backgroundColor: theme.surface }]}>
                    <Ionicons name="chevron-back" size={16} color={theme.text} />
                  </Pressable>
                  <Text style={[styles.calMonthText, { color: theme.text }]}>
                    {monthTitle}
                  </Text>
                  <Pressable
                    onPress={() => setCalendarMonth(new Date(year, month + 1, 1))}
                    style={[styles.calNavBtn, { backgroundColor: theme.surface }]}>
                    <Ionicons name="chevron-forward" size={16} color={theme.text} />
                  </Pressable>
                </View>

                <View style={styles.weekRow}>
                  {WEEKDAYS.map((wd) => (
                    <Text key={wd} style={[styles.weekText, { color: theme.textMuted }]}>
                      {wd}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {cells.map((day, idx) => {
                    if (!day) {
                      return <View key={`empty-${idx}`} style={styles.dayCell} />;
                    }
                    const ymd = formatDateYYYYMMDD(new Date(year, month, day));
                    const isEdge = ymd === draftFrom || ymd === draftTo;
                    const inRange = ymd > draftFrom && ymd < draftTo;
                    return (
                      <Pressable
                        key={ymd}
                        onPress={() => handleSelectCalendarDay(day)}
                        style={[
                          styles.dayCell,
                          inRange && { backgroundColor: Brand.indigoSoft },
                          isEdge && { backgroundColor: Brand.indigo },
                        ]}>
                        <Text
                          style={[
                            styles.dayText,
                            { color: isEdge ? '#FFFFFF' : theme.text },
                            isEdge && { fontWeight: '700' },
                          ]}>
                          {day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {validationError ? (
                <View style={[styles.errorBanner, { backgroundColor: Brand.roseSoft }]}>
                  <Ionicons name="alert-circle" size={16} color={Brand.rose} />
                  <Text style={[styles.errorText, { color: Brand.rose }]}>
                    {validationError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setModalVisible(false)}
                  style={[
                    styles.modalBtn,
                    {
                      backgroundColor: theme.backgroundElement,
                    },
                  ]}>
                  <Text style={[styles.modalBtnText, { color: theme.text }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleApply}
                  style={[styles.modalBtn, { backgroundColor: Brand.indigo }]}>
                  <Text style={[styles.modalBtnText, { color: '#FFFFFF' }]}>
                    Apply Filter
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dateChip: {
    flex: 1,
    minWidth: 170,
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.68)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  presetText: {
    color: Brand.indigo,
    fontSize: 12,
    fontWeight: '700',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  dateInputBox: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  dateInput: {
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  calendarCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthText: {
    fontSize: 14,
    fontWeight: '700',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 1,
  },
  dayText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radius.md,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
