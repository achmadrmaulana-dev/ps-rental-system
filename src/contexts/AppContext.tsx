import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { AppLanguage, ViewMode, AppTheme, ActivePage } from '../types';
import { t } from '../i18n';

interface AppContextType {
  lang: AppLanguage;
  setLang: (l: AppLanguage) => void;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
  activePage: ActivePage;
  setActivePage: (p: ActivePage) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
  tr: (path: string) => string;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(
    () => (localStorage.getItem('ps_lang') as AppLanguage) || 'id'
  );
  const [viewMode, setViewModeState] = useState<ViewMode>(
    () => (localStorage.getItem('ps_viewmode') as ViewMode) || 'web'
  );
  const [theme, setThemeState] = useState<AppTheme>(
    () => (localStorage.getItem('ps_theme') as AppTheme) || 'light'
  );
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  function setLang(l: AppLanguage) {
    setLangState(l);
    localStorage.setItem('ps_lang', l);
  }

  function setViewMode(m: ViewMode) {
    setViewModeState(m);
    localStorage.setItem('ps_viewmode', m);
  }

  function setTheme(th: AppTheme) {
    setThemeState(th);
    localStorage.setItem('ps_theme', th);
  }

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  function tr(path: string) {
    return t(lang, path);
  }

  return (
    <AppContext.Provider value={{
      lang, setLang,
      viewMode, setViewMode,
      theme, setTheme,
      activePage, setActivePage,
      sidebarOpen, setSidebarOpen,
      tr,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
