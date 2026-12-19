// Settings as one full page (1.3.0): Notifications · Display · Backup · Pro · About.
// Rendered as an overlay View inside the main screen, NOT as an RN <Modal>: the native
// paywall, share sheet and document picker can then always be presented (iOS cannot show
// those on top of one of our modals, see CLAUDE.md).
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { BackHandler, Linking, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pill, TimePickerButton } from './components';
import { FREE_LIMIT, appVersion } from './constants';
import { STR, WEEKDAY_ABBR, t } from './i18n';
import { LANGUAGE_NAMES } from './i18n-v130';
import type { ThemeColors, createStyles } from './theme';
import type { Locale, Settings } from './types';
import { DAYS_BEFORE_OPTIONS, daysBeforeText } from './PersonSheet';
import { Row, Section, Switch } from './ui';
import { formatDMY_localized } from './utils';

const LOCALES: Locale[] = ['nl', 'en', 'de', 'es', 'pt', 'fr', 'it'];

export function SettingsPage({
  settings,
  setSettings,
  peopleCount,
  isPro,
  rcUserId,
  restoring,
  onClose,
  onExport,
  onImport,
  onRestore,
  onProInfo,
  onContacts,
  onPickBackupFolder,
  onBackupNow,
  styles,
  C,
  themeVariant,
}: {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  peopleCount: number;
  isPro: boolean;
  rcUserId: string;
  restoring: boolean;
  onClose: () => void;
  onExport: () => void;
  onImport: () => void;
  onRestore: () => void;
  // 1.4.0
  onProInfo: () => void;
  onContacts: () => void;
  onPickBackupFolder: () => void;
  onBackupNow: () => void;
  styles: ReturnType<typeof createStyles>;
  C: ThemeColors;
  themeVariant: 'light' | 'dark';
}) {
  const L = settings.locale;
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const weekdayAbbr: string[] = Array.isArray(WEEKDAY_ABBR[L]) ? WEEKDAY_ABBR[L] : WEEKDAY_ABBR.en;
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  // Pro options: free users go to the Pro screen instead.
  const pro = (fn: () => void) => () => (isPro ? fn() : onProInfo());
  const lock = isPro ? '' : ' 🔒';
  const [newTpl, setNewTpl] = React.useState('');
  const templates = settings.templates ?? [];
  const autoMode = settings.autoBackup ?? 'off';
  const folderName = settings.backupDirUri ? decodeURIComponent(settings.backupDirUri).split(/[/:]/).filter(Boolean).pop() : undefined;

  // Android back button closes the page instead of the app.
  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <Animated.View
      entering={SlideInRight.duration(220)}
      exiting={SlideOutRight.duration(180)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 4 }}>
          <Pressable
            onPress={onClose}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel={t(L, 'back')}
          >
            <Ionicons name="chevron-back" size={26} color={C.link} />
          </Pressable>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '700' }} accessibilityRole="header">
            {t(L, 'settings')}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48 }}>
          {/* Notifications */}
          <Section title={t(L, 'sectionNotifications')} C={C}>
            <Row
              label={t(L, 'weeklySummary')}
              sub={t(L, 'weeklySummarySub')}
              C={C}
              right={
                <Switch
                  value={settings.weeklySummaryEnabled}
                  onChange={(v) => set({ weeklySummaryEnabled: v })}
                  C={C}
                  label={t(L, 'weeklySummary')}
                />
              }
            />
            {settings.weeklySummaryEnabled && (
              <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
                <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'weeklyDay')}</Text>
                <View style={styles.weekdayRow}>
                  {[1, 2, 3, 4, 5, 6, 0].map((jsDay) => {
                    // settings: 1 = Sunday … 7 = Saturday (see notifications.ts); labels are JS order (0 = Sunday)
                    const value = jsDay + 1;
                    const active = settings.weeklySummaryWeekday === value;
                    return (
                      <Pressable
                        key={jsDay}
                        onPress={() => set({ weeklySummaryWeekday: value })}
                        style={[
                          styles.weekdayCell,
                          { borderColor: active ? C.pillActiveBorder : C.pillBorder, backgroundColor: active ? C.pillActiveBg : C.pillBg },
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`${t(L, 'weeklyDay')} ${weekdayAbbr[jsDay]}`}
                      >
                        <Text style={[styles.weekdayCellText, { color: active ? C.text : C.textDim }]} numberOfLines={1} allowFontScaling={false}>
                          {weekdayAbbr[jsDay]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
            {settings.weeklySummaryEnabled && (
              <Row
                label={t(L, 'weeklyTime')}
                C={C}
                right={
                  <TimePickerButton
                    hour={settings.weeklySummaryHour}
                    minute={settings.weeklySummaryMinute}
                    onChange={(h, m) => set({ weeklySummaryHour: h, weeklySummaryMinute: m })}
                    styles={styles}
                    C={C}
                    themeVariant={themeVariant}
                    L={L}
                  />
                }
              />
            )}
            <Row
              label={t(L, 'sameDayTime')}
              C={C}
              right={
                <TimePickerButton
                  hour={settings.sameDayHour}
                  minute={settings.sameDayMinute}
                  onChange={(h, m) => set({ sameDayHour: h, sameDayMinute: m })}
                  styles={styles}
                  C={C}
                  themeVariant={themeVariant}
                  L={L}
                />
              }
            />
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
              <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'defaultDaysBefore')}{lock}</Text>
              <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'defaultDaysBeforeSub')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {DAYS_BEFORE_OPTIONS.map((n) => (
                  <Pill
                    key={n}
                    small
                    active={(isPro ? settings.defaultDaysBefore ?? 0 : 0) === n}
                    onPress={pro(() => set({ defaultDaysBefore: n }))}
                    styles={styles}
                  >
                    {daysBeforeText(L, n)}
                  </Pill>
                ))}
              </View>
            </View>
          </Section>

          {/* Display */}
          <Section title={t(L, 'sectionDisplay')} C={C}>
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
              <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'language')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {LOCALES.map((code) => (
                  <Pill key={code} small active={L === code} onPress={() => set({ locale: code })} styles={styles}>
                    {LANGUAGE_NAMES[code]}
                  </Pill>
                ))}
              </View>
            </View>
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
              <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'theme')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Pill small active={settings.themeMode === 'system'} onPress={() => set({ themeMode: 'system' })} styles={styles}>{t(L, 'themeSystem')}</Pill>
                <Pill small active={settings.themeMode === 'dark'} onPress={() => set({ themeMode: 'dark' })} styles={styles}>{t(L, 'themeDark')}</Pill>
                <Pill small active={settings.themeMode === 'light'} onPress={() => set({ themeMode: 'light' })} styles={styles}>{t(L, 'themeLight')}</Pill>
              </View>
            </View>
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
              <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'sortLabel')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Pill small active={settings.sortMode === 'next'} onPress={() => set({ sortMode: 'next' })} styles={styles}>{t(L, 'next')}</Pill>
                <Pill small active={settings.sortMode === 'name'} onPress={() => set({ sortMode: 'name' })} styles={styles}>{t(L, 'nameSort')}</Pill>
              </View>
            </View>
            <Row
              label={t(L, 'confetti')}
              sub={t(L, 'confettiSub')}
              C={C}
              right={<Switch value={settings.confetti ?? true} onChange={(v) => set({ confetti: v })} C={C} label={t(L, 'confetti')} />}
            />
          </Section>

          {/* Backup */}
          <Section title={t(L, 'sectionBackup')} foot={t(L, 'backupFoot')} C={C}>
            <Row
              label={t(L, 'backupExport')}
              sub={settings.lastBackupISO ? t(L, 'lastBackup', { date: formatDMY_localized(settings.lastBackupISO, L) }) : t(L, 'lastBackupNever')}
              link
              onPress={onExport}
              C={C}
            />
            <Row label={t(L, 'backupImport')} sub={t(L, 'backupImportSub')} link onPress={onImport} C={C} />
          </Section>

          {/* 1.4.0 (Pro): automatic backup + import from Contacts */}
          <Section title={t(L, 'sectionAutoBackup') + lock} foot={Platform.OS === 'ios' ? t(L, 'autoBackupFootIos') : t(L, 'autoBackupFootAndroid')} C={C}>
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
              <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'autoBackup')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(['off', 'weekly', 'monthly'] as const).map((m) => (
                  <Pill
                    key={m}
                    small
                    active={(isPro ? autoMode : 'off') === m}
                    onPress={pro(() => {
                      set({ autoBackup: m });
                      if (m !== 'off' && Platform.OS === 'android' && !settings.backupDirUri) onPickBackupFolder();
                    })}
                    styles={styles}
                  >
                    {t(L, m === 'off' ? 'autoBackupOff' : m === 'weekly' ? 'autoBackupWeekly' : 'autoBackupMonthly')}
                  </Pill>
                ))}
              </View>
            </View>
            {isPro && autoMode !== 'off' && Platform.OS === 'android' && (
              <Row label={t(L, 'backupFolder')} sub={folderName ?? t(L, 'backupFolderNone')} link onPress={onPickBackupFolder} C={C} />
            )}
            {isPro && autoMode !== 'off' && (
              <Row
                label={t(L, 'backupNow')}
                sub={settings.lastAutoBackupISO ? t(L, 'lastAutoBackup', { date: formatDMY_localized(settings.lastAutoBackupISO, L) }) : t(L, 'lastBackupNever')}
                link
                onPress={onBackupNow}
                C={C}
              />
            )}
            <Row label={t(L, 'contactsImport') + lock} sub={t(L, 'contactsImportSub')} link onPress={pro(onContacts)} C={C} />
          </Section>

          {/* 1.4.0 (Pro): own congratulation texts */}
          <Section title={t(L, 'sectionTemplates') + lock} foot={t(L, 'templatesFoot')} C={C}>
            {templates.map((tpl, i) => (
              <Row
                key={`${i}:${tpl}`}
                label={tpl}
                C={C}
                right={
                  <Pressable
                    onPress={() => set({ templates: templates.filter((_, k) => k !== i) })}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`${t(L, 'delete')}: ${tpl}`}
                  >
                    <Ionicons name="trash-outline" size={20} color={C.textMuted} />
                  </Pressable>
                }
              />
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
              <TextInput
                value={newTpl}
                onChangeText={setNewTpl}
                onFocus={() => { if (!isPro) onProInfo(); }}
                placeholder={t(L, 'templatePlaceholder')}
                placeholderTextColor={C.placeholder}
                style={[styles.input, { flex: 1, marginTop: 0 }]}
                editable={isPro}
                multiline
                accessibilityLabel={t(L, 'templateAdd')}
              />
              <Pressable
                onPress={pro(() => {
                  const v = newTpl.trim();
                  if (!v) return;
                  set({ templates: [...templates, v] });
                  setNewTpl('');
                })}
                style={{ paddingHorizontal: 6, paddingVertical: 8 }}
                accessibilityRole="button"
                accessibilityLabel={t(L, 'templateAdd')}
              >
                <Ionicons name="add-circle" size={30} color={C.link} />
              </Pressable>
            </View>
          </Section>

          {/* Pro */}
          <Section title={t(L, 'sectionPro')} C={C}>
            <Row
              label={t(L, 'proStatus')}
              value={isPro ? t(L, 'proActive') : t(L, 'proStatusFree', { count: peopleCount, limit: FREE_LIMIT })}
              C={C}
            />
            {!isPro && <Row label={t(L, 'unlockPro')} sub={t(L, 'unlockProSub')} link onPress={onProInfo} C={C} />}
            {isPro && <Row label={t(L, 'proWhatsIn')} onPress={onProInfo} C={C} />}
            <Row label={t(L, 'restorePurchases')} link onPress={onRestore} disabled={restoring} C={C} />
          </Section>

          {/* About */}
          <Section title={t(L, 'sectionAbout')} C={C}>
            <Row label={t(L, 'aboutApp')} onPress={() => setAboutOpen((o) => !o)} C={C}
              right={<Ionicons name={aboutOpen ? 'chevron-up' : 'chevron-down'} size={18} color={C.textMuted} />} />
            {aboutOpen && (
              <Text style={{ color: C.textDim, fontSize: 14, lineHeight: 20, paddingHorizontal: 14, paddingVertical: 10 }}>
                {t(L, 'aboutAppText')}
              </Text>
            )}
            <Row label={t(L, 'version')} value={appVersion} C={C} />
            <Row label={t(L, 'website')} onPress={() => Linking.openURL(STR[L].websiteUrl)} accessibilityRole="link" C={C}
              right={<Ionicons name="open-outline" size={18} color={C.textMuted} />} />
            <Row label={t(L, 'privacyPolicy')} onPress={() => Linking.openURL(STR[L].privacyUrl)} accessibilityRole="link" C={C}
              right={<Ionicons name="open-outline" size={18} color={C.textMuted} />} />
            <Row label={t(L, 'termsAndConditions')} onPress={() => Linking.openURL(STR[L].termsUrl)} accessibilityRole="link" C={C}
              right={<Ionicons name="open-outline" size={18} color={C.textMuted} />} />
            {!!rcUserId && <Row label={t(L, 'customerId')} sub={rcUserId} C={C} />}
          </Section>
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
