import type { ReactNode } from "react";
import {
  CircleCheck,
  CircleDashed,
  Clock3,
  Undo2,
  type LucideIcon,
} from "lucide-react";

// The one bold element in the interface: an official record number painted
// like a boat registration plate. People read it out and quote it.
export function RecordPlate({
  number,
  label,
  size = "md",
}: {
  number: string;
  /** Spoken name, e.g. "Landing number". */
  label: string;
  size?: "sm" | "md" | "lg";
}) {
  const text =
    size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl";
  return (
    <span
      aria-label={`${label} ${number}`}
      className="inline-flex flex-col rounded-md bg-plate px-2.5 py-1 text-plate-ink"
    >
      <span aria-hidden="true" className="text-[0.75rem] font-medium leading-4">
        {label}
      </span>
      <span
        aria-hidden="true"
        className={`font-plate ${text} font-bold leading-none tracking-wide tabular-nums`}
      >
        {number}
      </span>
    </span>
  );
}

// Labelled values: a small label above a large value, so a card can be read
// without knowing the system.
export function FieldList({
  children,
  columns = 2,
}: {
  children: ReactNode;
  columns?: 1 | 2 | 3;
}) {
  const grid =
    columns === 1
      ? "grid-cols-1"
      : columns === 3
        ? "grid-cols-2 sm:grid-cols-3"
        : "grid-cols-2";
  return <dl className={`grid ${grid} gap-x-4 gap-y-3`}>{children}</dl>;
}

export function Field({
  label,
  children,
  wide = false,
  muted = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  /** Use for "not recorded" values so they are visibly different. */
  muted?: boolean;
}) {
  return (
    <div className={`min-w-0 ${wide ? "col-span-full" : ""}`}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd
        className={`mt-0.5 break-words text-base ${muted ? "text-ink-muted" : "font-medium text-ink"}`}
      >
        {children}
      </dd>
    </div>
  );
}

// Big number for weights and counts, in the plate face.
export function Quantity({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className="font-plate text-2xl font-bold tabular-nums leading-none">
        {value}
      </span>{" "}
      <span className="text-sm text-ink-muted">{unit}</span>
    </span>
  );
}

export type StatusTone = "done" | "waiting" | "returned" | "none";

const toneStyle: Record<StatusTone, { icon: LucideIcon; className: string }> = {
  done: { icon: CircleCheck, className: "bg-brand-soft text-brand-strong" },
  waiting: { icon: Clock3, className: "bg-waiting-soft text-waiting" },
  returned: { icon: Undo2, className: "bg-danger-soft text-danger" },
  none: { icon: CircleDashed, className: "bg-surface-muted text-ink-muted" },
};

// Status as words plus an icon, never colour alone.
export function StatusLine({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  const { icon: Icon, className } = toneStyle[tone];
  return (
    <p
      className={`inline-flex items-start gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium ${className}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
