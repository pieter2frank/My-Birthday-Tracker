import { CSV_HEADER, ageOn, daysUntil, initials, nextOccurrence, parseCSV, toCSVRow } from '../utils';
import type { Person } from '../types';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10, 0, 0, 0);

describe('dates', () => {
  test('next occurrence: later this year, today, and next year', () => {
    expect(nextOccurrence('1980-12-20', at(2026, 12, 18)).getFullYear()).toBe(2026);
    expect(nextOccurrence('1980-12-18', at(2026, 12, 18)).getDate()).toBe(18);
    expect(nextOccurrence('1980-01-04', at(2026, 12, 18)).getFullYear()).toBe(2027);
  });

  test('days until, across the year boundary', () => {
    expect(daysUntil('1980-12-18', at(2026, 12, 18))).toBe(0);
    expect(daysUntil('1980-12-19', at(2026, 12, 18))).toBe(1);
    expect(daysUntil('1980-01-04', at(2026, 12, 18))).toBe(17);
  });

  test('age on a date', () => {
    expect(ageOn('1986-12-18', at(2026, 12, 18))).toBe(40);
    expect(ageOn('1986-12-19', at(2026, 12, 18))).toBe(39);
  });

  test('initials', () => {
    expect(initials('Anna de Vries')).toBe('AV');
    expect(initials('opa')).toBe('OP');
    expect(initials('  ')).toBe('?');
  });
});

describe('CSV', () => {
  const people: Person[] = [
    { id: 'a', name: 'Anna, "Ann" de Vries', type: 'birthday', dateISO: '1986-12-18', sameDayReminder: true },
    { id: 'b', name: 'Lisa', type: 'birthday', dateISO: '2000-01-12', sameDayReminder: false, yearUnknown: true },
    { id: 'c', name: 'Sophie & Tom', type: 'other', dateISO: '2014-12-23', label: 'Jubileum' },
  ];

  test('round trip keeps names, flags and "year unknown"', () => {
    const csv = [CSV_HEADER, ...people.map(toCSVRow)].join('\n');
    const back = parseCSV(csv);
    expect(back).toHaveLength(3);
    expect(back[0].name).toBe('Anna, "Ann" de Vries');
    expect(back[1].yearUnknown).toBe(true);
    expect(back[1].sameDayReminder).toBe(false);
    expect(back[2].sameDayReminder).toBe(true); // missing value → on
    expect(back[2].label).toBe('Jubileum');
  });

  test('accepts files from before 1.3.0 and Excel BOM', () => {
    const old = '\uFEFFid,name,type,dateISO,label,sameDayReminder\nx,Mark,birthday,1991-12-21,"",true';
    const rows = parseCSV(old);
    expect(rows).toHaveLength(1);
    expect(rows[0].yearUnknown).toBeUndefined();
  });

  test('skips invalid dates and rejects a wrong header', () => {
    const csv = `${CSV_HEADER}\nx,Bad,birthday,2024-02-31,"",true\ny,Good,birthday,2024-02-29,"",true`;
    expect(parseCSV(csv).map((p) => p.name)).toEqual(['Good']);
    expect(() => parseCSV('naam,datum\nA,1')).toThrow('BAD_HEADER');
  });
});
