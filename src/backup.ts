// 1.4.0 (Pro): automatic backup.
// Made when the app is opened (or comes back to the foreground) and the last automatic
// backup is older than the chosen interval. There is no background job: a phone that never
// opens the app makes no new backups – the reminder card in the list covers that case.
//
// iOS:     Documents folder of the app, visible in the Files app under
//          "On My iPhone › My Birthday Tracker" (UIFileSharingEnabled + LSSupportsOpeningDocumentsInPlace).
// Android: a folder the user picks once (Storage Access Framework), e.g. Downloads or a
//          Google Drive folder. Without a folder no automatic backup is made.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { Person, Settings } from './types';
import { CSV_HEADER, toCSVRow } from './utils';

export const BACKUP_FILE = 'MyBirthdayTracker-backup.csv';
const DAY = 86400000;

export function intervalDays(mode: Settings['autoBackup']) {
  return mode === 'weekly' ? 7 : mode === 'monthly' ? 30 : 0;
}

function daysSince(iso: string | undefined, now: Date) {
  if (!iso) return Number.POSITIVE_INFINITY;
  const [y, m, d] = iso.split('-').map(Number);
  const then = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((today - then) / DAY);
}

// Pure, tested: is an automatic backup due now?
export function autoBackupDue(settings: Settings, peopleCount: number, isPro: boolean, now: Date, platform = Platform.OS) {
  const days = intervalDays(settings.autoBackup);
  if (!isPro || days === 0 || peopleCount === 0) return false; // never overwrite a backup with an empty list
  if (platform === 'android' && !settings.backupDirUri) return false;
  return daysSince(settings.lastAutoBackupISO, now) >= days;
}

// Pure, tested: show the "your last backup is old" card in the list?
// For everyone (free too) with at least 5 people and no backup in the last 90 days.
export const NUDGE_AFTER_DAYS = 90;
export function backupNudgeDue(settings: Settings, peopleCount: number, now: Date) {
  if (peopleCount < 5) return false;
  if (settings.backupNudgeSnoozeISO && daysSince(settings.backupNudgeSnoozeISO, now) < 0) return false;
  const last = Math.min(daysSince(settings.lastBackupISO, now), daysSince(settings.lastAutoBackupISO, now));
  return last >= NUDGE_AFTER_DAYS;
}

export function backupCSV(people: Person[]) {
  return [CSV_HEADER, ...people.map(toCSVRow)].join('\n');
}

// Writes (overwrites) the backup file. Throws on failure.
export function writeAutoBackup(people: Person[], settings: Settings) {
  const csv = backupCSV(people);
  if (Platform.OS === 'android') {
    if (!settings.backupDirUri) throw new Error('NO_FOLDER');
    const dir = new Directory(settings.backupDirUri);
    const existing = dir.list().find((f): f is File => f instanceof File && f.name === BACKUP_FILE);
    const file = existing ?? dir.createFile(BACKUP_FILE, 'text/csv');
    file.write(csv);
    return;
  }
  const file = new File(Paths.document, BACKUP_FILE);
  if (!file.exists) file.create();
  file.write(csv);
}

// Android: let the user pick the backup folder. Returns its URI, or null when cancelled.
export async function pickBackupFolder(): Promise<string | null> {
  try {
    const dir = await Directory.pickDirectoryAsync();
    return dir?.uri ?? null;
  } catch {
    return null;
  }
}
