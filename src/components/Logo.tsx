export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="StudyReceipt logo">
      <rect x="2" y="2" width="44" height="44" rx="10" fill="#4f46e5" />
      <path
        d="M15 10h18v28l-3-2.2L27 38l-3-2.2L21 38l-3-2.2L15 38z"
        fill="#ffffff"
      />
      <path d="M19 19l3 3 5.5-6" stroke="#4f46e5" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="19" y1="28" x2="29" y2="28" stroke="#c7d2fe" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="19" y1="32" x2="26" y2="32" stroke="#c7d2fe" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
