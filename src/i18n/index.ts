import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

import en from './en.json';
import hi from './hi.json';
import { config } from '../constants/config';

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
} as const;

export type AppLanguage = keyof typeof resources;

/** Best-effort detection of the device language, defaulting to English. */
const getDeviceLanguage = (): AppLanguage => {
  try {
    const locale =
      Platform.OS === 'ios'
        ? NativeModules.SettingsManager?.settings?.AppleLocale ||
          NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
        : NativeModules.I18nManager?.localeIdentifier;
    if (typeof locale === 'string' && locale.toLowerCase().startsWith('hi')) {
      return 'hi';
    }
  } catch {
    // ignore and fall through to default
  }
  return 'en';
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  compatibilityJSON: 'v4',
  interpolation: { escapeValue: false },
  returnNull: false,
});

/** Loads the persisted language (or device default) once at startup. */
export const initLanguage = async (): Promise<void> => {
  try {
    const saved = (await AsyncStorage.getItem(
      config.STORAGE_KEYS.LANGUAGE,
    )) as AppLanguage | null;
    const lang = saved ?? getDeviceLanguage();
    if (lang !== i18n.language) {
      await i18n.changeLanguage(lang);
    }
  } catch {
    // keep default language
  }
};

/** Switches language and persists the choice. */
export const setLanguage = async (lang: AppLanguage): Promise<void> => {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(config.STORAGE_KEYS.LANGUAGE, lang);
  } catch {
    // non-fatal
  }
};

export default i18n;
