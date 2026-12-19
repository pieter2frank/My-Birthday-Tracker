// First start (1.3.0): welcome → explain notifications → system permission prompt.
// Shown once for new installs (no people stored yet). Rendered as an overlay View, not a
// <Modal>, so the document picker (import) and permission prompt can be shown.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pill } from './components';
import { t } from './i18n';
import { LANGUAGE_NAMES } from './i18n-v130';
import type { ThemeColors, createStyles } from './theme';
import type { Locale, Settings } from './types';
import { ACCENT, ON_ACCENT } from './ui';

const LOCALES: Locale[] = ['nl', 'en', 'de', 'es', 'pt', 'fr', 'it'];
export type OnboardingNext = 'add' | 'import';


type C_ = { C: ThemeColors };
function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ height: 52, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
      accessibilityRole="button"
    >
      <Text style={{ color: ON_ACCENT, fontSize: 17, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
function Secondary({ label, onPress, C }: { label: string; onPress: () => void } & C_) {
  return (
    <Pressable onPress={onPress} style={{ height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 }} accessibilityRole="button">
      <Text style={{ color: C.textDim, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}
function Icon({ name, C }: { name: React.ComponentProps<typeof Ionicons>['name'] } & C_) {
  return (
    <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: C.pillActiveBg, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
      <Ionicons name={name} size={58} color={C.link} />
    </View>
  );
}
function Bullet({ title, sub, C }: { title: string; sub: string } & C_) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: C.cardBg, borderWidth: 1, borderColor: C.cardBorder }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ACCENT, marginTop: 6 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: C.textDim, fontSize: 13, marginTop: 2 }}>{sub}</Text>
      </View>
    </View>
  );
}

export function Onboarding({
  settings,
  setSettings,
  onFinish,
  requestPermission,
  styles,
  C,
}: {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  // called once; `next` = what the user chose on the welcome step
  onFinish: (next: OnboardingNext) => void;
  requestPermission: () => Promise<void>;
  styles: ReturnType<typeof createStyles>;
  C: ThemeColors;
}) {
  const L = settings.locale;
  const [step, setStep] = React.useState<0 | 1>(0);
  const [next, setNext] = React.useState<OnboardingNext>('add');
  const [langOpen, setLangOpen] = React.useState(false);
  const time = `${String(settings.sameDayHour).padStart(2, '0')}:${String(settings.sameDayMinute).padStart(2, '0')}`;

  const choose = (n: OnboardingNext) => {
    setNext(n);
    setStep(1);
  };

  const Dots = (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 20 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1].map((i) => (
        <View key={i} style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? ACCENT : C.pillBorder }} />
      ))}
    </View>
  );

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 28, paddingTop: 48, paddingBottom: 24 }}>
          {step === 0 ? (
            <>
              <Icon name="gift-outline" C={C} />
              <Text style={{ color: C.text, fontSize: 28, fontWeight: '700', textAlign: 'center', marginTop: 32, marginBottom: 12 }} accessibilityRole="header">
                {t(L, 'onbWelcomeTitle')}
              </Text>
              <Text style={{ color: C.textDim, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{t(L, 'onbWelcomeText')}</Text>

              <View style={{ marginTop: 28, padding: 14, borderRadius: 14, backgroundColor: C.cardBg, borderWidth: 1, borderColor: C.cardBorder, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontSize: 15 }}>{t(L, 'onbLanguage', { lang: LANGUAGE_NAMES[L] })}</Text>
                    <Text style={{ color: C.textMuted, fontSize: 12 }}>{t(L, 'onbLanguageSub')}</Text>
                  </View>
                  <Pressable onPress={() => setLangOpen((o) => !o)} hitSlop={10} accessibilityRole="button">
                    <Text style={{ color: C.link, fontSize: 15, fontWeight: '700' }}>{t(L, 'change')}</Text>
                  </Pressable>
                </View>
                {langOpen && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {LOCALES.map((code) => (
                      <Pill key={code} small active={L === code} onPress={() => setSettings((s) => ({ ...s, locale: code }))} styles={styles}>
                        {LANGUAGE_NAMES[code]}
                      </Pill>
                    ))}
                  </View>
                )}
              </View>

              <View style={{ flex: 1, minHeight: 24 }} />
              {Dots}
              <Primary label={t(L, 'onbAddFirst')} onPress={() => choose('add')} />
              <Secondary label={t(L, 'onbImport')} onPress={() => choose('import')} C={C} />
            </>
          ) : (
            <>
              <Icon name="notifications-outline" C={C} />
              <Text style={{ color: C.text, fontSize: 28, fontWeight: '700', textAlign: 'center', marginTop: 32, marginBottom: 12 }} accessibilityRole="header">
                {t(L, 'onbNotifTitle')}
              </Text>
              <Text style={{ color: C.textDim, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{t(L, 'onbNotifText')}</Text>
              <View style={{ marginTop: 28, gap: 12 }}>
                <Bullet title={t(L, 'onbNotifDay')} sub={t(L, 'onbNotifDaySub', { time })} C={C} />
                <Bullet title={t(L, 'onbNotifWeek')} sub={t(L, 'onbNotifWeekSub')} C={C} />
              </View>
              <Text style={{ color: C.textMuted, fontSize: 13, textAlign: 'center', marginTop: 20 }}>{t(L, 'onbNotifFoot')}</Text>
              <View style={{ flex: 1, minHeight: 24 }} />
              {Dots}
              <Primary
                label={t(L, 'onbNotifOn')}
                onPress={async () => {
                  await requestPermission();
                  onFinish(next);
                }}
              />
              <Secondary label={t(L, 'notNow')} onPress={() => onFinish(next)} C={C} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
