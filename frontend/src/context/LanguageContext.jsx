import { createContext, useContext, useState } from 'react';
import { getLanguageMeta } from '../utils/languages';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('en');
  const languageMeta = getLanguageMeta(language);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, languageMeta }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguageContext() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguageContext must be used inside LanguageProvider');
  }
  return ctx;
}
