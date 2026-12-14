"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { CONVERTER_MESSAGES, type ConverterMessages } from "./converter-messages";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Converter UI strings for the current locale (English without a provider). */
export function useConverterMessages(): ConverterMessages {
  return CONVERTER_MESSAGES[useContext(LocaleContext)];
}
