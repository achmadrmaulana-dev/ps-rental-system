import id from './id';
import en from './en';
import type { AppLanguage } from '../types';

const translations = { id, en };

export function t(lang: AppLanguage, path: string): string {
  const keys = path.split('.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let val: any = translations[lang];
  for (const k of keys) {
    if (val == null) return path;
    val = val[k];
  }
  return typeof val === 'string' ? val : path;
}

export { id, en };
export default translations;
