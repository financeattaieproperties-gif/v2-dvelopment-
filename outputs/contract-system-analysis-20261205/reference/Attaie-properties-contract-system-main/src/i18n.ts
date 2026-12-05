import { dari } from './locales/dari';
import { en } from './locales/en';

type Language = 'dari' | 'en';

export const translations = {
  dari,
  en,
};

export const useTranslation = (lang: Language) => {
  const t = (key: string, variables?: Record<string, string | number>) => {
    let str = translations[lang][key] || key;
    if (variables) {
      Object.keys(variables).forEach((varName) => {
        str = str.replace(new RegExp(`\\$\\{${varName}\\}`, 'g'), String(variables[varName]));
      });
    }
    return str;
  };
  return { t };
};
