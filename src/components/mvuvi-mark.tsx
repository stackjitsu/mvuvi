import type { SVGProps } from "react";

export function MvuviMark({
  size = 32,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 32 32"
      width={size}
      {...props}
    >
      <path
        d="M5 9.5c3.4-2.2 6.6-2.2 10 0s6.6 2.2 10 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      <path
        d="M5 15.5c3.4-2.2 6.6-2.2 10 0s6.6 2.2 10 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      <path
        d="M5 21.5c3.4-2.2 6.6-2.2 10 0s6.6 2.2 10 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      <circle cx="16" cy="25.5" fill="currentColor" r="1.6" />
    </svg>
  );
}

export type MvuviIconName =
  | "close"
  | "menu"
  | "reports"
  | "offline"
  | "plus"
  | "shield"
  | "observation"
  | "catch"
  | "arrow";

export function MvuviIcon({
  name,
  size = 20,
  ...props
}: SVGProps<SVGSVGElement> & { name: MvuviIconName; size?: number }) {
  const paths: Record<MvuviIconName, string> = {
    close: "M6 6l12 12M18 6L6 18",
    menu: "M3 6h18M3 12h18M3 18h18",
    reports: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
    offline:
      "M5 5l14 14M9.5 9.5A6 6 0 0 0 6 12m10.5-2.5A6 6 0 0 1 18 12M12 18v.01",
    plus: "M12 5v14M5 12h14",
    shield:
      "M12 3l7 3v5c0 4.5-2.9 7.5-7 9-4.1-1.5-7-4.5-7-9V6l7-3zM9 12l2 2 4-4",
    observation:
      "M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    catch:
      "M3 12c3-4.5 7-6.5 11-6.5 3.5 0 6 2 7 4.5-1 2.5-3.5 4.5-7 4.5-4 0-8-2-11-6.5zM16 9.5h.01M6 8l-2-2M6 16l-2 2",
    arrow: "M4 12h15m-6-6 6 6-6 6",
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      {...props}
    >
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
