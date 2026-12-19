// 1.4.0 (Pro): pick which birthdays from Contacts to add. Overlay View (not a <Modal>).
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, BackHandler, FlatList, Linking, Pressable, Text, View } from 'react-native';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type ContactCandidate, type LoadResult, isAlreadyAdded, loadContactCandidates } from './contacts';
import { t } from './i18n';
import type { ThemeColors } from './theme';
import type { Locale, Person } from './types';
import { ACCENT, Avatar, ON_ACCENT } from './ui';
import { formatDMShort } from './utils';

export function ContactsImport({
  people,
  L,
  C,
  onClose,
  onImport,
}: {
  people: Person[];
  L: Locale;
  C: ThemeColors;
  onClose: () => void;
  onImport: (picked: ContactCandidate[]) => void;
}) {
  const [state, setState] = React.useState<LoadResult | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    let alive = true;
    loadContactCandidates().then((r) => {
      if (!alive) return;
      setState(r);
      if (r.status === 'ok') setSelected(new Set(r.candidates.filter((c) => !isAlreadyAdded(c, people)).map((c) => c.key)));
    });
    return () => { alive = false; };
    // load once when opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const candidates = state?.status === 'ok' ? state.candidates : [];
  const fresh = candidates.filter((c) => !isAlreadyAdded(c, people));
  const toggle = (key: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key); else n.add(key);
      return n;
    });
  const allSelected = fresh.length > 0 && fresh.every((c) => selected.has(c.key));

  return (
    <Animated.View
      entering={SlideInRight.duration(220)}
      exiting={SlideOutRight.duration(180)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right', 'bottom']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 4 }}>
          <Pressable onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t(L, 'back')}>
            <Ionicons name="chevron-back" size={26} color={C.link} />
          </Pressable>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '700', flex: 1 }} accessibilityRole="header">{t(L, 'contactsTitle')}</Text>
          {fresh.length > 0 && (
            <Pressable
              onPress={() => setSelected(allSelected ? new Set() : new Set(fresh.map((c) => c.key)))}
              style={{ paddingHorizontal: 12, paddingVertical: 10 }}
              accessibilityRole="button"
            >
              <Text style={{ color: C.link, fontSize: 15, fontWeight: '600' }}>{allSelected ? t(L, 'contactsSelectNone') : t(L, 'contactsSelectAll')}</Text>
            </Pressable>
          )}
        </View>

        {!state && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={ACCENT} />
          </View>
        )}
        {state?.status === 'denied' && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
            <Text style={{ color: C.textDim, fontSize: 15, textAlign: 'center' }}>{t(L, 'contactsDenied')}</Text>
            <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button">
              <Text style={{ color: C.link, fontSize: 16, fontWeight: '600' }}>{t(L, 'openPhoneSettings')}</Text>
            </Pressable>
          </View>
        )}
        {state?.status === 'error' && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
            <Text style={{ color: C.textDim, fontSize: 15, textAlign: 'center' }}>{t(L, 'contactsError')}</Text>
          </View>
        )}
        {state?.status === 'ok' && (
          <FlatList
            data={candidates}
            keyExtractor={(c) => c.key}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
            ListHeaderComponent={
              <Text style={{ color: C.textMuted, fontSize: 13, marginVertical: 8 }}>
                {candidates.length === 0 ? t(L, 'contactsNone') : t(L, 'contactsFound', { count: candidates.length })}
              </Text>
            }
            renderItem={({ item }) => {
              const added = isAlreadyAdded(item, people);
              const on = selected.has(item.key);
              return (
                <Pressable
                  onPress={() => !added && toggle(item.key)}
                  disabled={added}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 6, borderRadius: 14, borderWidth: 1, borderColor: on ? C.pillActiveBorder : C.cardBorder, backgroundColor: on ? C.pillActiveBg : C.cardBg, opacity: added ? 0.5 : 1 }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on || added, disabled: added }}
                >
                  <Avatar name={item.name} id={item.contactId} size={36} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{item.name}</Text>
                    <Text style={{ color: C.textMuted, fontSize: 12 }}>
                      {t(L, item.type)} · {formatDMShort(item.dateISO, L)}{item.yearUnknown ? '' : ` ${item.dateISO.slice(0, 4)}`}
                      {added ? ` · ${t(L, 'contactsAlready')}` : ''}
                    </Text>
                  </View>
                  <Ionicons name={on || added ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on || added ? ACCENT : C.textMuted} />
                </Pressable>
              );
            }}
          />
        )}

        {state?.status === 'ok' && selected.size > 0 && (
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}>
            <Pressable
              onPress={() => onImport(candidates.filter((c) => selected.has(c.key) && !isAlreadyAdded(c, people)))}
              style={({ pressed }) => ({ height: 54, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
              accessibilityRole="button"
            >
              <Text style={{ color: ON_ACCENT, fontSize: 17, fontWeight: '700' }}>{t(L, 'contactsImportN', { count: selected.size })}</Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </Animated.View>
  );
}
