"use client";

import { useEffect, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { DEFAULT_LOCALE, directionFor } from "./locales";
import { useT } from "./use-t";
import { detectLocale, i18n, setLocale } from "./config";

// Menus, sliders and tabs read their direction from here, not from the DOM.
function Direction({ children }: Readonly<{ children: ReactNode }>) {
  const { locale } = useT();
  return <DirectionProvider direction={directionFor(locale)}>{children}</DirectionProvider>;
}

export function I18nProvider({ children }: Readonly<{ children: ReactNode }>) {
  useEffect(() => {
    const code = detectLocale();
    if (code !== DEFAULT_LOCALE) void setLocale(code);
  }, []);
  return <I18nextProvider i18n={i18n}>
      <Direction>{children}</Direction>
    </I18nextProvider>;
}
