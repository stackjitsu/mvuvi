import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "regular" | "compact" | "icon";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-brand text-white shadow-sm hover:bg-brand-strong active:bg-brand-strong",
  secondary:
    "border border-border bg-surface text-ink hover:border-brand hover:bg-surface-muted active:bg-brand-soft",
  quiet:
    "border border-transparent bg-transparent text-brand-strong hover:bg-brand-soft active:bg-seafoam",
  danger:
    "border border-transparent bg-danger text-white shadow-sm hover:brightness-95 active:brightness-90",
};

const sizeClasses: Record<ButtonSize, string> = {
  regular: "min-h-12 px-5 py-3 text-base",
  compact: "min-h-11 px-4 py-2 text-sm",
  icon: "min-h-11 min-w-11 p-2",
};

export function buttonClassName(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "regular",
  className = "",
) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    "disabled:cursor-not-allowed disabled:opacity-60",
    "motion-safe:transition-[background-color,border-color,box-shadow,transform] motion-safe:duration-150 motion-safe:ease-out motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]",
    "motion-reduce:transform-none motion-reduce:transition-none",
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  className,
  size = "regular",
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClassName(variant, size, className)}
      type={type}
      {...props}
    />
  );
}
