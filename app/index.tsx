// Externe imports
import { Ionicons } from '@expo/vector-icons';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import {
  isSameDay,
  isWithinInterval,
  startOfDay
} from 'date-fns';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { getLocales } from 'expo-localization';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  useColorScheme
} from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';

import {
  buildNotificationSignature,
  ensureAndroidChannels,
  ensureNotifPerms,
  rescheduleAllNotifications
} from '../src/notifications';
import { Onboarding, type OnboardingNext } from '../src/Onboarding';
import { PersonSheet } from '../src/PersonSheet';
import { SettingsPage } from '../src/SettingsPage';
import { BackupNudgeCard, ON_ACCENT, PersonRow, ProCard, haptic } from '../src/ui';
import { autoBackupDue, backupNudgeDue, pickBackupFolder, writeAutoBackup } from '../src/backup';
import { Confetti } from '../src/Confetti';
import { type ContactCandidate, toPerson } from '../src/contacts';
import { ContactsImport } from '../src/ContactsImport';
import { GreetSheet } from '../src/GreetSheet';
import { ProInfo } from '../src/ProInfo';

// locale imports
import { Pill } from '../src/components';
import { ENTITLEMENT_ID, FREE_LIMIT, K_PEOPLE, K_PRO_CACHE, K_SETTINGS, PRO_CARD_FROM, RC_API_KEY } from '../src/constants';
import { useDebouncedEffect } from '../src/hooks';
import { t } from '../src/i18n';
import { getJSON, setJSON } from '../src/storage';
import { THEME, createStyles, type ThemeColors } from '../src/theme';
import type { Locale, Person, Settings } from '../src/types';
import { CSV_HEADER, formatDMY_localized, nextOccurrence, parseCSV, toCSVRow, toISODateLocal, uuid } from '../src/utils';
// ------------------------------------

// Splash auto-hide 
SplashScreen.preventAutoHideAsync().catch(() => { });

const SUPPORTED_LOCALES: Locale[] = ['nl', 'en', 'de', 'es', 'pt', 'fr', 'it'];

// Language of the phone, used when the user has never chosen a language in Settings.
function deviceLocale(): Locale {
  try {
    const code = getLocales()?.[0]?.languageCode?.toLowerCase();
    if (code && (SUPPORTED_LOCALES as string[]).includes(code)) return code as Locale;
  } catch { /* fall through */ }
  return 'en';
}

// ============== Main ==============
export default function Index() {
  const [people, setPeople] = useState<Person[]>([]);
  const [settings, setSettings] = useState<Settings>({
    weeklySummaryEnabled: true,
    weeklySummaryWeekday: 1,
    weeklySummaryHour: 9,
    weeklySummaryMinute: 0,
    sameDayHour: 9,
    sameDayMinute: 0,
    locale: deviceLocale(),
    search: '',
    filterType: 'all',
    sortMode: 'next',
    themeMode: 'system',
  });
  const L: Locale = settings.locale;
  const scheme = useColorScheme();
  const effectiveTheme: 'light' | 'dark' = settings.themeMode === 'system' ? (scheme === 'light' ? 'light' : 'dark') : settings.themeMode;
  const C = useMemo<ThemeColors>(() => THEME[effectiveTheme] as ThemeColors, [effectiveTheme]);
  const styles = useMemo(() => createStyles(C), [C]);

  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const insets = useSafeAreaInsets();

  // First start (1.3.0). Decided once the stored data has been read.
  const [showOnboarding, setShowOnboarding] = useState(false);
  // Bumped after the user answered the permission prompt, so notifications get scheduled.
  const [permTick, setPermTick] = useState(0);

  // Pro status. Start from the last known value (cached locally) so a paying user
  // keeps Pro when RevenueCat can't be reached (offline, slow network, store hiccup).
  // RevenueCat remains the source of truth: every CustomerInfo we receive overwrites it.
  // Storage is async (AsyncStorage), so the cached value is loaded in an effect below.
  const [isPro, setIsProState] = useState<boolean>(false);
  const [rcUserId, setRcUserId] = useState<string>('');
  const rcConfigured = useRef(false);
  const rcInfoReceived = useRef(false);

  useEffect(() => {
    getJSON<boolean>(K_PRO_CACHE)
      .then((cached) => {
        // Only use the cache if RevenueCat hasn't answered yet.
        if (!rcInfoReceived.current && cached === true) setIsProState(true);
      })
      .catch(() => {});
  }, []);

  const applyCustomerInfo = useCallback((info: CustomerInfo) => {
    const active = !!info.entitlements?.active?.[ENTITLEMENT_ID];
    rcInfoReceived.current = true;
    setIsProState(active);
    void setJSON(K_PRO_CACHE, active).catch(() => {});
    return active;
  }, []);

  // Force refresh at local midnight so "Today" / "This week" roll over automatically
  const [dayTick, forceTick] = React.useState(0);
  // One Date per day (was: a new Date every render, which made every useMemo below useless).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nowDate = useMemo(() => new Date(), [dayTick]);

  React.useEffect(() => {
    const now = new Date();
    const msToMidnight =
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0).getTime() - now.getTime();
    const t = setTimeout(() => {
      forceTick((x) => x + 1);
      const i = setInterval(() => forceTick((x) => x + 1), 24 * 60 * 60 * 1000);
      // @ts-ignore
      t._interval = i;
    }, msToMidnight);
    return () => {
      // @ts-ignore
      if (t._interval) clearInterval(t._interval);
      clearTimeout(t);
    };
  }, []);  

  // True once people + settings have been read from storage. Until then nothing may be
  // saved or (re)scheduled: the initial state is an EMPTY list with default settings, and
  // saving that would overwrite the user's data. (Before 1.2.17 the data was only read
  // after the notification permission prompt, while a 200 ms debounced save of the empty
  // list was already running – on Android this could wipe the whole list.)
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      let locale: Locale = settings.locale;
      let onboarding = false;
      try {
        // 1. Read stored data FIRST.
        const ps = await getJSON<Person[]>(K_PEOPLE);
        const st = await getJSON<Partial<Settings>>(K_SETTINGS);
        if (ps) setPeople(ps);
        if (st?.locale) locale = st.locale;
        // New install (nothing stored yet) → first-start flow. Users from before 1.3.0
        // already have people: they skip it and keep the old behaviour (prompt at start).
        onboarding = !st?.onboardingDone && !(ps && ps.length > 0);
        setSettings(s => ({ ...s, ...(st ?? {}), onboardingDone: onboarding ? false : true }));
        setShowOnboarding(onboarding);
      } catch (e) {
        /* no-op */
      } finally {
        setLoaded(true);
        try { await SplashScreen.hideAsync(); } catch {}
      }

      // 2. Only then: Android channels + notification permission (may show a system dialog).
      //    For a new install the permission is asked in the first-start flow, after an explanation.
      try {
        await ensureAndroidChannels(locale);
        if (!onboarding) {
          await ensureNotifPerms();
          setPermTick(x => x + 1);
        }
      } catch { /* no-op */ }
    })();
  }, []);

  // Init RevenueCat
  // NB: previously getOfferings() was called BEFORE getCustomerInfo() inside one try/catch.
  // When offerings failed (store products unavailable, network, configuration) the code
  // never reached getCustomerInfo(), so paying users were shown as free. Each step now
  // has its own try/catch and the entitlement check comes first.
  useEffect(() => {
    try {
      if (!rcConfigured.current) {
        Purchases.configure({ apiKey: RC_API_KEY });
        rcConfigured.current = true;
      }
    } catch {
      return;
    }

    // Listener for changes in customer info (purchase, restore, renewal, refund).
    // NB: the old listener also rescheduled notifications using the *initial* (empty)
    // people/settings captured in this closure, which wiped all scheduled reminders.
    // Notifications do not depend on Pro, so the listener only updates the Pro status.
    const listener = (info: CustomerInfo) => { applyCustomerInfo(info); };
    Purchases.addCustomerInfoUpdateListener(listener);

    (async () => {
      try {
        applyCustomerInfo(await Purchases.getCustomerInfo());
      } catch { /* keep cached value */ }

      try {
        setRcUserId(await Purchases.getAppUserID());
      } catch { /* no-op */ }

      try {
        // preload offerings so the paywall opens quickly; failure here must NOT affect Pro status
        await Purchases.getOfferings();
      } catch { /* paywall will show its own error */ }
    })();

    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [applyCustomerInfo]);


  // Persist
  useDebouncedEffect(() => {
    if (!loaded) return; // never overwrite stored data with the empty initial list
    void setJSON(K_PEOPLE, people).catch((e) =>
      console.warn('Persist people failed', String(e))
    );
  }, [people, loaded], 200);

  useDebouncedEffect(() => {
    if (!loaded) return;
    void setJSON(K_SETTINGS, settings).catch((e) =>
      console.warn('Persist settings failed', String(e))
    );
  }, [settings, loaded], 200);

  const notifSig = useMemo(
    () => buildNotificationSignature(settings, people, isPro),
    [settings, people, isPro]
  );

  // Reschedule notifications on relevant changes (after debounce)
  useEffect(() => {
    if (!loaded) return; // don't clear/reschedule with the empty initial list
    const t = setTimeout(() => {
      rescheduleAllNotifications(settings, people, L, isPro).catch(() => {});
      // eventually: debugScheduledNotifications();
    }, 1500);
    return () => clearTimeout(t);
  }, [notifSig, loaded, permTick]);


  // Cache: first next occurrence timestamps for all people
  const nextMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of people) {
      m.set(p.id, nextOccurrence(p.dateISO, nowDate).getTime());
    }
    return m;
  }, [people, nowDate]);

  // Derived lists
  const filtered = React.useMemo(() => {
    let arr = people.slice();
    if (settings.search.trim()) {
      const q = settings.search.toLowerCase();
      arr = arr.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (settings.filterType !== 'all') {
      arr = arr.filter((p) => p.type === settings.filterType);
    }
    if (settings.sortMode === 'name') {
      arr.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      arr.sort((a, b) => {
        const na = nextMap.get(a.id) ?? Number.POSITIVE_INFINITY;
        const nb = nextMap.get(b.id) ?? Number.POSITIVE_INFINITY;
        return na - nb;
      });
    }
    return arr;
  }, [people, settings.search, settings.filterType, settings.sortMode, nextMap]);

  const todayList = filtered.filter((p) => {
    const t = nextMap.get(p.id);
    if (t === undefined) return false;
    const d = new Date(t);
    return isSameDay(d, nowDate);
  });

  // Rolling week (next 7 days excluding today)
  const next7Start = startOfDay(nowDate);
  const next7End = new Date(next7Start);
  next7End.setDate(next7End.getDate() + 7);

  const weekList = filtered.filter((p) => {
    const t = nextMap.get(p.id);
    if (t === undefined) return false;
    const d = new Date(t);
    return isWithinInterval(d, { start: next7Start, end: next7End }) && !isSameDay(d, nowDate);
  });

  function startAdd() {
    if (!isPro && people.length >= FREE_LIMIT) {
      Alert.alert(t(L, 'limitReachedTitle'), t(L, 'limitReachedMsg', { limit: FREE_LIMIT }), [
        { text: t(L, 'upgradeCta'), onPress: openProInfo },
        { text: t(L, 'cancel'), style: 'cancel' }
      ]);
      return;
    }
    setEditingPerson({
      id: uuid(),
      name: '',
      type: 'birthday',
      dateISO: toISODateLocal(new Date()),
      sameDayReminder: true,
      ...(isPro && settings.defaultDaysBefore ? { daysBefore: settings.defaultDaysBefore } : {}),
    });
  }

  const startEdit = useCallback((p: Person) => {
    setEditingPerson({ ...p });
  }, []);

  function saveEditing() {
    if (!editingPerson || !editingPerson.name.trim()) return;

    setPeople(prev => {
      const i = prev.findIndex(p => p.id === editingPerson.id);
      const isNew = i < 0;

      if (isNew && !isPro && prev.length >= FREE_LIMIT) {
        Alert.alert(t(L, 'limitReachedTitle'), t(L, 'limitReachedMsg', { limit: FREE_LIMIT }), [
          { text: t(L, 'upgradeCta'), onPress: openProInfo },
          { text: t(L, 'cancel'), style: 'cancel' }
        ]);
        return prev;
      }

      const copy = prev.slice();
      const saved = { ...editingPerson, name: editingPerson.name.trim() };
      if (i >= 0) copy[i] = saved; else copy.push(saved);
      return copy;
    });

    haptic('success');
    setEditingPerson(null);
  }

  const confirmDelete = useCallback((p: Person) => {
    Alert.alert(
      t(L, 'confirmDeleteTitle'),
      t(L, 'confirmDeleteMsg', { name: p.name }),
      [
        { text: t(L, 'cancel'), style: 'cancel' },
        {
          text: t(L, 'delete'),
          style: 'destructive',
          onPress: () => {
            // close edit modal if open for this person
            setEditingPerson(e => (e && e.id === p.id ? null : e));

            haptic('warning');
            // wait till after modal close animation
            setTimeout(() => {
              setPeople(prev => {
                // Guard: if person not found, return prev
                if (!prev.some(x => x.id === p.id)) return prev;
                return prev.filter(x => x.id !== p.id);
              });
            }, 0);
          },
        },
      ]
    );
  }, [L]);

  // First start finished: remember it, then do what the user picked on the welcome step.
  function requestNotifPermission() {
    return ensureNotifPerms().then(() => setPermTick(x => x + 1)).catch(() => {});
  }
  function finishOnboarding(next: OnboardingNext) {
    setShowOnboarding(false);
    setSettings(s => ({ ...s, onboardingDone: true }));
    if (next === 'add') setTimeout(startAdd, 250);
    else setTimeout(() => { void onImport(); }, 250);
  }

  // Paywall / purchase functions
  async function openPaywall() {
    // iOS can't present the native RevenueCat paywall on top of one of our RN <Modal>s
    // (nothing happens or it shows behind). Close our modals first and wait for the
    // dismiss animation before presenting.
    // Settings is an overlay View (not a Modal) since 1.3.0; only the edit sheet is a Modal.
    if (editingPerson) {
      setEditingPerson(null);
      await new Promise(r => setTimeout(r, Platform.OS === 'ios' ? 500 : 50));
    }

    try {
      // presentPaywallIfNeeded: if RevenueCat already sees the 'pro' entitlement the
      // paywall is skipped (NOT_PRESENTED) and we simply refresh the local status.
      const result = await RevenueCatUI.presentPaywallIfNeeded({
        requiredEntitlementIdentifier: ENTITLEMENT_ID,
      });

      if (result === PAYWALL_RESULT.PURCHASED) {
        applyCustomerInfo(await Purchases.getCustomerInfo());
        Alert.alert(t(L, 'purchaseSuccess'));
      } else if (result === PAYWALL_RESULT.RESTORED) {
        const active = applyCustomerInfo(await Purchases.getCustomerInfo());
        Alert.alert(active ? t(L, 'purchaseRestored') : t(L, 'restoreNothingFound'));
      } else if (result === PAYWALL_RESULT.NOT_PRESENTED) {
        const active = applyCustomerInfo(await Purchases.getCustomerInfo());
        if (active) Alert.alert(t(L, 'proActive'));
      } else if (result === PAYWALL_RESULT.ERROR) {
        Alert.alert(t(L, 'purchaseErrorTitle'), t(L, 'purchaseDialogFailed'));
      }
    } catch (e) {
      Alert.alert(t(L, 'purchaseErrorTitle'), t(L, 'purchaseDialogFailed'));
    }
  }

  // "Restore purchases" – required by Apple (guideline 3.1.1) and the recovery path
  // for users who reinstalled, switched phones, or lost Pro for another reason.
  const [restoring, setRestoring] = useState(false);
  async function restorePurchases() {
    if (restoring) return;
    setRestoring(true);
    try {
      const info = await Purchases.restorePurchases();
      const active = applyCustomerInfo(info);
      Alert.alert(
        t(L, 'restorePurchases'),
        active ? t(L, 'purchaseRestored') : t(L, 'restoreNothingFound')
      );
    } catch (e: any) {
      Alert.alert(t(L, 'purchaseErrorTitle'), String(e?.message ?? e));
    } finally {
      setRestoring(false);
    }
  }


  // ───────────────────────────── 1.4.0 "Pro 2.0" ─────────────────────────────
  const [proInfoOpen, setProInfoOpen] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [greetPerson, setGreetPerson] = useState<Person | null>(null);
  const closeProInfo = useCallback(() => setProInfoOpen(false), []);
  const closeContacts = useCallback(() => setContactsOpen(false), [setContactsOpen]);

  // Pro screen first (what's in it), the native paywall from there.
  function openProInfo() {
    setProInfoOpen(true);
  }
  async function buyFromProInfo() {
    await openPaywall();
    // openPaywall updates isPro; the Pro screen then shows "Pro active".
  }

  function onContactsImport(picked: ContactCandidate[]) {
    if (picked.length === 0) return;
    const added = picked.map(c => toPerson(c, isPro ? settings.defaultDaysBefore : undefined));
    setPeople(prev => [...prev, ...added]);
    setContactsOpen(false);
    haptic('success');
    Alert.alert(t(L, 'contactsImported', { count: added.length }));
  }

  // Automatic backup (Pro). Uses refs so the AppState listener always sees current data.
  const latest = useRef({ people, settings, isPro, loaded });
  useEffect(() => {
    latest.current = { people, settings, isPro, loaded };
  }, [people, settings, isPro, loaded]);
  const runAutoBackup = useCallback((force = false) => {
    const { people: ps, settings: st, isPro: pro, loaded: ok } = latest.current;
    if (!ok) return false;
    if (!force && !autoBackupDue(st, ps.length, pro, new Date())) return false;
    try {
      writeAutoBackup(ps, st);
      setSettings(s => ({ ...s, lastAutoBackupISO: toISODateLocal(new Date()) }));
      return true;
    } catch {
      return false;
    }
  }, []);

  async function chooseBackupFolder() {
    const uri = await pickBackupFolder();
    if (!uri) return;
    setSettings(s => ({ ...s, backupDirUri: uri }));
    latest.current.settings = { ...latest.current.settings, backupDirUri: uri };
    if (latest.current.people.length > 0) runAutoBackup(true);
  }
  function backupNow() {
    if (Platform.OS === 'android' && !settings.backupDirUri) {
      void chooseBackupFolder();
      return;
    }
    if (people.length === 0) {
      Alert.alert(t(L, 'exportNothingToExport'));
      return;
    }
    Alert.alert(runAutoBackup(true) ? t(L, 'backupSaved') : t(L, 'backupFailed'));
  }

  // Confetti when the app is opened on a day with a birthday/anniversary.
  const [confettiBurst, setConfettiBurst] = useState(0);
  const lastConfetti = useRef(0);
  const hasCelebration = people.some(p => isSameDay(new Date(nextMap.get(p.id) ?? 0), nowDate));
  const celebrate = useRef(() => {});
  const confettiOn = settings.confetti !== false;
  useEffect(() => {
    celebrate.current = () => {
      if (!loaded || showOnboarding || !confettiOn || !hasCelebration) return;
      // Not again when coming back from WhatsApp a minute later.
      if (Date.now() - lastConfetti.current < 10 * 60 * 1000) return;
      lastConfetti.current = Date.now();
      setConfettiBurst(x => x + 1);
    };
  }, [loaded, showOnboarding, confettiOn, hasCelebration]);
  useEffect(() => {
    if (!loaded) return;
    // after the effect above has set celebrate.current for this render
    const id = setTimeout(() => celebrate.current(), 400);
    return () => clearTimeout(id);
  }, [loaded, showOnboarding, hasCelebration]);
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => runAutoBackup(), 1000); // after latest.current is up to date
    return () => clearTimeout(id);
  }, [loaded, isPro, runAutoBackup]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      celebrate.current();
      runAutoBackup();
    });
    return () => sub.remove();
  }, [runAutoBackup]);

  // CSV actions
  // export birthdays to CSV and share
  async function onExport() {
    try {
      const csv = [CSV_HEADER, ...people.map(toCSVRow)].join('\n');
      const out = new File(Paths.cache, 'birthdays.csv');
      out.writeSync(csv);
      await Sharing.shareAsync(out.uri, {
        mimeType: 'text/csv',
        dialogTitle: t(L, 'csvExportDialog'),
      });
      // The share sheet doesn't tell whether the file was really saved; opening it counts.
      setSettings(s => ({ ...s, lastBackupISO: toISODateLocal(new Date()) }));
    } catch {
      Alert.alert(t(L, 'exportFailedTitle'), t(L, 'exportFailed'));
    }
  }

  // import birthdays from CSV
  async function onImport() {
    let rows: Person[];
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['text/*', 'text/csv', 'application/vnd.ms-excel'],
        copyToCacheDirectory: true,
      });
      if (res.canceled) return;

      const file = new File(res.assets[0].uri);
      rows = parseCSV(file.textSync());
    } catch (e: any) {
      // Unreadable file or wrong header: always tell the user (used to fail silently).
      Alert.alert(e?.message === 'BAD_HEADER' ? t(L, 'csvHeaderInvalid') : t(L, 'csvImportFailed'));
      return;
    }
    if (rows.length === 0) {
      Alert.alert(t(L, 'csvImportFailed'));
      return;
    }

    // → Check would-be total (unique IDs)
    const currentIds = new Set(people.map(p => p.id));
    const newIds = new Set(rows.map(p => p.id));
    const wouldTotal = new Set([...currentIds, ...newIds]).size;

    if (!isPro && wouldTotal > FREE_LIMIT) {
      Alert.alert(
        t(L, 'importLimitTitle'),
        t(L, 'importLimitMsg', { wouldTotal, limit: FREE_LIMIT }),
        [
          { text: t(L, 'upgradeCta'), onPress: openProInfo },
          { text: t(L, 'cancel'), style: 'cancel' }
        ]
      );
      return;
    }

    setPeople(prev => {
      const map = new Map<string, Person>();
      prev.forEach(p => map.set(p.id, p));
      rows.forEach(p => map.set(p.id, p));
      return Array.from(map.values());
    });

    Alert.alert(t(L, 'csvImported'));
  }

  type ListItem =
    | { kind: 'title'; key: string; text: string }
    | { kind: 'empty'; key: string; text: string }
    | { kind: 'pro'; key: string }
    | { kind: 'nudge'; key: string }
    | { kind: 'person'; key: string; person: Person };

  const showProCard = !isPro && people.length >= PRO_CARD_FROM;

  // 1.4.0: reminder card when the last backup (manual or automatic) is old.
  const showNudge = loaded && backupNudgeDue(settings, people.length, nowDate);
  const lastAnyBackup = [settings.lastBackupISO, settings.lastAutoBackupISO].filter(Boolean).sort().pop();
  const nudgeText = lastAnyBackup ? t(L, 'nudgeSub', { date: formatDMY_localized(lastAnyBackup, L) }) : t(L, 'nudgeSubNever');
  function snoozeNudge() {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setSettings(s => ({ ...s, backupNudgeSnoozeISO: toISODateLocal(d) }));
  }

  const listData: ListItem[] = useMemo(() => {
    const d: ListItem[] = [];
    // "Today" and "This week" only when there is something to show (1.3.0)
    if (todayList.length > 0) {
      d.push({ kind: 'title', key: 'title:today', text: t(L, 'today') });
      todayList.forEach(p => d.push({ kind: 'person', key: `p:today:${p.id}`, person: p }));
    }
    if (weekList.length > 0) {
      d.push({ kind: 'title', key: 'title:week', text: t(L, 'thisWeek') });
      weekList.forEach(p => d.push({ kind: 'person', key: `p:week:${p.id}`, person: p }));
    }
    if (showProCard) d.push({ kind: 'pro', key: 'pro' });
    if (showNudge) d.push({ kind: 'nudge', key: 'nudge' });

    d.push({ kind: 'title', key: 'title:everyone', text: t(L, 'everyoneWithCount', { count: people.length }) });
    if (filtered.length === 0) {
      d.push({ kind: 'empty', key: 'empty:everyone', text: people.length === 0 ? t(L, 'noneAll') : t(L, 'noResults') });
    } else {
      filtered.forEach(p => d.push({ kind: 'person', key: `p:all:${p.id}`, person: p }));
    }
    return d;
  }, [L, todayList, weekList, filtered, people.length, showProCard, showNudge]);

  const renderItem = useCallback(({ item }: ListRenderItemInfo<ListItem>) => {
    if (item.kind === 'title') return <Text style={styles.sectionTitle} accessibilityRole="header">{item.text}</Text>;
    if (item.kind === 'empty') return <Text style={styles.empty}>{item.text}</Text>;
    if (item.kind === 'pro') return <ProCard L={L} left={FREE_LIMIT - people.length} C={C} onPress={openProInfo} />;
    if (item.kind === 'nudge') return <BackupNudgeCard L={L} C={C} text={nudgeText} onBackup={onExport} onLater={snoozeNudge} />;
    return <PersonRow p={item.person} L={L} now={nowDate} C={C} onEdit={startEdit} onDelete={confirmDelete} onGreet={setGreetPerson} />;
    // onExport / snoozeNudge are plain functions that only read state setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, styles, C, startEdit, confirmDelete, nowDate, people.length, nudgeText]);

  const getItemType = useCallback((item: ListItem) => (item.kind === 'person' ? 'row' : item.kind), []);

  const editingIsNew = !!editingPerson && !people.some(p => p.id === editingPerson.id);
  const sameDayTime = `${String(settings.sameDayHour).padStart(2, '0')}:${String(settings.sameDayMinute).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ExpoStatusBar style={effectiveTheme === 'light' ? 'dark' : 'light'}/>

      {/* Header: title + settings gear */}
      <View style={styles.header}>
        <Text style={styles.h1} accessibilityRole="header">{t(L, 'headerTitle')}</Text>
        <Pressable
          onPress={() => setSettingsOpen(true)}
          style={({ pressed }) => [styles.gearBtn, { opacity: pressed ? 0.6 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel={t(L, 'settingsA11y')}
          hitSlop={6}
        >
          <Ionicons name="settings-outline" size={22} color={C.text} />
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <FlashList<ListItem>
          data={listData}
          renderItem={renderItem}
          keyExtractor={(it) => it.key}
          getItemType={getItemType}
          keyboardShouldPersistTaps="handled"
          // The list starts empty and fills after loading; keeping the 'visible' item in place
          // would open the app scrolled down to "Everyone". Always start at the top.
          maintainVisibleContentPosition={{ disabled: true }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
          ListHeaderComponent={
            <View style={styles.filterBar}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color={C.placeholder} />
                <TextInput
                  placeholder={t(L, 'search')}
                  placeholderTextColor={C.placeholder}
                  value={settings.search}
                  onChangeText={(v) => setSettings((s) => ({ ...s, search: v }))}
                  style={styles.searchField}
                  accessibilityLabel={t(L, 'search')}
                  returnKeyType="search"
                />
                {settings.search.length > 0 && (
                  <Pressable
                    onPress={() => setSettings((s) => ({ ...s, search: '' }))}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t(L, 'cancel')}
                  >
                    <Ionicons name="close-circle" size={20} color={C.textMuted} />
                  </Pressable>
                )}
              </View>

              <View style={styles.filterRow}>
                {(['all', 'birthday', 'anniversary', 'other'] as const).map((ft) => (
                  <Pill
                    key={ft}
                    small
                    active={settings.filterType === ft}
                    onPress={() => setSettings((s) => ({ ...s, filterType: ft }))}
                    styles={styles}
                  >
                    {ft === 'all' ? t(L, 'all') : t(L, ft)}
                  </Pill>
                ))}
              </View>
            </View>
          }
        />
      </KeyboardAvoidingView>

      {/* Add button (FAB), above the home indicator */}
      <Pressable
        onPress={startAdd}
        style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 20, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
        accessibilityRole="button"
        accessibilityLabel={t(L, 'addPersonA11y')}
      >
        <Ionicons name="add" size={32} color={ON_ACCENT} />
      </Pressable>

      <PersonSheet
        person={editingPerson}
        isNew={editingIsNew}
        onChange={(update) => setEditingPerson(e => (e ? update(e) : e))}
        onSave={saveEditing}
        onCancel={() => setEditingPerson(null)}
        onDelete={confirmDelete}
        sameDayTime={sameDayTime}
        isPro={isPro}
        onProLocked={openProInfo}
        L={L}
        styles={styles}
        C={C}
        themeVariant={effectiveTheme}
      />

      {settingsOpen && (
        <SettingsPage
          settings={settings}
          setSettings={setSettings}
          peopleCount={people.length}
          isPro={isPro}
          rcUserId={rcUserId}
          restoring={restoring}
          onClose={closeSettings}
          onExport={onExport}
          onImport={onImport}
          onRestore={restorePurchases}
          onProInfo={openProInfo}
          onContacts={() => setContactsOpen(true)}
          onPickBackupFolder={() => { void chooseBackupFolder(); }}
          onBackupNow={backupNow}
          styles={styles}
          C={C}
          themeVariant={effectiveTheme}
        />
      )}

      <GreetSheet
        person={greetPerson}
        now={nowDate}
        isPro={isPro}
        templates={settings.templates ?? []}
        onClose={() => setGreetPerson(null)}
        onProLocked={openProInfo}
        L={L}
        styles={styles}
        C={C}
      />

      {contactsOpen && (
        <ContactsImport people={people} L={L} C={C} onClose={closeContacts} onImport={onContactsImport} />
      )}

      {proInfoOpen && (
        <ProInfo
          L={L}
          C={C}
          isPro={isPro}
          restoring={restoring}
          onClose={closeProInfo}
          onBuy={buyFromProInfo}
          onRestore={restorePurchases}
        />
      )}

      <Confetti burst={confettiBurst} />

      {showOnboarding && (
        <Onboarding
          settings={settings}
          setSettings={setSettings}
          requestPermission={requestNotifPermission}
          onFinish={finishOnboarding}
          styles={styles}
          C={C}
        />
      )}
    </SafeAreaView>
  );
}
