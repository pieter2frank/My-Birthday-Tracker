// Scheduling logic: dated reminders (with age) inside the horizon, yearly repeating
// reminders after it, the iOS limit of 64 pending notifications, and the weekly switch.
import type { Person, Settings } from '../types';

const scheduled: any[] = [];

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    scheduled.length = 0;
  }),
  scheduleNotificationAsync: jest.fn(async (req: any) => {
    scheduled.push(req);
    return `id-${scheduled.length}`;
  }),
  SchedulableTriggerInputTypes: { DATE: 'date', YEARLY: 'yearly' },
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
}));

// eslint-disable-next-line import/first
import { rescheduleAllNotifications } from '../notifications';

const settings: Settings = {
  weeklySummaryEnabled: true,
  weeklySummaryWeekday: 2,
  weeklySummaryHour: 9,
  weeklySummaryMinute: 0,
  sameDayHour: 9,
  sameDayMinute: 0,
  locale: 'nl',
  search: '',
  filterType: 'all',
  sortMode: 'next',
  themeMode: 'system',
};

const iso = (d: Date) =>
  `1980-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function personInDays(n: number, extra: Partial<Person> = {}): Person {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return { id: `p${n}`, name: `P${n}`, type: 'birthday', dateISO: iso(d), sameDayReminder: true, ...extra };
}

beforeEach(() => {
  scheduled.length = 0;
});

test('soon: dated reminder with age; far away: yearly reminder without age', async () => {
  await rescheduleAllNotifications({ ...settings, weeklySummaryEnabled: false }, [personInDays(3), personInDays(200)], 'nl');
  const dated = scheduled.filter((r) => r.trigger.type === 'date');
  const yearly = scheduled.filter((r) => r.trigger.type === 'yearly');
  expect(dated).toHaveLength(1);
  expect(dated[0].content.body).toMatch(/P3 \(\d+ jaar\)/);
  expect(yearly).toHaveLength(1);
  expect(yearly[0].content.body).toContain('P200');
  expect(yearly[0].content.body).not.toMatch(/jaar/);
});

test('iOS never exceeds 64 pending notifications, even with a full year of birthdays', async () => {
  const people = Array.from({ length: 365 }, (_, i) => personInDays(i + 1));
  await rescheduleAllNotifications(settings, people, 'nl');
  expect(scheduled.length).toBeLessThanOrEqual(64);
  expect(scheduled.some((r) => r.trigger.type === 'yearly')).toBe(true);
});

test('weekly summary switch is respected', async () => {
  const people = [personInDays(2)];
  await rescheduleAllNotifications({ ...settings, weeklySummaryEnabled: false }, people, 'nl');
  const withoutWeekly = scheduled.length;
  scheduled.length = 0;
  // summary tomorrow at 09:00 → covers the 7 days after it, including "in 2 days"
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  await rescheduleAllNotifications({ ...settings, weeklySummaryWeekday: tomorrow.getDay() + 1 }, people, 'nl');
  expect(scheduled.length).toBeGreaterThan(withoutWeekly);
});

test('no reminder for people with the same-day reminder off; no age when the year is unknown', async () => {
  await rescheduleAllNotifications(
    { ...settings, weeklySummaryEnabled: false },
    [personInDays(4, { sameDayReminder: false }), personInDays(5, { yearUnknown: true, name: 'Lisa' })],
    'nl',
  );
  expect(scheduled).toHaveLength(1);
  expect(scheduled[0].content.body).toContain('Lisa');
  expect(scheduled[0].content.body).not.toMatch(/jaar/);
});
