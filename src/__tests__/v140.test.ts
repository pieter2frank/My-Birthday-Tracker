// 1.4.0: congratulation texts, phone numbers, Contacts mapping and backup timing.
import { autoBackupDue, backupNudgeDue } from '../backup';
import { candidatesFrom, isAlreadyAdded, pickPhone, toPerson } from '../contacts';
import { defaultMessage, dialable, fillTemplate, internationalDigits, messageChoices, smsUrl, whatsappUrl } from '../messages';
import type { Person, Settings } from '../types';

jest.mock('expo-contacts', () => ({ Contact: {}, ContactField: {}, requestPermissionsAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));

const now = new Date(2026, 11, 19, 10, 0, 0);
const anna: Person = { id: 'a', name: 'Anna de Vries', type: 'birthday', dateISO: '1986-12-19' };

describe('messages', () => {
  test('template gets first name and age', () => {
    expect(fillTemplate('Hoera {name}, {age} jaar!', anna, now)).toBe('Hoera Anna, 40 jaar!');
    expect(fillTemplate('Hoi {naam} ({leeftijd})', anna, now)).toBe('Hoi Anna (40)');
  });
  test('default text has the name', () => {
    expect(defaultMessage(anna, 'nl', now)).toContain('Anna');
  });
  test('no age templates when the year is unknown', () => {
    const p = { ...anna, yearUnknown: true, dateISO: '2000-12-19' };
    const choices = messageChoices(p, 'nl', now, ['Gefeliciteerd {name} met {age}!', 'Hoi {name}!']);
    expect(choices).toContain('Hoi Anna!');
    expect(choices.some((c) => /\d/.test(c))).toBe(false);
  });
  test('own templates come first', () => {
    expect(messageChoices(anna, 'en', now, ['Yo {name}'])[0]).toBe('Yo Anna');
  });
  test('phone numbers for WhatsApp', () => {
    expect(internationalDigits('+31 6 1234 5678')).toBe('31612345678');
    expect(internationalDigits('0031612345678')).toBe('31612345678');
    expect(internationalDigits('06-12345678', 'NL')).toBe('31612345678');
    expect(internationalDigits('0151 1234567', 'DE')).toBe('491511234567');
    expect(internationalDigits('06-12345678', null)).toBeNull();
    expect(internationalDigits('112')).toBeNull();
    expect(whatsappUrl('Hoi', '+31612345678')).toBe('whatsapp://send?phone=31612345678&text=Hoi');
    expect(whatsappUrl('Hoi daar')).toBe('whatsapp://send?text=Hoi%20daar');
  });
  test('sms and tel', () => {
    expect(dialable('+31 (6) 1234-5678')).toBe('+31612345678');
    expect(dialable('')).toBeNull();
    expect(smsUrl('Hoi', '+316', 'ios')).toBe('sms:+316&body=Hoi');
    expect(smsUrl('Hoi', '+316', 'android')).toBe('sms:+316?body=Hoi');
  });
});

describe('contacts', () => {
  test('birthday (iOS field or Android date), anniversary, year unknown, mobile number', () => {
    const list = candidatesFrom([
      { id: '1', fullName: 'Bert', birthday: { year: 1990, month: 3, day: 5 }, phones: [{ label: 'home', number: '010 123' }, { label: 'mobile', number: '+31 6 1' }] },
      { id: '2', fullName: 'Carla', dates: [{ label: 'birthday', date: { month: 2, day: 29 } }, { label: 'anniversary', date: { year: 2010, month: 6, day: 1 } }] },
      { id: '3', fullName: 'Dirk', dates: [{ label: 'other', date: { month: 1, day: 1 } }] },
      { id: '4', fullName: '', birthday: { month: 1, day: 1 } },
      { id: '5', fullName: 'Eva', birthday: { year: 1604, month: 7, day: 8 } },
    ]);
    expect(list.map((c) => `${c.name}:${c.type}:${c.dateISO}:${c.yearUnknown}`)).toEqual([
      'Bert:birthday:1990-03-05:false',
      'Carla:birthday:2000-02-29:true',
      'Carla:anniversary:2010-06-01:false',
      'Eva:birthday:2000-07-08:true',
    ]);
    expect(list[0].phone).toBe('+31 6 1');
    expect(pickPhone([{ number: ' 0101 ' }])).toBe('0101');
  });
  test('already added by contact id or by name + day', () => {
    const [c] = candidatesFrom([{ id: '9', fullName: 'Anna de Vries', birthday: { month: 12, day: 19 } }]);
    expect(isAlreadyAdded(c, [anna])).toBe(true);
    const p = toPerson(c, 3);
    expect(p).toMatchObject({ contactId: '9', yearUnknown: true, daysBefore: 3, sameDayReminder: true });
    expect(isAlreadyAdded(c, [{ ...anna, name: 'X', contactId: '9' }])).toBe(true);
    expect(isAlreadyAdded(c, [{ ...anna, name: 'X' }])).toBe(false);
  });
});

describe('backup timing', () => {
  const base = { weeklySummaryEnabled: true, weeklySummaryWeekday: 2, weeklySummaryHour: 9, weeklySummaryMinute: 0, sameDayHour: 9, sameDayMinute: 0, locale: 'nl', search: '', filterType: 'all', sortMode: 'next', themeMode: 'system' } as Settings;
  test('automatic backup only for Pro, with people, after the interval', () => {
    const s: Settings = { ...base, autoBackup: 'weekly', lastAutoBackupISO: '2026-12-13' };
    expect(autoBackupDue(s, 5, true, now, 'ios')).toBe(false); // 6 days
    expect(autoBackupDue({ ...s, lastAutoBackupISO: '2026-12-12' }, 5, true, now, 'ios')).toBe(true);
    expect(autoBackupDue({ ...s, lastAutoBackupISO: undefined }, 5, true, now, 'ios')).toBe(true);
    expect(autoBackupDue({ ...s, lastAutoBackupISO: undefined }, 5, false, now, 'ios')).toBe(false);
    expect(autoBackupDue({ ...s, lastAutoBackupISO: undefined }, 0, true, now, 'ios')).toBe(false);
    expect(autoBackupDue({ ...s, lastAutoBackupISO: undefined }, 5, true, now, 'android')).toBe(false); // no folder
    expect(autoBackupDue({ ...s, autoBackup: 'monthly', lastAutoBackupISO: '2026-11-25' }, 5, true, now, 'ios')).toBe(false);
  });
  test('reminder card after 90 days, not with few people, not while snoozed', () => {
    expect(backupNudgeDue({ ...base }, 5, now)).toBe(true);
    expect(backupNudgeDue({ ...base }, 4, now)).toBe(false);
    expect(backupNudgeDue({ ...base, lastBackupISO: '2026-10-01' }, 5, now)).toBe(false);
    expect(backupNudgeDue({ ...base, lastBackupISO: '2026-09-01' }, 5, now)).toBe(true);
    expect(backupNudgeDue({ ...base, lastAutoBackupISO: '2026-12-01' }, 5, now)).toBe(false);
    expect(backupNudgeDue({ ...base, backupNudgeSnoozeISO: '2027-01-10' }, 5, now)).toBe(false);
  });
});
