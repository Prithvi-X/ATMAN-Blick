export function BinduMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="21.5" stroke="currentColor" strokeOpacity="0.28" />
      <path
        d="M24 2.5C35.2 2.5 44.3 10.8 45.4 22"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="14" stroke="currentColor" strokeOpacity="0.55" />
      <path
        d="M24 45.5C12.8 45.5 3.7 37.2 2.6 26"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="4" fill="currentColor" />
    </svg>
  );
}
