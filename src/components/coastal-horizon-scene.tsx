/**
 * Mvuvi coastal brand illustration.
 *
 * A layered vector scene: warm cream sky, low sun, dhow silhouettes on a
 * deep-green sea. All colours reference the coastal theme tokens, and the
 * water bands reuse the shared `.ocean-current` drift animation. Pure SVG,
 * so it stays crisp at any size and costs no runtime JS.
 */
export function CoastalHorizonScene({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      preserveAspectRatio="xMidYMax slice"
      viewBox="0 0 1440 480"
    >
      <defs>
        <linearGradient id="mvuvi-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-canvas)" />
          <stop offset=".55" stopColor="var(--color-sand)" />
          <stop offset="1" stopColor="var(--color-water-light)" />
        </linearGradient>
        <linearGradient id="mvuvi-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-coast)" />
          <stop offset="1" stopColor="var(--color-sand)" />
        </linearGradient>
        <linearGradient id="mvuvi-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-water)" />
          <stop offset="1" stopColor="var(--color-ocean-deep)" />
        </linearGradient>
        <radialGradient id="mvuvi-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="var(--color-coast)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--color-coast)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sky */}
      <rect width="1440" height="300" fill="url(#mvuvi-sky)" />
      {/* sun halo + disc */}
      <circle cx="1060" cy="218" r="150" fill="url(#mvuvi-glow)" />
      <circle cx="1060" cy="218" r="52" fill="url(#mvuvi-sun)" />

      {/* gulls */}
      <g
        fill="none"
        stroke="var(--color-ocean-deep)"
        strokeOpacity=".35"
        strokeLinecap="round"
        strokeWidth="4"
      >
        <path d="M330 96q14-12 28 0q14-12 28 0" />
        <path d="M420 132q10-9 20 0q10-9 20 0" />
        <path d="M262 156q8-7 16 0q8-7 16 0" />
      </g>

      {/* far dhows */}
      <g fill="var(--color-ocean-deep)" fillOpacity=".38">
        <g transform="translate(700 268)">
          <path d="M0 34h64l-14 12H10z" />
          <path d="M22 30 40 -2 46 28z" />
          <path d="M48 30 54 4l8 22z" fillOpacity=".8" />
        </g>
        <g transform="translate(596 282) scale(.7)">
          <path d="M0 34h56l-12 11H8z" />
          <path d="M20 30 32 2l8 24z" />
        </g>
      </g>

      {/* headland */}
      <path
        d="M1440 258c-64 6-108 22-148 42h148z"
        fill="var(--color-ocean-deep)"
        fillOpacity=".55"
      />

      {/* sea */}
      <rect y="296" width="1440" height="184" fill="url(#mvuvi-sea)" />

      {/* sun reflection */}
      <g fill="var(--color-coast)" opacity=".35">
        <ellipse cx="1060" cy="322" rx="70" ry="5" />
        <ellipse cx="1052" cy="342" rx="46" ry="4" />
        <ellipse cx="1064" cy="358" rx="56" ry="4" />
      </g>

      {/* currents (animated via shared keyframes) */}
      <path
        className="ocean-current ocean-current--far"
        d="M0 306c150-22 300-22 450 0s300 22 450 0 300-22 540 6h-1440z"
        fill="var(--color-water-light)"
        opacity=".30"
      />
      <path
        className="ocean-current ocean-current--middle"
        d="M0 348c180-20 360-20 540 0s360 20 540 0 270-18 360 8v124H0z"
        fill="var(--color-water)"
        opacity=".35"
      />
      <path
        className="ocean-current ocean-current--near"
        d="M0 402c210-16 420-16 630 0s420 16 630 0 180-14 360 12v66H0z"
        fill="var(--color-brand)"
        opacity=".38"
      />

      {/* near dhow (hero subject) */}
      <g transform="translate(150 236)">
        <path
          d="M0 74c4 22 30 30 62 30h340c34 0 56-12 62-30l-10-6c-6 16-24 24-52 24H64c-28 0-48-4-54-18z"
          fill="var(--color-ocean-deep)"
        />
        <path
          d="M238 68c4-54 14-96 30-124l10 4c-12 30-20 70-22 118z"
          fill="var(--color-ocean-deep)"
        />
        <path
          d="M249 -18c44 8 96 40 112 84l-96 4z"
          fill="var(--color-canvas)"
        />
        <path
          d="M241 -14C204 22 178 60 170 92l84-2z"
          fill="var(--color-sand)"
        />
        <path
          d="M158 96h276l-10 8H170z"
          fill="var(--color-ocean-deep)"
          fillOpacity=".85"
        />
        {/* flag */}
        <path d="M284-58l20 8-20 8z" fill="var(--color-reef)" />
        <path d="M282 70h24" stroke="var(--color-ocean-deep)" strokeWidth="3" />
      </g>
    </svg>
  );
}
