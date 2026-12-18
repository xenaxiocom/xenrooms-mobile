import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createTranslator, pickLocale, type RoomsLocale, RoomsI18nProvider, RoomsThemeProvider, roomsApi, roomsTheme } from '@xenaxio/rooms-native';
import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import de from './locales/de.json';
import en from './locales/en.json';
import ru from './locales/ru.json';
import uk from './locales/uk.json';
import { clientOf, useCompanies, watchCounts } from './src/companies';
import type { Stack } from './src/navigation';
import { badgeTotal } from './src/notify';
import { onNotificationTap, setBadge } from './src/push';
import { Home } from './src/screens/Home';
import { SignInScreen } from './src/screens/SignIn';

/** Language and light/dark as the person chose them on the platform (rule 10), else the device's. */
function usePreferences(origin: string | undefined, token: string | undefined) {
  const [prefs, setPrefs] = useState<{ theme: string | null; locale: string | null }>({ theme: null, locale: null });
  useEffect(() => {
    if (!origin || !token) return;
    let cancelled = false;
    void roomsApi<{ settings: Record<string, unknown> | null }>({ origin, token }, '/settings')
      .then((r) => {
        if (cancelled) return;
        const s = r.settings ?? {};
        setPrefs({ theme: typeof s.theme === 'string' ? s.theme : null, locale: typeof s.locale === 'string' ? s.locale : null });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [origin, token]);
  return prefs;
}

export default function App() {
  const { loaded, accounts, activeId, counts, load, open } = useCompanies();
  const account = accounts.find((a) => a.userId === activeId) ?? accounts[0];
  const prefs = usePreferences(account?.origin, account?.token);
  const system = useColorScheme();
  const dark = prefs.theme === 'dark' || (prefs.theme !== 'light' && system === 'dark');
  const locale: RoomsLocale = pickLocale([prefs.locale, ...getLocales().map((l) => l.languageTag)]);
  const t = useMemo(() => createTranslator(locale, { de, en, ru, uk }), [locale]);
  const theme = useMemo(() => roomsTheme(dark, { color: account?.portal?.color, text: account?.portal?.colorText }), [dark, account?.portal?.color, account?.portal?.colorText]);
  const nav = useNavigationContainerRef<Stack>();

  useEffect(() => {
    void load();
    return watchCounts();
  }, [load]);

  // A tapped notification opens its company and room.
  useEffect(
    () =>
      onNotificationTap(async (target) => {
        if (target.account) await open(target.account);
        const go = () => (nav.isReady() ? nav.navigate('Room', { roomId: target.roomId }) : setTimeout(go, 200));
        go();
      }),
    [nav, open],
  );

  // The app icon: the open company's mentions and direct messages plus the others'.
  const [activeCount, setActiveCount] = useState(0);
  useEffect(() => {
    if (!account) return undefined;
    const client = clientOf(account);
    const update = () => {
      const rooms = [...client.rooms.values()].filter((r) => r.membership === 'join');
      setActiveCount(rooms.reduce((n, r) => n + (r.kind === 'dm' ? r.notifications : r.highlights), 0));
    };
    update();
    return client.subscribe(update);
  }, [account]);
  useEffect(() => setBadge(badgeTotal(activeCount, counts)), [activeCount, counts]);

  const navTheme = {
    ...(dark ? DarkTheme : DefaultTheme),
    colors: { ...(dark ? DarkTheme : DefaultTheme).colors, primary: theme.primary, background: theme.background, card: theme.card, text: theme.foreground, border: theme.border, notification: theme.destructive },
  };

  return (
    <SafeAreaProvider>
      <RoomsThemeProvider theme={theme}>
        <RoomsI18nProvider locale={locale} t={t}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          {!loaded ? null : !account ? (
            <SignInScreen />
          ) : (
            <NavigationContainer ref={nav} theme={navTheme}>
              {/* A new stack per company: its rooms, not the last company's. */}
              <Home key={account.userId} account={account} />
            </NavigationContainer>
          )}
        </RoomsI18nProvider>
      </RoomsThemeProvider>
    </SafeAreaProvider>
  );
}
