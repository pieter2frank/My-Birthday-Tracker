// 1.4.0: send congratulations. Opened from the WhatsApp button on today's row.
// Free: default text with the person's name (editable), WhatsApp or share.
// Pro: choose from own + built-in texts, and also SMS or call (number from the person).
// RN <Modal>: when a Pro feature is tapped by a free user, the sheet closes first and the
// Pro screen opens after onDismiss (never two modals / paywall over a modal, see CLAUDE.md).
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { getLocales } from 'expo-localization';
import React from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { t } from './i18n';
import { defaultMessage, dialable, messageChoices, smsUrl, whatsappUrl } from './messages';
import type { ThemeColors, createStyles } from './theme';
import type { Locale, Person } from './types';

function region() {
  try {
    return getLocales()?.[0]?.regionCode ?? null;
  } catch {
    return null;
  }
}

function ActionButton({ icon, label, onPress, C, locked }: { icon: React.ReactNode; label: string; onPress: () => void; C: ThemeColors; locked?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 72,
        alignItems: 'center',
        gap: 4,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: C.cardBorder,
        backgroundColor: C.cardBg,
        opacity: pressed ? 0.7 : locked ? 0.55 : 1,
      })}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${label}, Pro` : label}
    >
      {icon}
      <Text style={{ color: C.text, fontSize: 13, fontWeight: '600' }}>{label}{locked ? ' 🔒' : ''}</Text>
    </Pressable>
  );
}

export function GreetSheet({
  person: personProp,
  now,
  isPro,
  templates,
  onClose,
  onProLocked,
  L,
  styles,
  C,
}: {
  person: Person | null;
  now: Date;
  isPro: boolean;
  templates: string[];
  onClose: () => void;
  onProLocked: () => void;
  L: Locale;
  styles: ReturnType<typeof createStyles>;
  C: ThemeColors;
}) {
  // Keep the last person while the sheet slides away (and for onDismiss on iOS).
  const [person, setPerson] = React.useState<Person | null>(personProp);
  React.useEffect(() => { if (personProp) setPerson(personProp); }, [personProp]);
  const [text, setText] = React.useState('');
  const afterClose = React.useRef<(() => void) | null>(null);
  const choices = React.useMemo(
    () => (person ? messageChoices(person, L, now, isPro ? templates : []) : []),
    [person, L, now, isPro, templates]
  );

  React.useEffect(() => {
    if (person) setText(isPro && choices[0] ? choices[0] : defaultMessage(person, L, now));
  }, [person, L, now, isPro, choices]);

  if (!person) return null;
  const phone = dialable(person.phone);

  function closeThen(fn: () => void) {
    afterClose.current = fn;
    onClose();
    // Android has no onDismiss: run right after the close.
    if (Platform.OS !== 'ios') setTimeout(() => { const f = afterClose.current; afterClose.current = null; f?.(); }, 300);
  }
  const locked = () => closeThen(onProLocked);

  async function whatsapp() {
    const url = whatsappUrl(text, person?.phone, region());
    try {
      // No canOpenURL: it needs extra iOS/Android configuration and returned false on some
      // phones. openURL rejects when WhatsApp isn't installed → share sheet.
      await Linking.openURL(url);
      onClose();
      return;
    } catch { /* fall back to the share sheet */ }
    await share();
  }
  async function share() {
    try {
      await Share.share({ message: text });
    } catch { /* cancelled */ }
  }
  function sms() {
    if (!isPro) return locked();
    if (!phone) return;
    void Linking.openURL(smsUrl(text, phone, Platform.OS === 'ios' ? 'ios' : 'android')).catch(() => {});
    onClose();
  }
  function call() {
    if (!isPro) return locked();
    if (!phone) return;
    void Linking.openURL(`tel:${phone}`).catch(() => {});
    onClose();
  }

  return (
    <Modal
      visible={personProp !== null}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={() => { const f = afterClose.current; afterClose.current = null; f?.(); }}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t(L, 'cancel')} />
        <View style={{ maxHeight: '88%', backgroundColor: C.modalBg, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: C.modalBorder }}>
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.pillBorder, marginTop: 8 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 }}>
            <Pressable onPress={onClose} style={{ paddingVertical: 12 }} accessibilityRole="button" hitSlop={8}>
              <Text style={{ color: C.textDim, fontSize: 16 }}>{t(L, 'cancel')}</Text>
            </Pressable>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '600', flexShrink: 1 }} numberOfLines={1} accessibilityRole="header">
              {t(L, 'greetTitle', { name: person.name })}
            </Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 34, gap: 14 }}>
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'greetMessage')}</Text>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                style={[styles.input, { marginTop: 0, minHeight: 90, textAlignVertical: 'top', paddingTop: 10 }]}
                accessibilityLabel={t(L, 'greetMessage')}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textMuted, fontSize: 13 }}>{t(L, 'greetChoose')}{isPro ? '' : ' · Pro 🔒'}</Text>
              {choices.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => (isPro ? setText(c) : locked())}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: text === c ? C.pillActiveBorder : C.cardBorder,
                    backgroundColor: text === c ? C.pillActiveBg : C.cardBg,
                    opacity: isPro ? 1 : 0.55,
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: text === c, disabled: !isPro }}
                >
                  <Text style={{ color: C.text, fontSize: 14 }}>{c}</Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <ActionButton icon={<FontAwesome name="whatsapp" size={24} color="#25D366" />} label="WhatsApp" onPress={whatsapp} C={C} />
              {(phone || !isPro) && (
                <ActionButton icon={<Ionicons name="chatbubble-outline" size={22} color={C.text} />} label={t(L, 'greetSms')} onPress={sms} C={C} locked={!isPro} />
              )}
              {(phone || !isPro) && (
                <ActionButton icon={<Ionicons name="call-outline" size={22} color={C.text} />} label={t(L, 'greetCall')} onPress={call} C={C} locked={!isPro} />
              )}
              <ActionButton icon={<Ionicons name="share-outline" size={22} color={C.text} />} label={t(L, 'greetShare')} onPress={share} C={C} />
            </View>
            {isPro && !phone && <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'greetNoPhone')}</Text>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
