import Purchases from 'react-native-purchases';

// RevenueCat Types
export type RcOfferings = Awaited<ReturnType<typeof Purchases.getOfferings>>;
export type RcPackage = Parameters<typeof Purchases.purchasePackage>[0];

// App Types
export type EventType = 'birthday' | 'anniversary' | 'other';
export type Person = {
  id: string;
  name: string;
  type: EventType;
  dateISO: string; // YYYY-MM-DD
  label?: string;
  sameDayReminder?: boolean;
  // Day and month are known, the year is not (dateISO then holds the placeholder year 2000). No age is shown.
  yearUnknown?: boolean;
  // 1.4.0 (Pro): extra reminder this many days before the day (undefined/0 = none).
  daysBefore?: number;
  // 1.4.0: phone number (typed or from Contacts) for WhatsApp / SMS / call.
  phone?: string;
  // 1.4.0: id of the contact this person was imported from (to mark it as imported).
  contactId?: string;
};
export type SortMode = 'next' | 'name';
export type FilterType = 'all' | EventType;
export type Locale = 'nl' | 'en' | 'de' | 'es' | 'pt' | 'fr' | 'it';

export type Settings = {
  weeklySummaryEnabled: boolean;
  weeklySummaryWeekday: number; // 1=Mon..7=Sun
  weeklySummaryHour: number;
  weeklySummaryMinute: number;
  sameDayHour: number;
  sameDayMinute: number;
  locale: Locale;
  search: string;
  filterType: FilterType;
  sortMode: SortMode;
  themeMode: 'system' | 'dark' | 'light';
  // First-start flow (1.3.0) finished or skipped. Missing for users from before 1.3.0.
  onboardingDone?: boolean;
  // Local date (YYYY-MM-DD) of the last CSV export, shown in Settings › Back-up.
  lastBackupISO?: string;
  // ── 1.4.0 ──
  // Default "days before" for new people (Pro). 0 / missing = none.
  defaultDaysBefore?: number;
  // Automatic backup (Pro), made when the app is opened and the last one is older than the interval.
  autoBackup?: 'off' | 'weekly' | 'monthly';
  // Android: folder picked by the user (Storage Access Framework URI). iOS uses the app's
  // Documents folder, visible in the Files app.
  backupDirUri?: string;
  lastAutoBackupISO?: string;
  // "Your last backup is old" card in the list: hidden until this date after "Later".
  backupNudgeSnoozeISO?: string;
  // Own congratulation texts (Pro). {name} and {age} are filled in.
  templates?: string[];
  // Confetti when the app is opened on someone's birthday. Missing = on.
  confetti?: boolean;
};

export type AutoBackupMode = NonNullable<Settings['autoBackup']>;

export type UpcomingItem = {
  when: Date;
  person: Person;
};