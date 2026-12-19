// notifications.ts
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t, WEEKDAY_ABBR } from './i18n';
import type { Locale, Person, Settings } from './types';

// ───────────────────────────────────────────────────────────────────────────────
// Notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // NB: shouldShowAlert is the main one to show the notification
    shouldPlaySound: true,
    shouldSetBadge: false,

    // these are iOS-specific options
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ───────────────────────────────────────────────────────────────────────────────
// Permissions + Android channels
export async function ensureNotifPerms(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      return req.status === 'granted';
    }
    return true;
  } catch (e) {
    return false;
  }
}

// export Android notification channels
export async function ensureAndroidChannels(L: Locale) {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('daily-reminders', {
      name: t(L, 'channelDailyReminders'), // i18n
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync('weekly-summary', {
      name: t(L, 'channelWeeklySummary'), // i18n
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      sound: 'default',
    });
  } catch (e) {
    // swallow
  }
}

// ───────────────────────────────────────────────────────────────────────────────
// Date helpers
function parseYmd(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}
function setTimeToDate(date: Date, h: number, m: number) {
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d;
}
function nextOccurrence(iso: string, ref = new Date()) {
  const { m, d } = parseYmd(iso);
  const thisYear = new Date(ref.getFullYear(), (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
  return thisYear >= new Date(ref.getFullYear(), ref.getMonth(), ref.getDate())
    ? thisYear
    : new Date(ref.getFullYear() + 1, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}
function ageOn(iso: string, at: Date) {
  const { y, m, d } = parseYmd(iso);
  let age = at.getFullYear() - y;
  const had = (at.getMonth() + 1 > m) || ((at.getMonth() + 1 === m) && at.getDate() >= d);
  return Math.max(0, had ? age : age - 1);
}

function sanitizeData(obj: any): any {
  if (obj == null) return undefined;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(sanitizeData).filter(v => v !== undefined);
  if (typeof obj === 'object') {
    const out: Record<string, any> = {};
    for (const k of Object.keys(obj)) {
      const v = sanitizeData(obj[k]);
      if (v !== undefined) out[k] = v; // skip undefined
    }
    return out;
  }
  if (typeof obj === 'function') return undefined;
  return obj; // string/number/boolean ok
}

// TZ-veilige lokale dag-sleutel (ipv toISOString)
function keyOfLocalDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// ───────────────────────────────────────────────────────────────────────────────
// Inline time field that opens the native time picker and returns new hour/minute
function buildDailyBody(atDate: Date, persons: Person[], L: Locale, withoutAge = false): string | null {
  if (persons.length === 0) return null;

  const lines = persons.map(p => {
    const emoji = p.type === 'birthday' ? '🎂' : p.type === 'anniversary' ? '💍' : '🎉';
    if (p.yearUnknown || withoutAge) return `‣ ${p.name} ${emoji}`;
    const yrs = ageOn(p.dateISO, atDate);
    const yrsText = t(L, 'ageYears', { count: yrs }); // i18n met parameter
    return `‣ ${p.name} (${yrsText}) ${emoji}`;
  });
  return `\n${lines.join('\n')}`;
}

// 1.4.0 (Pro): "‣ Anna (wordt 40) – over 3 dagen, za 21 dec."
function buildEarlyBody(eventDate: Date, persons: Person[], daysBefore: number, L: Locale, withoutAge = false): string | null {
  if (persons.length === 0) return null;
  const dateTxt = eventDate.toLocaleDateString(L === 'nl' ? 'nl-NL' : L === 'de' ? 'de-DE' : L === 'en' ? 'en-GB' : L, { weekday: 'short', day: 'numeric', month: 'short' });
  const lines = persons.map(p => {
    const emoji = p.type === 'birthday' ? '🎂' : p.type === 'anniversary' ? '💍' : '🎉';
    const age = p.yearUnknown || withoutAge ? '' : ` (${t(L, 'ageYears', { count: ageOn(p.dateISO, eventDate) })})`;
    return `‣ ${p.name}${age} ${emoji}`;
  });
  return `${t(L, 'notifEarlyWhen', { n: daysBefore, date: withoutAge ? '' : dateTxt }).trim()}\n${lines.join('\n')}`;
}

// Days-before for a person, only for Pro (0 = none).
export function daysBeforeOf(p: Person, isPro: boolean): number {
  if (!isPro) return 0;
  const n = Math.round(Number(p.daysBefore ?? 0));
  return n > 0 && n <= 60 ? n : 0;
}

function buildWeeklyBody(startDate: Date, people: Person[], L: Locale): string | null {
  if (people.length === 0) return null;

  const byDay: Record<string, Person[]> = {};
  for (const p of people) {
    const { m, d } = parseYmd(p.dateISO);
    let day = new Date(startDate.getFullYear(), (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0); // middernacht
    // week over de jaarwisseling: januari-datum hoort bij het volgende jaar
    if (day < startDate) day = new Date(startDate.getFullYear() + 1, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
    const key = keyOfLocalDay(day); // ✅ lokale key
    (byDay[key] ??= []).push(p);
  }

  const dayAbbr = WEEKDAY_ABBR[L];

  const lines: string[] = [];
  Object.keys(byDay).sort().forEach(key => {
    const [yy, mm, dd] = key.split('-').map(Number);
    const day = new Date(yy, (mm ?? 1) - 1, dd ?? 1, 0, 0, 0, 0);
    const dn = dayAbbr[day.getDay()]; // 0..6 (JS)

    const shortMonth = (day.toLocaleDateString(L === 'nl' ? 'nl-NL' : L === 'de' ? 'de-DE' : 'en-US', { month: 'short' }) || '')
      .replace(/\.$/, '');

    const monthPart = L === 'nl' ? `${day.getDate()} ${shortMonth}` : `${shortMonth} ${day.getDate()}`;

    const peopleTxt = byDay[key].map(p => {
      const emoji = p.type === 'birthday' ? '🎂' : p.type === 'anniversary' ? '💍' : '🎉';
      if (p.yearUnknown) return `‣ ${p.name} ${emoji}`;
      const yrs = ageOn(p.dateISO, day);
      const yrsText = t(L, 'ageYears', { count: yrs });
      return `‣ ${p.name} (${yrsText}) ${emoji}`;
    }).join(', ');

    lines.push(`${dn} ${monthPart}: ${peopleTxt}`);
  });

  return `\n${lines.join('\n')}`;
}


// ───────────────────────────────────────────────────────────────────────────────
// safe schedule wrapper (for Android trigger normalization)
async function scheduleSafe(req: Notifications.NotificationRequestInput) {
  const orig = req.trigger as Notifications.SchedulableNotificationTriggerInput | Date | number | any;

  // calculate millis
  let millis: number | null = null;
  if (orig instanceof Date) millis = orig.getTime();
  else if (typeof orig === 'number') millis = orig;
  else if (orig && typeof orig === 'object' && 'date' in orig) {
    const d = (orig as any).date;
    millis = d instanceof Date ? d.getTime() : (typeof d === 'number' ? d : null);
  }

  // channel hint   
  const hintedChannel =
    (req.content as any)?.android?.channelId ??
    (req as any)?.android?.channelId ??
    undefined;

  // trigger normalization
  let normalizedTrigger: Notifications.SchedulableNotificationTriggerInput = orig;
  if (Platform.OS === 'android') {
    if (typeof millis === 'number' && Number.isFinite(millis)) {
      const origObj = (orig && typeof orig === 'object') ? orig as any : {};
      normalizedTrigger = {
        // keep other properties
        ...origObj,
        // force type = DATE
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        // force date = millis
        date: Math.floor(millis),
        // if no channelId yet, use hintedChannel (indirect via content or req)
        ...(origObj.channelId ? {} :
          (hintedChannel ? { channelId: hintedChannel } : {})),
      } as Notifications.DateTriggerInput;
    } else {
      return null;
    }
  } else {
    // iOS: use the explicit { type: DATE } trigger. Passing a bare Date is deprecated
    // in expo-notifications (logs a warning and may be removed in a future SDK).
    if (typeof millis === 'number' && Number.isFinite(millis)) {
      normalizedTrigger = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: Math.floor(millis),
      } as Notifications.DateTriggerInput;
    } else {
      normalizedTrigger = orig;
    }
  }

  // clean content (remove channelId from content)
  const cleanedContent: Notifications.NotificationContentInput = (() => {
    const c: any = { ...req.content };
    if (c?.android?.channelId) {
      c.android = { ...c.android };
      delete c.android.channelId; 
    }
    if ('data' in c) c.data = sanitizeData(c.data);
    return c;
  })();

  try {
    const id = await Notifications.scheduleNotificationAsync({
      ...req,
      content: cleanedContent,
      trigger: normalizedTrigger,
    });
    return id;
  } catch (e) {
    return null;
  }
}

// ───────────────────────────────────────────────────────────────────────────────
// Planning routines
// iOS keeps at most 64 pending notifications per app (the rest is silently dropped).
// Budget: weekly summaries + one dated reminder per day with birthdays in the next
// DAILY_HORIZON days (with ages) + yearly repeating reminders for the days after that.
const IOS_MAX_PENDING = 64;
const DAILY_HORIZON = Platform.OS === 'ios' ? 30 : 60;
const WEEKLY_COUNT = Platform.OS === 'ios' ? 4 : 12;
const ANDROID_MAX_YEARLY = 300;

async function scheduleDaily(settings: Settings, people: Person[], L: Locale, isPro = false): Promise<number> {
  const horizonDays = DAILY_HORIZON;
  const now = new Date();
  let scheduled = 0;

  for (let i = 0; i < horizonDays; i++) {
    const day = new Date();
    day.setDate(now.getDate() + i);
    const at = setTimeToDate(day, settings.sameDayHour, settings.sameDayMinute);
    if (at <= now) {
      continue;
    }

    const todays = people.filter(p => {
      const occ = nextOccurrence(p.dateISO, day);
      return occ.getMonth() === day.getMonth()
          && occ.getDate()  === day.getDate()
          && (p.sameDayReminder ?? true);
    });

    // 1.4.0 (Pro): "in X days" reminders, grouped per X.
    const early = new Map<number, Person[]>();
    for (const p of people) {
      const n = daysBeforeOf(p, isPro);
      if (!n) continue;
      const target = new Date(day.getFullYear(), day.getMonth(), day.getDate() + n, 12, 0, 0, 0);
      const occ = nextOccurrence(p.dateISO, target);
      if (occ.getMonth() === target.getMonth() && occ.getDate() === target.getDate()) {
        (early.get(n) ?? early.set(n, []).get(n)!).push(p);
      }
    }
    for (const [n, persons] of early) {
      const target = new Date(day.getFullYear(), day.getMonth(), day.getDate() + n, 12, 0, 0, 0);
      const earlyBody = buildEarlyBody(target, persons, n, L);
      if (!earlyBody) continue;
      const earlyId = await scheduleSafe({
        content: { title: t(L, 'notifEarlyTitle'), body: earlyBody },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: at.getTime(),
          ...(Platform.OS === 'android' ? { channelId: 'daily-reminders' } : {}),
        } as Notifications.DateTriggerInput,
      });
      if (earlyId) scheduled++;
    }

    if (todays.length === 0) continue;

    const body = buildDailyBody(day, todays, L);
    if (!body) {
      continue;
    }

    const id = await scheduleSafe({
      content: {
        title: t(L, 'notifDailyTitle'),
        body,
      },
      trigger: Platform.OS === 'android'
        ? ({
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at.getTime(),
            channelId: 'daily-reminders',
          } as Notifications.DateTriggerInput)
        : ({
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at.getTime(),
          } as Notifications.DateTriggerInput),
    });

    if (id) scheduled++;
  }
  return scheduled;
}

// Day key for the yearly fallback. 29 February → 1 March, the same choice the dated
// reminders make in non-leap years (screening #15).
function yearlyKey(iso: string): { month0: number; day: number } {
  const { m, d } = parseYmd(iso);
  if (m === 2 && d === 29) return { month0: 2, day: 1 };
  return { month0: (m ?? 1) - 1, day: d ?? 1 };
}

// Yearly repeating reminders for birthdays AFTER the dated horizon. Before 1.3.0 iOS
// only planned ±30–45 days ahead, so reminders stopped when the app wasn't opened for
// a month. These keep firing every year. They carry no age (it changes every year).
// Every reschedule clears everything first, so a day is never covered twice: inside the
// horizon it gets the dated reminder (with age), after it the yearly one.
async function scheduleYearly(settings: Settings, people: Person[], L: Locale, budget: number, isPro = false) {
  if (budget <= 0) return;
  const now = new Date();
  const horizonEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAILY_HORIZON, 0, 0, 0, 0);

  const groups = new Map<string, { month0: number; day: number; next: number; persons: Person[] }>();
  for (const p of people) {
    if (!(p.sameDayReminder ?? true)) continue;
    const { month0, day } = yearlyKey(p.dateISO);
    let next = new Date(now.getFullYear(), month0, day, settings.sameDayHour, settings.sameDayMinute, 0, 0);
    if (next <= now) next = new Date(now.getFullYear() + 1, month0, day, settings.sameDayHour, settings.sameDayMinute, 0, 0);
    if (next < horizonEnd) continue; // covered by a dated reminder
    const key = `${month0}-${day}`;
    const g = groups.get(key) ?? { month0, day, next: next.getTime(), persons: [] };
    g.persons.push(p);
    groups.set(key, g);
  }

  // 1.4.0 (Pro): yearly "in X days" reminders after the horizon. Month/day of "X days
  // before" are taken from a non-leap year, so around 29 February a leap year can be one
  // day off; inside the horizon the dated reminders are exact.
  type Group = { month0: number; day: number; next: number; persons: Person[]; early?: number };
  const all: Group[] = Array.from(groups.values());
  const earlyGroups = new Map<string, Group>();
  for (const p of people) {
    const n = daysBeforeOf(p, isPro);
    if (!n) continue;
    const k = yearlyKey(p.dateISO);
    const fireRef = new Date(2001, k.month0, k.day - n);
    const month0 = fireRef.getMonth();
    const day = fireRef.getDate();
    let next = new Date(now.getFullYear(), month0, day, settings.sameDayHour, settings.sameDayMinute, 0, 0);
    if (next <= now) next = new Date(now.getFullYear() + 1, month0, day, settings.sameDayHour, settings.sameDayMinute, 0, 0);
    if (next < horizonEnd) continue; // covered by a dated reminder
    const key = `${month0}-${day}-${n}`;
    const g = earlyGroups.get(key) ?? { month0, day, next: next.getTime(), persons: [], early: n };
    g.persons.push(p);
    earlyGroups.set(key, g);
  }
  all.push(...earlyGroups.values());

  const ordered = all.sort((a, b) => a.next - b.next).slice(0, budget);
  for (const g of ordered) {
    const body = g.early
      ? buildEarlyBody(new Date(g.next), g.persons, g.early, L, true)
      : buildDailyBody(new Date(g.next), g.persons, L, true);
    if (!body) continue;
    try {
      await Notifications.scheduleNotificationAsync({
        content: { title: t(L, g.early ? 'notifEarlyTitle' : 'notifDailyTitle'), body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.YEARLY,
          month: g.month0,
          day: g.day,
          hour: settings.sameDayHour,
          minute: settings.sameDayMinute,
          ...(Platform.OS === 'android' ? { channelId: 'daily-reminders' } : {}),
        } as Notifications.YearlyTriggerInput,
      });
    } catch {
      // swallow
    }
  }
}

function settingsWeekdayToMon0(settingsWeekday: number): number {
  // change sun=1, mon=2, ... sat=7 om naar Mon0: mon=0..sun=6
  // Formulas : (1 + 5) % 7 = 6 (sun)
  // (2 + 5) % 7 = 0 (mon)
  // (3 + 5) % 7 = 1 (tue)
  // ...
  return (settingsWeekday + 5) % 7;
}

function nextAnchorForWeekdayMon0(
  weekdayMon0: number,  // 0=ma..6=zo
  hour: number,
  minute: number,
  now = new Date()
) {
  // Mon0 → JS getDay() (0=zo..6=za)
  const targetJs = (weekdayMon0 + 1) % 7;

  const todayJs = now.getDay();

  const todayAt = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    minute,
    0,
    0
  );

  // How many days ahead is the target weekday?
  let daysAhead = (targetJs - todayJs + 7) % 7;

  // if today is the day, but time has passed, go to next week
  if (daysAhead === 0 && todayAt <= now) {
    daysAhead = 7;
  }

  const anchor = new Date(todayAt);
  anchor.setDate(anchor.getDate() + daysAhead);
  return anchor;
}

async function scheduleWeekly(settings: Settings, people: Person[], L: Locale): Promise<number> {
  const horizonWeeks = WEEKLY_COUNT;
  let scheduled = 0;
  const now = new Date();
  const DAY = 24 * 60 * 60 * 1000;
  const weekdayMon0 = settingsWeekdayToMon0(settings.weeklySummaryWeekday);

  const first = nextAnchorForWeekdayMon0(
    weekdayMon0,
    settings.weeklySummaryHour,
    settings.weeklySummaryMinute,
    now
  );

  for (let i = 0; i < horizonWeeks; i++) {
    const when = new Date(first.getTime() + i * DAY * 7);
    if (when <= now) continue;

    // days in the week starting from 'when'
    const weekStart = new Date(
      when.getFullYear(),
      when.getMonth(),
      when.getDate() + 1,
      0,
      0,
      0,
      0
    );
    const weekEnd = new Date(weekStart.getTime() + 7 * DAY);

    const weekEvents = people.filter((p) => {
      const { m, d } = parseYmd(p.dateISO);
      // Check this year AND next year: a week that starts late December runs into
      // January (e.g. 28 Dec – 3 Jan). Only checking when.getFullYear() missed
      // the January birthdays in that week.
      return [when.getFullYear(), when.getFullYear() + 1].some((yr) => {
        const dayLocalMidnight = new Date(yr, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
        return dayLocalMidnight >= weekStart && dayLocalMidnight < weekEnd;
      });
    });

    if (weekEvents.length === 0) continue;

    const body = buildWeeklyBody(weekStart, weekEvents, L);
    if (!body) continue;

    // Simple debug per ingeplande weekly
    //console.log(
    //  `-TRIGGER: weekdaySetting=${settings.weeklySummaryWeekday} weekdayMon0=${weekdayMon0} hour=${settings.weeklySummaryHour} min=${settings.weeklySummaryMinute} now=${now.toISOString()} first=${first.toISOString()} when=${when.toISOString()} body=${body}`
    //);

    const id = await scheduleSafe({
      content: { title: t(L, 'notifWeeklyTitle'), body },
      trigger:
        Platform.OS === 'android'
          ? ({
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: when,
              channelId: 'weekly-summary',
            } as Notifications.DateTriggerInput)
          : ({
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: when,
            } as Notifications.DateTriggerInput),
    });

    if (id) scheduled++;
  }
  return scheduled;
}

// Public routines
export async function clearAllScheduled() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (e) {
    // swallow
  }
}

// Only CHECKS permission (no system prompt): asking is done once at first start, with an
// explanation first (onboarding, 1.3.0), or at startup for users from before 1.3.0.
export async function hasNotifPerms(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function rescheduleAllNotifications(settings: Settings, people: Person[], L: Locale, isPro = false) {
  const ok = await hasNotifPerms();
  if (!ok) {
    return;
  }

  await ensureAndroidChannels(settings.locale);

  await clearAllScheduled();

  try {
    // Respect the "weekly summary" switch (it was ignored before 1.2.17).
    let used = 0;
    if (settings.weeklySummaryEnabled) {
      used += await scheduleWeekly(settings, people, L);
    }
    used += await scheduleDaily(settings, people, L, isPro);
    const budget = Platform.OS === 'ios' ? IOS_MAX_PENDING - 2 - used : ANDROID_MAX_YEARLY;
    await scheduleYearly(settings, people, L, budget, isPro);
  } catch (e: unknown) {
    // swallow
  }
}

// Utility: signature for current notification setup
export function buildNotificationSignature(settings: Settings, people: Person[], isPro = false) {
  const base =
    `${isPro ? 'pro' : 'free'}|${settings.weeklySummaryEnabled}|${settings.weeklySummaryWeekday}|${settings.weeklySummaryHour}|${settings.weeklySummaryMinute}|${settings.sameDayHour}|${settings.sameDayMinute}|${settings.locale}`;
  const ppl = people
    .map(p => `${p.id}|${p.name}|${p.type}|${p.dateISO}|${p.sameDayReminder ? 1 : 0}|${p.yearUnknown ? 1 : 0}|${p.daysBefore ?? 0}`)
    .sort()
    .join(';');
  return base + '||' + ppl;
}
