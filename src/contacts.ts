// 1.4.0 (Pro): read birthdays and anniversaries from the phone's Contacts.
// Everything stays on the phone; only the people the user ticks are added.
import { Contact, ContactField, requestPermissionsAsync } from 'expo-contacts';
import { Platform } from 'react-native';
import type { EventType, Person } from './types';
import { UNKNOWN_YEAR, isValidISODate, uuid } from './utils';

export type ContactCandidate = {
  key: string; // contactId + type, unique in the list
  contactId: string;
  name: string;
  type: EventType;
  dateISO: string;
  yearUnknown: boolean;
  phone?: string;
};

type RawDate = { year?: number | string | null; month?: number | string | null; day?: number | string | null } | null | undefined;
type RawPhone = { label?: string; number?: string } | null | undefined;
export type RawContact = {
  id: string;
  fullName?: string | null;
  birthday?: RawDate;
  dates?: ({ label?: string; date?: RawDate } | null)[] | null;
  phones?: RawPhone[] | null;
};

function toISO(d: RawDate): { iso: string; yearUnknown: boolean } | null {
  if (!d) return null;
  const m = Number(d.month);
  const day = Number(d.day);
  const y = d.year == null || d.year === '' ? NaN : Number(d.year);
  if (!Number.isFinite(m) || !Number.isFinite(day)) return null;
  // Contacts without a year sometimes carry a placeholder (iOS 1604, Android 0000/1900).
  const yearUnknown = !Number.isFinite(y) || y < 1901 || y === 1604;
  const iso = `${yearUnknown ? UNKNOWN_YEAR : y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return isValidISODate(iso) ? { iso, yearUnknown } : null;
}

// Prefer a mobile number.
export function pickPhone(phones?: RawPhone[] | null): string | undefined {
  const list = (phones ?? []).filter((p): p is { label?: string; number: string } => !!p?.number?.trim());
  const mobile = list.find((p) => /mobile|mobiel|cell|iphone|handy/i.test(p.label ?? ''));
  return (mobile ?? list[0])?.number.trim();
}

// Pure mapping, tested in __tests__/contacts.test.ts.
export function candidatesFrom(contacts: RawContact[]): ContactCandidate[] {
  const out: ContactCandidate[] = [];
  for (const c of contacts) {
    const name = (c.fullName ?? '').trim();
    if (!name) continue;
    const phone = pickPhone(c.phones);
    const dates = c.dates ?? [];
    const birthday = toISO(c.birthday) ?? toISO(dates.find((d) => d?.label?.toLowerCase() === 'birthday')?.date);
    if (birthday) out.push({ key: `${c.id}:birthday`, contactId: c.id, name, type: 'birthday', dateISO: birthday.iso, yearUnknown: birthday.yearUnknown, phone });
    const anniversary = toISO(dates.find((d) => d?.label?.toLowerCase() === 'anniversary')?.date);
    if (anniversary) out.push({ key: `${c.id}:anniversary`, contactId: c.id, name, type: 'anniversary', dateISO: anniversary.iso, yearUnknown: anniversary.yearUnknown, phone });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// Already in the list: same contact + type, or same name + type + day and month.
export function isAlreadyAdded(c: ContactCandidate, people: Person[]) {
  return people.some(
    (p) =>
      p.type === c.type &&
      ((p.contactId && p.contactId === c.contactId) ||
        (p.name.trim().toLowerCase() === c.name.toLowerCase() && p.dateISO.slice(5) === c.dateISO.slice(5)))
  );
}

export function toPerson(c: ContactCandidate, daysBefore?: number): Person {
  return {
    id: uuid(),
    name: c.name,
    type: c.type,
    dateISO: c.dateISO,
    sameDayReminder: true,
    ...(c.yearUnknown ? { yearUnknown: true } : {}),
    ...(c.phone ? { phone: c.phone } : {}),
    contactId: c.contactId,
    ...(daysBefore ? { daysBefore } : {}),
  };
}

export type LoadResult = { status: 'ok'; candidates: ContactCandidate[] } | { status: 'denied' } | { status: 'error' };

export async function loadContactCandidates(): Promise<LoadResult> {
  try {
    const perm = await requestPermissionsAsync();
    if (!perm.granted) return { status: 'denied' };
  } catch {
    return { status: 'error' };
  }
  try {
    // "birthday" is a separate field on iOS; on Android it is one of the dates (label "birthday").
    const fields =
      Platform.OS === 'ios'
        ? ([ContactField.FULL_NAME, ContactField.BIRTHDAY, ContactField.DATES, ContactField.PHONES] as const)
        : ([ContactField.FULL_NAME, ContactField.DATES, ContactField.PHONES] as const);
    const raw = (await Contact.getAllDetails(fields)) as unknown as RawContact[];
    return { status: 'ok', candidates: candidatesFrom(raw) };
  } catch {
    return { status: 'error' };
  }
}
