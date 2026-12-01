import React, { createContext, useContext, useEffect, useState } from 'react';

export interface CookieConsentState {
  essential: true;
  advertising: boolean;
  analytics: boolean;
  responded: boolean;
  updatedAt: string | null;
}

interface CookieConsentContextType {
  consent: CookieConsentState;
  preferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  rejectOptional: () => void;
  savePreferences: (prefs: { advertising: boolean; analytics: boolean }) => void;
}

const STORAGE_KEY = 'gnits_cookie_consent_v1';

const DEFAULT_CONSENT: CookieConsentState = {
  essential: true,
  advertising: false,
  analytics: false,
  responded: false,
  updatedAt: null,
};

const CookieConsentContext = createContext<CookieConsentContextType | undefined>(undefined);

function readStoredConsent(): CookieConsentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw);
    return {
      essential: true,
      advertising: Boolean(parsed?.advertising),
      analytics: Boolean(parsed?.analytics),
      responded: Boolean(parsed?.responded),
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<CookieConsentState>(() => readStoredConsent());
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  const persist = (next: CookieConsentState) => {
    setConsent(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  };

  useEffect(() => {
    // Keep non-personalized ads state synced on Google AdSense global if loaded.
    const w = window as unknown as { adsbygoogle?: { requestNonPersonalizedAds?: number } };
    if (w.adsbygoogle && typeof w.adsbygoogle === 'object') {
      w.adsbygoogle.requestNonPersonalizedAds = consent.advertising ? 0 : 1;
    }
  }, [consent.advertising]);

  const acceptAll = () => {
    persist({
      essential: true,
      advertising: true,
      analytics: true,
      responded: true,
      updatedAt: new Date().toISOString(),
    });
    setPreferencesOpen(false);
  };

  const rejectOptional = () => {
    persist({
      essential: true,
      advertising: false,
      analytics: false,
      responded: true,
      updatedAt: new Date().toISOString(),
    });
    setPreferencesOpen(false);
  };

  const savePreferences = (prefs: { advertising: boolean; analytics: boolean }) => {
    persist({
      essential: true,
      advertising: Boolean(prefs.advertising),
      analytics: Boolean(prefs.analytics),
      responded: true,
      updatedAt: new Date().toISOString(),
    });
    setPreferencesOpen(false);
  };

  return (
    <CookieConsentContext.Provider
      value={{
        consent,
        preferencesOpen,
        openPreferences: () => setPreferencesOpen(true),
        closePreferences: () => setPreferencesOpen(false),
        acceptAll,
        rejectOptional,
        savePreferences,
      }}
    >
      {children}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error('useCookieConsent must be used within CookieConsentProvider');
  }
  return ctx;
}
