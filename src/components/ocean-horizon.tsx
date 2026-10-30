export function OceanHorizon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      preserveAspectRatio="none"
      viewBox="0 0 1200 360"
    >
      <path
        className="ocean-current ocean-current--far"
        d="M0 270c115-34 218-34 333 0s218 34 333 0 218-34 334 0 116 34 200 11v79H0z"
        fill="var(--color-seafoam)"
        opacity=".18"
      />
      <path
        className="ocean-current ocean-current--middle"
        d="M0 305c130-28 255-28 385 0s255 28 385 0 255-28 430 4v51H0z"
        fill="var(--color-brand)"
        opacity=".28"
      />
      <path
        className="ocean-current ocean-current--near"
        d="M0 334c125-18 250-18 375 0s250 18 375 0 250-18 450 8v18H0z"
        fill="var(--color-brand-soft)"
        opacity=".58"
      />
    </svg>
  );
}
