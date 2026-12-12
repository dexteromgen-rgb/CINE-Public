import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { I18nManager, Platform, StyleSheet, View } from 'react-native';

import {
  ar,
  collectionDescriptionsAr,
  en,
  genreDescriptionsAr,
  genreNamesAr,
  type TranslationKey,
} from './translations';

export type Language = 'en' | 'ar';

const STORAGE_KEY = 'cine.language';

type LanguageContextValue = {
  language: Language;
  isRTL: boolean;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  /** Display name for a genre given its English name or slug. */
  genreName: (nameOrSlug: string) => string;
  genreDescription: (slug: string, fallback: string) => string;
  collectionDescription: (id: string, fallback: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const styles = StyleSheet.create({
  container: { flex: 1 },
});

function deviceLanguage(): Language {
  const code = Localization.getLocales()[0]?.languageCode;
  return code === 'ar' ? 'ar' : 'en';
}

function applyDirection(language: Language) {
  if (Platform.OS === 'web') return;
  const rtl = language === 'ar';
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL !== rtl) {
    // Native layout direction is read at startup; forcing it now makes the
    // next launch match. The live direction style below flips the current
    // session immediately, so no reload is needed to use the app.
    I18nManager.forceRTL(rtl);
  }
}

/**
 * Language state for the whole app. First launch follows the device
 * language (Arabic device gets Arabic, otherwise English); a manual
 * choice in Settings is persisted and always wins afterwards.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => deviceLanguage());

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === 'ar' || stored === 'en')) {
          setLanguageState(stored);
          applyDirection(stored);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    applyDirection(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = language === 'ar' ? ar : en;
    const t = (key: TranslationKey, params?: Record<string, string | number>) => {
      let text: string = dict[key] ?? en[key] ?? key;
      if (params) {
        for (const [name, replacement] of Object.entries(params)) {
          text = text.replace(`{${name}}`, String(replacement));
        }
      }
      return text;
    };
    return {
      language,
      isRTL: language === 'ar',
      setLanguage,
      t,
      genreName: (nameOrSlug: string) => {
        const slug = nameOrSlug.toLowerCase().replace(/\s+/g, '-');
        if (language === 'ar') {
          return genreNamesAr[slug] ?? nameOrSlug;
        }
        if (slug in genreNamesAr) {
          return slug
            .split('-')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
        }
        return nameOrSlug;
      },
      genreDescription: (slug: string, fallback: string) =>
        language === 'ar' ? (genreDescriptionsAr[slug] ?? fallback) : fallback,
      collectionDescription: (id: string, fallback: string) =>
        language === 'ar' ? (collectionDescriptionsAr[id] ?? fallback) : fallback,
    };
  }, [language, setLanguage]);

  // React-native-web rejects `direction` in styles, so web gets the `dir`
  // prop instead; native keeps the direction style.
  const direction = value.isRTL ? ('rtl' as const) : ('ltr' as const);
  const webDir = Platform.OS === 'web' ? { dir: direction } : {};
  const directionStyle = Platform.OS === 'web' ? null : { direction };

  return (
    <LanguageContext.Provider value={value}>
      <View {...webDir} style={[styles.container, directionStyle]}>
        {children}
      </View>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
