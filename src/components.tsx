import { FontAwesome } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { isSameDay } from 'date-fns';
import React from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { t } from './i18n';
import type { ThemeColors } from './theme';
import { createStyles } from './theme';
import type { Locale, Person } from './types';
import {
  ageOn,
  agePhrase,
  formatDMY_localized,
  formatDM_localized,
  nextOccurrence,
  toISODateLocal,
  ymdToLocalNoonDate,
} from './utils';

type Styles = ReturnType<typeof createStyles>;

// Props voor PersonRow
export type PersonRowProps = {
  p: Person;
  mode: 'upcoming' | 'current';
  showShareTodayBirthday?: boolean;
  onEdit: (p: Person) => void;
  onDelete: (p: Person) => void;
};

// ───────────────────────────────────────────────────────────────────────────────
// Date / time pickers
//
// Android: the native dialog (display="default"). It fires onChange exactly once
//          ('set' or 'dismissed'), so we close immediately.
// iOS:     the native picker is NOT a dialog. With display="spinner" it fires
//          onChange on every wheel tick, and with display="compact" it first shows
//          an extra small button. The old code closed the picker on the first
//          onChange, which made the spinner disappear after one tick (time) and
//          required two taps for the date. We now show the spinner in a small
//          bottom sheet with a temporary value and explicit Cancel / Done buttons.
//          textColor + themeVariant keep the wheel readable in dark mode.

const LOCALE_TAG: Record<Locale, string> = {
  nl: 'nl-NL', en: 'en-GB', de: 'de-DE', es: 'es-ES', pt: 'pt-PT', fr: 'fr-FR', it: 'it-IT',
};

const MIN_DATE = new Date(1900, 0, 1, 12, 0, 0, 0);

function IOSPickerSheet({
  visible,
  value,
  mode,
  onCancel,
  onDone,
  C,
  themeVariant,
  L,
}: {
  visible: boolean;
  value: Date;
  mode: 'date' | 'time';
  onCancel: () => void;
  onDone: (d: Date) => void;
  C: ThemeColors;
  themeVariant: 'light' | 'dark';
  L: Locale;
}) {
  const [temp, setTemp] = React.useState<Date>(value);

  // reset the temporary value every time the sheet opens
  React.useEffect(() => {
    if (visible) setTemp(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={t(L, 'cancel')}
      >
        {/* inner Pressable swallows taps so the sheet itself doesn't close */}
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: C.modalBg,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            borderWidth: 1,
            borderColor: C.modalBorder,
            paddingBottom: 28,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: C.modalBorder,
            }}
          >
            <TouchableOpacity onPress={onCancel} accessibilityRole="button">
              <Text style={{ color: C.textMuted, fontSize: 17 }}>{t(L, 'cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onDone(temp)} accessibilityRole="button">
              <Text style={{ color: C.accent, fontSize: 17, fontWeight: '700' }}>{t(L, 'done')}</Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={temp}
            mode={mode}
            display="spinner"
            is24Hour
            locale={LOCALE_TAG[L]}
            themeVariant={themeVariant}
            textColor={C.text}
            minimumDate={mode === 'date' ? MIN_DATE : undefined}
            onChange={(_ev, date) => {
              if (date) setTemp(date);
            }}
            style={{ alignSelf: 'stretch' }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Small inline control to open the native time picker and return the chosen hour/minute.
export function TimePickerButton({
  hour,
  minute,
  onChange,
  styles,
  C,
  themeVariant,
  L,
}: {
  hour: number;
  minute: number;
  onChange: (h: number, m: number) => void;
  styles: Styles;
  C: ThemeColors;
  themeVariant: 'light' | 'dark';
  L: Locale;
}) {
  const [open, setOpen] = React.useState(false);
  const value = new Date();
  value.setHours(hour, minute, 0, 0);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.timeBtn,
          { opacity: pressed ? 0.6 : 1, borderColor: C.inputBorder },
        ]}
      >
        <Text style={[styles.timeBtnText, { color: C.text }]}>
          {String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}
        </Text>
      </Pressable>

      {Platform.OS === 'ios' ? (
        <IOSPickerSheet
          visible={open}
          value={value}
          mode="time"
          C={C}
          themeVariant={themeVariant}
          L={L}
          onCancel={() => setOpen(false)}
          onDone={(d) => {
            setOpen(false);
            onChange(d.getHours(), d.getMinutes());
          }}
        />
      ) : (
        open && (
          <DateTimePicker
            value={value}
            mode="time"
            is24Hour
            display="default"
            onChange={(ev, date) => {
              setOpen(false);
              if (ev.type !== 'set' || !date) return;
              onChange(date.getHours(), date.getMinutes());
            }}
          />
        )
      )}
    </View>
  );
}

// Date field that opens the native date picker and returns a new ISO date (YYYY-MM-DD).
export function DatePickerField({
  valueISO,
  onChange,
  styles,
  C,
  themeVariant,
  L,
}: {
  valueISO: string;
  onChange: (iso: string) => void;
  styles: Styles;
  C: ThemeColors;
  themeVariant: 'light' | 'dark';
  L: Locale;
}) {
  const [open, setOpen] = React.useState(false);
  // Noon avoids any DST / timezone off-by-one when converting back to YYYY-MM-DD.
  const d = ymdToLocalNoonDate(valueISO);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.timeBtn,
          { opacity: pressed ? 0.6 : 1, borderColor: C.inputBorder },
        ]}
        accessibilityRole="button"
      >
        <Text style={[styles.timeBtnText, { color: C.text }]}>
          {formatDMY_localized(valueISO, L)}
        </Text>
      </Pressable>

      {Platform.OS === 'ios' ? (
        <IOSPickerSheet
          visible={open}
          value={d}
          mode="date"
          C={C}
          themeVariant={themeVariant}
          L={L}
          onCancel={() => setOpen(false)}
          onDone={(date) => {
            setOpen(false);
            onChange(toISODateLocal(date));
          }}
        />
      ) : (
        open && (
          <DateTimePicker
            value={d}
            mode="date"
            display="default"
            minimumDate={MIN_DATE}
            onChange={(ev, date) => {
              setOpen(false);
              if (ev.type !== 'set' || !date) return;
              onChange(toISODateLocal(date));
            }}
          />
        )
      )}
    </View>
  );
}

// Reusable “pill” button used for filters/toggles with active/disabled styling.
export function Pill({
  active,
  children,
  onPress,
  small = false,
  styles,
}: {
  active: boolean;
  children: React.ReactNode;
  onPress: () => void;
  small?: boolean;
  styles: Styles;
}) {
  return (
    <Pressable onPress={onPress} style={[small ? styles.pillSm : styles.pill, active && styles.pillActive]}>
      <Text style={[small ? styles.pillTextSm : styles.pillText, active && styles.pillTextActive]}>{children}</Text>
    </Pressable>
  );
}

// Renders a single person row with subtitle, share/edit/delete actions, and tap-to-edit.
export const PersonRow = React.memo(function PersonRow({
  p,
  mode,
  showShareTodayBirthday,
  onEdit,
  onDelete,
  L,
  now,
  styles,
}: PersonRowProps & {
  L: Locale;
  now: Date;
  styles: Styles;
}) {
  const when = mode === 'upcoming' ? nextOccurrence(p.dateISO, now) : now;
  const yrs = ageOn(p.dateISO, when);
  const phrase = agePhrase(L, yrs, mode, p.type);
  const typeText = p.type === 'other' ? (p.label?.trim() || t(L, 'other')) : t(L, p.type);
  const subtitle = `${formatDM_localized(p.dateISO, L)} • ${phrase} • ${typeText}`;
  const isToday = isSameDay(nextOccurrence(p.dateISO, now), now);

  // function to share today's birthday/anniversary via WhatsApp or generic share sheet
  async function share() {
    let msg: string;
    if (isToday && p.type === 'birthday') {
      msg = t(L, 'shareBirthdayToday');
    } else if (isToday && p.type === 'anniversary') {
      const yrsToday = ageOn(p.dateISO, now);
      msg = t(L, 'shareAnniversaryToday', yrsToday);
    } else {
      msg = `${p.name} — ${subtitle}`;
    }
    try {
      const wa = `whatsapp://send?text=${encodeURIComponent(msg)}`;
      if (await Linking.canOpenURL(wa)) {
        await Linking.openURL(wa);
        return;
      }
    } catch { }
    await Share.share({ message: msg });
  }

  return (
    <View style={[styles.personRow, isToday && styles.rowToday]}>
      <View style={styles.rowClip}>
        {isToday && <View style={styles.todayStripe} />}
        <Pressable style={{ flex: 1 }} onPress={() => onEdit(p)}>
          <Text style={[styles.personName, isToday && styles.rowNameToday]}>{p.name}</Text>
          <Text style={[styles.personSub, isToday && styles.rowSubtitleToday]}>{subtitle}</Text>
        </Pressable>

        <View style={styles.rowActions}>
          {showShareTodayBirthday && (p.type === 'birthday' || p.type === 'anniversary') && (
            <TouchableOpacity style={styles.rowBtn} onPress={share} accessibilityLabel={t(L, 'whatsappSend')}>
              <FontAwesome name="whatsapp" size={20} color="#25D366" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.iconBtn} onPress={() => onEdit(p)}>
            <FontAwesome name="pencil" size={20} color="#FFAD2A" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => onDelete(p)}>
            <FontAwesome name="trash" size={20} color="#cc0000" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});