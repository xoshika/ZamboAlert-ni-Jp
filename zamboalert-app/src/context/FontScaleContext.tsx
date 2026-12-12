// src/context/FontScaleContext.tsx
//
// Text size chosen in Settings (citizen Settings tab, rescuer Settings from
// the header gear). The choice is kept on this phone (expo-secure-store) and
// works offline. It applies in a signed-in citizen or rescuer session; the
// welcome/login/sign-up screens (no user) always get scale 1.0, so shared
// components can scale unconditionally.
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from './AuthContext';
import { typography } from '../theme/typography';
import {
  DEFAULT_FONT_SCALE_OPTION,
  FONT_SCALE_STORAGE_KEY,
  FontScaleOptionId,
  fontScaleFor,
  parseFontScaleOption,
  scaleTypography,
} from '../theme/fontScale';

type FontScaleContextValue = {
  /** The saved choice (shown in Settings even when it does not apply). */
  option: FontScaleOptionId;
  /** Effective multiplier: the choice in a citizen or rescuer session, otherwise 1. */
  scale: number;
  setOption: (option: FontScaleOptionId) => void;
};

const FontScaleContext = createContext<FontScaleContextValue>({
  option: DEFAULT_FONT_SCALE_OPTION,
  scale: 1,
  setOption: () => {},
});

export function FontScaleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [option, setOptionState] = useState<FontScaleOptionId>(DEFAULT_FONT_SCALE_OPTION);
  // A choice made before the saved value finishes loading wins over it.
  const chosen = useRef(false);

  useEffect(() => {
    let alive = true;
    SecureStore.getItemAsync(FONT_SCALE_STORAGE_KEY)
      .then((raw) => {
        if (alive && !chosen.current) setOptionState(parseFontScaleOption(raw));
      })
      .catch((error) => console.warn('Could not read the text size setting', error));
    return () => {
      alive = false;
    };
  }, []);

  const setOption = useCallback((next: FontScaleOptionId) => {
    const id = parseFontScaleOption(next);
    chosen.current = true;
    setOptionState(id);
    SecureStore.setItemAsync(FONT_SCALE_STORAGE_KEY, id).catch((error) =>
      console.warn('Could not save the text size setting', error),
    );
  }, []);

  const scale = user?.role === 'citizen' || user?.role === 'rescuer' ? fontScaleFor(option) : 1;

  const value = useMemo(() => ({ option, scale, setOption }), [option, scale, setOption]);
  return <FontScaleContext.Provider value={value}>{children}</FontScaleContext.Provider>;
}

export function useFontScale() {
  return useContext(FontScaleContext);
}

/** The shared typography tokens at the current scale. */
export function useScaledTypography() {
  const { scale } = useFontScale();
  return useMemo(() => scaleTypography(typography, scale), [scale]);
}
