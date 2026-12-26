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
    <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
      <span aria-hidden="true">Lang</span>
      <span className="sr-only">Language</span>
      <span className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value as LanguageCode)}
          disabled={disabled}
          className="appearance-none rounded-[2px] border border-line bg-paper/[0.03] py-1.5 pl-2.5 pr-7 text-[10px] uppercase tracking-[0.14em] text-paper outline-none transition hover:border-saffron/40 focus:border-saffron/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {LANGUAGES.map((language) => (
            <option
              key={language.code}
              value={language.code}
              className="bg-[#0c0c0a] text-paper"
            >
              {language.nativeName} · {language.englishName}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-faint"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}
