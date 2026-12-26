"use client";

import { LANGUAGES } from "@/lib/languages";
import type { LanguageCode } from "@/lib/types";

export function LanguageSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: LanguageCode;
  onChange: (value: LanguageCode) => void;
  disabled?: boolean;
}) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Language</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as LanguageCode)}
        disabled={disabled}
        className="appearance-none border-b border-hairline bg-transparent py-1 pl-0 pr-5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink outline-none transition hover:border-accent focus:border-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.nativeName} · {language.englishName}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-muted"
      >
        <path
          d="M3 4.5L6 7.5L9 4.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </label>
  );
}
