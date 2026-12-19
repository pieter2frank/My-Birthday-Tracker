// 1.4.0 "Pro 2.0": what Pro contains, shown before the native RevenueCat paywall.
// Overlay View (not a <Modal>), so the paywall can open on top of it (see CLAUDE.md).
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FREE_LIMIT } from './constants';
import { t } from './i18n';
import type { ThemeColors } from './theme';
import type { Locale } from './types';
import { ACCENT, ON_ACCENT } from './ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const FEATURES: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'people-outline', title: 'proFeatUnlimited', sub: 'proFeatUnlimitedSub' },
  { icon: 'alarm-outline', title: 'proFeatEarly', sub: 'proFeatEarlySub' },
  { icon: 'person-add-outline', title: 'proFeatContacts', sub: 'proFeatContactsSub' },
  { icon: 'cloud-done-outline', title: 'proFeatBackup', sub: 'proFeatBackupSub' },
  { icon: 'chatbubbles-outline', title: 'proFeatTemplates', sub: 'proFeatTemplatesSub' },
];

export function ProInfo({
  L,
  C,
  isPro,
  restoring,
  onClose,
  onBuy,
  onRestore,
}: {
  L: Locale;
  C: ThemeColors;
  isPro: boolean;
  restoring: boolean;
  onClose: () => void;
  onBuy: () => void;
  onRestore: () => void;
}) {
  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(150)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right', 'bottom']}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 8, paddingTop: 4 }}>
          <Pressable onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t(L, 'close')}>
            <Ionicons name="close" size={26} color={C.textDim} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 18 }}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.pillActiveBg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="gift-outline" size={42} color={ACCENT} />
            </View>
            <Text style={{ color: C.text, fontSize: 26, fontWeight: '800', textAlign: 'center' }} accessibilityRole="header">{t(L, 'proInfoTitle')}</Text>
            <Text style={{ color: C.textDim, fontSize: 15, textAlign: 'center' }}>{t(L, 'proInfoSub')}</Text>
          </View>

          <View style={{ gap: 14 }}>
            {FEATURES.map((f) => (
              <View key={f.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.cardBg, borderWidth: 1, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={f.icon} size={22} color={ACCENT} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>{t(L, f.title as any)}</Text>
                  <Text style={{ color: C.textMuted, fontSize: 13, marginTop: 2 }}>{t(L, f.sub as any, { limit: FREE_LIMIT })}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={{ color: C.textMuted, fontSize: 13, textAlign: 'center' }}>{t(L, 'proInfoFree')}</Text>
        </ScrollView>

        <View style={{ paddingHorizontal: 24, paddingBottom: 12, gap: 6 }}>
          {isPro ? (
            <Text style={{ color: C.link, fontSize: 16, fontWeight: '700', textAlign: 'center', paddingVertical: 14 }}>{t(L, 'proActive')} ✓</Text>
          ) : (
            <>
              <Pressable
                onPress={onBuy}
                style={({ pressed }) => ({ height: 54, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
                accessibilityRole="button"
              >
                <Text style={{ color: ON_ACCENT, fontSize: 17, fontWeight: '700' }}>{t(L, 'proInfoCta')}</Text>
              </Pressable>
              <Text style={{ color: C.textMuted, fontSize: 12, textAlign: 'center' }}>{t(L, 'proInfoLifetime')}</Text>
            </>
          )}
          <Pressable onPress={onRestore} disabled={restoring} style={{ height: 44, alignItems: 'center', justifyContent: 'center', opacity: restoring ? 0.5 : 1 }} accessibilityRole="button">
            <Text style={{ color: C.textDim, fontSize: 14 }}>{t(L, 'restorePurchases')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}
