// 1.4.0: congratulation texts and phone numbers (WhatsApp / SMS / call).
// Pure functions, tested in __tests__/messages.test.ts.
import type { Locale, Person } from './types';
import { ageOn } from './utils';

// First word of the name: "Anna de Vries" → "Anna".
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? '';
}

// Fills {name}, {firstname} and {age} (also the Dutch/German spellings {naam}, {voornaam},
// {leeftijd}, {alter}). Without a known age, "{age}" and the word around it is not useful,
// so templates that need an age are skipped by templatesFor().
export function fillTemplate(tpl: string, p: Person, now: Date) {
  const age = p.yearUnknown ? '' : String(ageOn(p.dateISO, now));
  return tpl
    .replace(/\{(firstname|voornaam|vorname)\}/gi, firstName(p.name))
    .replace(/\{(name|naam)\}/gi, firstName(p.name))
    .replace(/\{(age|leeftijd|alter)\}/gi, age)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const needsAge = (tpl: string) => /\{(age|leeftijd|alter)\}/i.test(tpl);

// Templates that make sense for this person (no age templates when the year is unknown).
export function templatesFor(p: Person, templates: string[]) {
  return templates.filter((tpl) => tpl.trim() && !(p.yearUnknown && needsAge(tpl)));
}

// ───────────────────────────────────────────────────────────────────────────────
// Phone numbers. WhatsApp needs the international number without "+" or leading zeros
// (wa.me format). A local number ("06 1234 5678") gets the country code of the phone's
// region; unknown regions get no number (WhatsApp then opens without a chat picked).
const CALLING_CODES: Record<string, string> = {
  NL: '31', BE: '32', DE: '49', AT: '43', CH: '41', LU: '352', FR: '33', ES: '34', PT: '351',
  IT: '39', GB: '44', IE: '353', DK: '45', SE: '46', NO: '47', FI: '358', PL: '48',
  US: '1', CA: '1', AU: '61', NZ: '64', ZA: '27', BR: '55', MX: '52', AR: '54', SR: '597', CW: '599',
};

export function internationalDigits(phone: string | undefined, region?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length < 6) return null;
  if (trimmed.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  const cc = region ? CALLING_CODES[region.toUpperCase()] : undefined;
  if (!cc) return null;
  // US/CA numbers are written without a trunk zero.
  if (cc === '1') return digits.length === 10 ? `1${digits}` : digits.startsWith('1') ? digits : null;
  if (digits.startsWith('0')) return cc + digits.replace(/^0+/, '');
  return null;
}

// Number for tel: / sms: links: keep "+" and digits only.
export function dialable(phone?: string) {
  if (!phone) return null;
  const s = phone.trim().replace(/[^\d+]/g, '');
  return s.replace(/\d/g, '').length > 1 || s.replace(/\D/g, '').length < 3 ? null : s;
}

export function whatsappUrl(text: string, phone?: string, region?: string | null) {
  const n = internationalDigits(phone, region);
  return `whatsapp://send?${n ? `phone=${n}&` : ''}text=${encodeURIComponent(text)}`;
}

export function smsUrl(text: string, phone: string, platform: 'ios' | 'android') {
  // iOS uses "&body=", Android "?body=".
  return `sms:${phone}${platform === 'ios' ? '&' : '?'}body=${encodeURIComponent(text)}`;
}

// Built-in texts shown as choices (Pro) next to the user's own templates.
export const BUILT_IN_TEMPLATES: Record<Locale, { birthday: string[]; anniversary: string[] }> = {
  nl: {
    birthday: [
      'Van harte gefeliciteerd met je verjaardag, {name}! 🎂🥳🎈',
      'Gefeliciteerd met je {age}e verjaardag, {name}! Maak er een mooie dag van 🎉',
      'Hoi {name}, hoera, je bent jarig! Een hele fijne dag gewenst 🎈',
    ],
    anniversary: [
      'Van harte gefeliciteerd met jullie jubileum! 🥳🎈',
      'Gefeliciteerd met jullie {age} jaar samen! 💍🎉',
    ],
  },
  en: {
    birthday: [
      'Happy birthday, {name}! 🎂🥳🎈',
      'Happy birthday, {name}! {age} years young today, have a wonderful day 🎉',
      'Hi {name}, it’s your birthday! Wishing you a great day 🎈',
    ],
    anniversary: [
      'Happy anniversary! 🥳🎈',
      'Congratulations on {age} years together! 💍🎉',
    ],
  },
  de: {
    birthday: [
      'Alles Gute zum Geburtstag, {name}! 🎂🥳🎈',
      'Herzlichen Glückwunsch zum {age}. Geburtstag, {name}! Hab einen schönen Tag 🎉',
      'Hallo {name}, du hast Geburtstag! Einen wunderbaren Tag für dich 🎈',
    ],
    anniversary: [
      'Herzlichen Glückwunsch zum Jubiläum! 🥳🎈',
      'Herzlichen Glückwunsch zu {age} gemeinsamen Jahren! 💍🎉',
    ],
  },
  es: {
    birthday: [
      '¡Feliz cumpleaños, {name}! 🎂🥳🎈',
      '¡Feliz {age} cumpleaños, {name}! Que tengas un día estupendo 🎉',
    ],
    anniversary: ['¡Feliz aniversario! 🥳🎈', '¡Felicidades por {age} años juntos! 💍🎉'],
  },
  pt: {
    birthday: [
      'Feliz aniversário, {name}! 🎂🥳🎈',
      'Parabéns pelos teus {age} anos, {name}! Tem um ótimo dia 🎉',
    ],
    anniversary: ['Feliz aniversário de casamento! 🥳🎈', 'Parabéns pelos {age} anos juntos! 💍🎉'],
  },
  fr: {
    birthday: [
      'Joyeux anniversaire, {name} ! 🎂🥳🎈',
      'Joyeux {age}e anniversaire, {name} ! Passe une très belle journée 🎉',
    ],
    anniversary: ['Joyeux anniversaire de mariage ! 🥳🎈', 'Félicitations pour vos {age} ans ensemble ! 💍🎉'],
  },
  it: {
    birthday: [
      'Buon compleanno, {name}! 🎂🥳🎈',
      'Buon {age}° compleanno, {name}! Passa una splendida giornata 🎉',
    ],
    anniversary: ['Buon anniversario! 🥳🎈', 'Congratulazioni per i vostri {age} anni insieme! 💍🎉'],
  },
};

// Default text (free): the first built-in text, now with the person's name.
export function defaultMessage(p: Person, L: Locale, now: Date) {
  const set = BUILT_IN_TEMPLATES[L] ?? BUILT_IN_TEMPLATES.en;
  const list = p.type === 'birthday' ? set.birthday : set.anniversary;
  return fillTemplate(list[0], p, now);
}

// All choices for this person: own templates first, then the built-in ones.
export function messageChoices(p: Person, L: Locale, now: Date, own: string[] = []) {
  const set = BUILT_IN_TEMPLATES[L] ?? BUILT_IN_TEMPLATES.en;
  const builtIn = p.type === 'birthday' ? set.birthday : set.anniversary;
  const all = [...templatesFor(p, own), ...templatesFor(p, builtIn)];
  return Array.from(new Set(all.map((tpl) => fillTemplate(tpl, p, now))));
}
