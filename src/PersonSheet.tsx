// Add / edit a person as a bottom sheet (1.3.0): Cancel – title – Save on top,
// Save disabled while the name is empty, "Year unknown" option, delete for existing people.
import React from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { DatePickerField, Pill } from './components';
import { t } from './i18n';
import type { ThemeColors, createStyles } from './theme';
import type { Locale, Person } from './types';
import { Switch } from './ui';
import { UNKNOWN_YEAR } from './utils';

export const DAYS_BEFORE_OPTIONS = [0, 1, 3, 7, 14];
export function daysBeforeText(L: Locale, n: number) {
  return n === 0 ? t(L, 'daysBeforeNone') : t(L, 'daysBeforeN', { n });
}

export function PersonSheet({
  person,
  isNew,
  onChange,
  onSave,
  onCancel,
  onDelete,
  sameDayTime,
  isPro,
  onProLocked,
  L,
  styles,
  C,
  themeVariant,
}: {
  person: Person | null;
  isNew: boolean;
  onChange: (update: (p: Person) => Person) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: (p: Person) => void;
  sameDayTime: string;
  isPro: boolean;
  // Free user tapped a Pro option: close the sheet, then show the Pro screen (after onDismiss).
  onProLocked: () => void;
  L: Locale;
  styles: ReturnType<typeof createStyles>;
  C: ThemeColors;
  themeVariant: 'light' | 'dark';
}) {
  const canSave = !!person?.name.trim();
  const afterClose = React.useRef<(() => void) | null>(null);
  // Ask first: going to the Pro screen closes this sheet (and drops unsaved changes).
  function proLocked() {
    Alert.alert(t(L, 'proLockedTitle'), t(L, 'proLockedMsg'), [
      { text: t(L, 'cancel'), style: 'cancel' },
      {
        text: t(L, 'proCardCta'),
        onPress: () => {
          afterClose.current = onProLocked;
          onCancel();
          if (Platform.OS !== 'ios') setTimeout(runAfterClose, 300); // no onDismiss on Android
        },
      },
    ]);
  }
  function runAfterClose() {
    const f = afterClose.current;
    afterClose.current = null;
    f?.();
  }

  function toggleYearUnknown(v: boolean) {
    onChange((p) => ({
      ...p,
      yearUnknown: v || undefined,
      // keep day + month; the placeholder year is only used while the year is unknown
      dateISO: v ? `${UNKNOWN_YEAR}${p.dateISO.slice(4)}` : p.dateISO,
    }));
  }

  return (
    <Modal visible={person !== null} transparent animationType="slide" statusBarTranslucent onRequestClose={onCancel} onDismiss={runAfterClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <View style={{ maxHeight: '92%', backgroundColor: C.modalBg, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: C.modalBorder }}>
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.pillBorder, marginTop: 8 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 }}>
            <Pressable onPress={onCancel} style={{ paddingVertical: 12 }} accessibilityRole="button" hitSlop={8}>
              <Text style={{ color: C.textDim, fontSize: 16 }}>{t(L, 'cancel')}</Text>
            </Pressable>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }} accessibilityRole="header">
              {isNew ? t(L, 'newPerson') : t(L, 'editPerson')}
            </Text>
            <Pressable
              onPress={onSave}
              disabled={!canSave}
              style={{ paddingVertical: 12 }}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave }}
              hitSlop={8}
            >
              <Text style={{ color: canSave ? C.link : C.textMuted, fontSize: 16, fontWeight: '700', opacity: canSave ? 1 : 0.6 }}>{t(L, 'save')}</Text>
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 34, gap: 16 }}>
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'nameLabel')}</Text>
              <TextInput
                value={person?.name}
                onChangeText={(v) => onChange((p) => ({ ...p, name: v }))}
                placeholder={t(L, 'namePlaceholder')}
                placeholderTextColor={C.placeholder}
                style={[styles.input, { marginTop: 0 }]}
                autoFocus={isNew}
                returnKeyType="done"
                accessibilityLabel={t(L, 'nameLabel')}
              />
              {!canSave && <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'saveHint')}</Text>}
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'typeLabel')}</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(['birthday', 'anniversary', 'other'] as const).map((tp) => (
                  <Pill key={tp} active={person?.type === tp} onPress={() => onChange((p) => ({ ...p, type: tp }))} styles={styles}>
                    {t(L, tp)}
                  </Pill>
                ))}
              </View>
            </View>

            {person?.type === 'other' && (
              <View style={{ gap: 6 }}>
                <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'labelLabel')}</Text>
                <TextInput
                  value={person?.label}
                  onChangeText={(v) => onChange((p) => ({ ...p, label: v }))}
                  style={[styles.input, { marginTop: 0 }]}
                  accessibilityLabel={t(L, 'labelLabel')}
                />
              </View>
            )}

            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'dateLabel')}</Text>
              {person && (
                <DatePickerField
                  valueISO={person.dateISO}
                  hideYear={!!person.yearUnknown}
                  onChange={(iso) => onChange((p) => ({ ...p, dateISO: iso }))}
                  styles={styles}
                  C={C}
                  themeVariant={themeVariant}
                  L={L}
                />
              )}
            </View>

            <View style={{ borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.cardBg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'yearUnknown')}</Text>
                  <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'yearUnknownSub')}</Text>
                </View>
                <Switch value={!!person?.yearUnknown} onChange={toggleYearUnknown} C={C} label={t(L, 'yearUnknown')} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: 1, borderTopColor: C.cardBorder }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'sameDay')}</Text>
                  <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'sameDaySub', { time: sameDayTime })}</Text>
                </View>
                <Switch
                  value={person?.sameDayReminder ?? true}
                  onChange={(v) => onChange((p) => ({ ...p, sameDayReminder: v }))}
                  C={C}
                  label={t(L, 'sameDay')}
                />
              </View>
            </View>

            {/* 1.4.0 (Pro): extra reminder X days before */}
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'daysBeforeLabel')}{isPro ? '' : ' · Pro 🔒'}</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {DAYS_BEFORE_OPTIONS.map((n) => (
                  <Pill
                    key={n}
                    small
                    active={(isPro ? person?.daysBefore ?? 0 : 0) === n}
                    onPress={() => (isPro ? onChange((p) => ({ ...p, daysBefore: n || undefined })) : n ? proLocked() : undefined)}
                    styles={styles}
                  >
                    {daysBeforeText(L, n)}
                  </Pill>
                ))}
              </View>
              <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'daysBeforeSub', { time: sameDayTime })}</Text>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'phoneLabel')}</Text>
              <TextInput
                value={person?.phone ?? ''}
                onChangeText={(v) => onChange((p) => ({ ...p, phone: v.trim() ? v : undefined }))}
                placeholder="+31 6 12345678"
                placeholderTextColor={C.placeholder}
                keyboardType="phone-pad"
                style={[styles.input, { marginTop: 0 }]}
                accessibilityLabel={t(L, 'phoneLabel')}
              />
              <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'phoneSub')}</Text>
            </View>

            {!isNew && person && (
              <Pressable onPress={() => onDelete(person)} style={{ alignItems: 'center', paddingVertical: 12 }} accessibilityRole="button">
                <Text style={{ color: '#ef4444', fontSize: 16, fontWeight: '600' }}>{t(L, 'deletePerson')}</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
