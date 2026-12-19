// UI building blocks for the 1.3.0 layout: list row with swipe actions, avatar,
// Pro card, switch and grouped setting rows.
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { t } from './i18n';
import type { ThemeColors } from './theme';
import type { Locale, Person } from './types';
import { ageOn, agePhrase, avatarColor, daysUntil, formatDMShort, initials, nextOccurrence } from './utils';

export const ACCENT = '#22c55e';
export const ON_ACCENT = '#0f172a'; // text/icon colour on the green accent (contrast ≥ 7:1)

export function haptic(kind: 'light' | 'success' | 'warning' = 'light') {
  try {
    if (kind === 'light') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else void Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
  } catch { /* no haptics on this device */ }
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function whenText(L: Locale, days: number) {
  if (days === 0) return t(L, 'whenToday');
  if (days === 1) return t(L, 'whenTomorrow');
  return t(L, 'whenInDays', { n: days });
}

// "Wordt 40 jaar" · "Jubileum · 12 jaar" · "Verjaardag · jaar onbekend"
export function subtitleFor(p: Person, L: Locale, now: Date, isToday: boolean) {
  const typeText = p.type === 'other' ? (p.label?.trim() || t(L, 'other')) : t(L, p.type);
  if (p.yearUnknown) return `${typeText} · ${t(L, 'yearUnknownShort')}`;
  const when = isToday ? now : nextOccurrence(p.dateISO, now);
  const yrs = ageOn(p.dateISO, when);
  const phrase = agePhrase(L, yrs, isToday ? 'current' : 'upcoming', p.type);
  return p.type === 'birthday' ? cap(phrase) : `${typeText} · ${phrase}`;
}

export function Avatar({ name, id, size = 40 }: { name: string; id: string; size?: number }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(id || name), alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={{ color: ON_ACCENT, fontWeight: '700', fontSize: size * 0.38 }} allowFontScaling={false}>
        {initials(name)}
      </Text>
    </View>
  );
}

// ───────────────────────────────────────────────────────────────────────────────
// Person row: tap = edit, swipe left = Edit / Delete (screen readers get the same as actions).
export const PersonRow = React.memo(function PersonRow({
  p,
  L,
  now,
  C,
  onEdit,
  onDelete,
  onGreet,
}: {
  p: Person;
  L: Locale;
  now: Date;
  C: ThemeColors;
  onEdit: (p: Person) => void;
  onDelete: (p: Person) => void;
  // 1.4.0: opens the congratulations sheet (WhatsApp / SMS / call / share).
  onGreet: (p: Person) => void;
}) {
  const swipeRef = React.useRef<SwipeableMethods | null>(null);
  const days = daysUntil(p.dateISO, now);
  const isToday = days === 0;
  const sub = subtitleFor(p, L, now, isToday);
  const when = whenText(L, days);
  const date = formatDMShort(p.dateISO, L);
  const canShare = isToday && (p.type === 'birthday' || p.type === 'anniversary');

  const renderRightActions = () => (
    <View style={{ flexDirection: 'row' }}>
      <Pressable
        onPress={() => { swipeRef.current?.close(); onEdit(p); }}
        style={[s.action, { backgroundColor: '#334155' }]}
        accessibilityRole="button"
        accessibilityLabel={`${t(L, 'swipeEdit')} ${p.name}`}
      >
        <Ionicons name="pencil" size={18} color="#fff" />
        <Text style={s.actionText}>{t(L, 'swipeEdit')}</Text>
      </Pressable>
      <Pressable
        onPress={() => { swipeRef.current?.close(); onDelete(p); }}
        style={[s.action, { backgroundColor: '#dc2626', borderTopRightRadius: 14, borderBottomRightRadius: 14 }]}
        accessibilityRole="button"
        accessibilityLabel={`${t(L, 'swipeDelete')} ${p.name}`}
      >
        <Ionicons name="trash" size={18} color="#fff" />
        <Text style={s.actionText}>{t(L, 'swipeDelete')}</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ marginHorizontal: 16, marginBottom: 6 }}>
      <ReanimatedSwipeable
        ref={swipeRef}
        friction={2}
        rightThreshold={40}
        overshootRight={false}
        // Swipe only starts after a clear horizontal move (default 10 px), so a slightly
        // diagonal vertical scroll on Android is not taken as a swipe of the card.
        dragOffsetFromLeft={28}
        dragOffsetFromRight={-28}
        renderRightActions={renderRightActions}
      >
        {/* Opaque layer: the swipe actions sit BEHIND the row and must not shine through
            the semi-transparent card colours. */}
        <View style={{ backgroundColor: C.bg, borderRadius: 14 }}>
        <Pressable
          onPress={() => onEdit(p)}
          style={({ pressed }) => [
            s.row,
            {
              backgroundColor: isToday ? C.highlightTodayBg : C.cardBg,
              borderColor: isToday ? C.highlightTodayBorder : C.cardBorder,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}, ${sub}, ${when}, ${date}`}
          accessibilityActions={[
            { name: 'edit', label: t(L, 'swipeEdit') },
            { name: 'delete', label: t(L, 'swipeDelete') },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'delete') onDelete(p);
            else onEdit(p);
          }}
        >
          <Avatar name={p.name} id={p.id} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[s.name, { color: C.text }]} numberOfLines={1}>{p.name}</Text>
            <Text style={[s.sub, { color: C.textDim }]} numberOfLines={1}>{sub}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[s.when, { color: isToday ? C.link : C.text }]}>{when}</Text>
            <Text style={[s.date, { color: C.textMuted }]}>{date}</Text>
          </View>
          {canShare && (
            <Pressable
              onPress={() => onGreet(p)}
              hitSlop={8}
              style={s.shareBtn}
              accessibilityRole="button"
              accessibilityLabel={t(L, 'whatsappSend')}
            >
              <FontAwesome name="whatsapp" size={22} color="#25D366" />
            </Pressable>
          )}
        </Pressable>
        </View>
      </ReanimatedSwipeable>
    </View>
  );
});

// ───────────────────────────────────────────────────────────────────────────────
// Pro card inside the list (free users from PRO_CARD_FROM people on).
export function ProCard({ L, left, C, onPress }: { L: Locale; left: number; C: ThemeColors; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.proCard, { backgroundColor: C.pillActiveBg, borderColor: C.highlightTodayBorder }]}
      accessibilityRole="button"
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{t(L, 'proCardTitle', { n: Math.max(0, left) })}</Text>
        <Text style={{ color: C.textDim, fontSize: 12 }}>{t(L, 'proCardSub')}</Text>
      </View>
      <Text style={{ color: C.link, fontSize: 14, fontWeight: '700' }}>{t(L, 'proCardCta')}</Text>
    </Pressable>
  );
}

// ───────────────────────────────────────────────────────────────────────────────
// 1.4.0: "your last backup is old" card in the list (everyone, from 5 people on).
export function BackupNudgeCard({ L, C, text, onBackup, onLater }: { L: Locale; C: ThemeColors; text: string; onBackup: () => void; onLater: () => void }) {
  return (
    <View style={[s.proCard, { backgroundColor: C.cardBg, borderColor: C.cardBorder }]}>
      <Ionicons name="cloud-upload-outline" size={22} color={C.link} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{t(L, 'nudgeTitle')}</Text>
        <Text style={{ color: C.textDim, fontSize: 12 }}>{text}</Text>
        <View style={{ flexDirection: 'row', gap: 18, marginTop: 6 }}>
          <Pressable onPress={onBackup} hitSlop={8} accessibilityRole="button">
            <Text style={{ color: C.link, fontSize: 14, fontWeight: '700' }}>{t(L, 'nudgeBackupNow')}</Text>
          </Pressable>
          <Pressable onPress={onLater} hitSlop={8} accessibilityRole="button">
            <Text style={{ color: C.textMuted, fontSize: 14 }}>{t(L, 'nudgeLater')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ───────────────────────────────────────────────────────────────────────────────
// Settings building blocks
export function Switch({ value, onChange, C, label }: { value: boolean; onChange: (v: boolean) => void; C: ThemeColors; label: string }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={[s.switch, { backgroundColor: value ? ACCENT : C.switchTrackOff }]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      hitSlop={6}
    >
      <View style={[s.switchDot, value && { transform: [{ translateX: 20 }] }]} />
    </Pressable>
  );
}

export function Section({ title, foot, C, children }: { title: string; foot?: string; C: ThemeColors; children: React.ReactNode }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={[s.sectionTitle, { color: C.textMuted }]} accessibilityRole="header">{title}</Text>
      <View style={[s.group, { backgroundColor: C.cardBg, borderColor: C.cardBorder }]}>
        {items.map((child, i) => (
          <View key={i} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.cardBorder } : undefined}>
            {child}
          </View>
        ))}
      </View>
      {!!foot && <Text style={[s.foot, { color: C.textMuted }]}>{foot}</Text>}
    </View>
  );
}

export function Row({
  label,
  sub,
  value,
  right,
  onPress,
  link,
  C,
  disabled,
  accessibilityRole,
}: {
  label: string;
  sub?: string;
  value?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  link?: boolean;
  C: ThemeColors;
  disabled?: boolean;
  accessibilityRole?: 'button' | 'link';
}) {
  const content = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: link ? C.link : C.text, fontSize: 15, fontWeight: link ? '600' : '400' }}>{label}</Text>
        {!!sub && <Text style={{ color: C.textMuted, fontSize: 12, marginTop: 1 }} selectable={!onPress}>{sub}</Text>}
      </View>
      {!!value && <Text style={{ color: C.textDim, fontSize: 15 }}>{value}</Text>}
      {right}
      {onPress && !link && !right && <Ionicons name="chevron-forward" size={18} color={C.textMuted} />}
    </>
  );
  if (!onPress) return <View style={s.settingRow}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.settingRow, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}
      accessibilityRole={accessibilityRole ?? 'button'}
    >
      {content}
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 13, marginTop: 1 },
  when: { fontSize: 13, fontWeight: '600' },
  date: { fontSize: 12, marginTop: 1 },
  shareBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginLeft: -4 },
  action: { width: 72, alignItems: 'center', justifyContent: 'center', gap: 2 },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  proCard: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switch: { width: 50, height: 30, borderRadius: 15, padding: 3, justifyContent: 'center' },
  switchDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  sectionTitle: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, marginHorizontal: 4, marginBottom: 6 },
  group: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  foot: { fontSize: 12, marginHorizontal: 4, marginTop: 6 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 8, paddingHorizontal: 14 },
});
