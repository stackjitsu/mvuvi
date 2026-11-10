import type { ButtonHTMLAttributes } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "quiet"
  | "ghost"
  | "danger"
  | "destructive"
  | "link";
export type ButtonSize =
  "regular" | "default" | "compact" | "sm" | "icon-sm" | "lg" | "icon";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const baseClasses =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-[background-color,border-color,box-shadow,color] motion-safe:duration-150 motion-safe:ease-out motion-reduce:transform-none motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const buttonVariants = cva(baseClasses, {
  variants: {
    variant: {
      primary:
        "border border-transparent bg-brand text-on-brand hover:bg-brand-strong active:bg-brand-strong",
      // shadcn-style alias mapped to the coastal primary
      default:
        "border border-transparent bg-brand text-on-brand hover:bg-brand-strong active:bg-brand-strong",
      secondary:
        "border border-border bg-surface text-ink hover:border-brand hover:bg-surface-muted active:bg-brand-soft",
      outline:
        "border border-border bg-surface text-ink hover:border-brand hover:bg-surface-muted active:bg-brand-soft",
      quiet:
        "border border-transparent bg-transparent text-brand-strong hover:bg-brand-soft active:bg-seafoam",
      ghost:
        "border border-transparent bg-transparent text-brand-strong hover:bg-brand-soft active:bg-seafoam",
      danger:
        "border border-transparent bg-danger text-on-brand hover:brightness-95 active:brightness-90",
      destructive:
        "border border-transparent bg-danger text-on-brand hover:brightness-95 active:brightness-90",
      link: "bg-transparent text-brand-strong underline-offset-4 hover:underline",
    },
    size: {
      // touch-first floors preserved from the legacy UI kit
      regular: "min-h-12 px-5 py-3 text-base",
      default: "min-h-12 px-5 py-3 text-base",
      compact: "min-h-11 px-4 py-2 text-sm",
      sm: "min-h-8 gap-1.5 rounded-lg px-3 py-1.5 text-xs",
      "icon-sm":
        "min-h-8 min-w-8 gap-1.5 rounded-lg p-1.5 [&_svg:not([class*='size-'])]:size-3.5",
      lg: "min-h-14 px-6 py-3.5 text-base",
      icon: "min-h-11 min-w-11 p-2",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "regular",
  },
} as const);

export function buttonClassName(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "regular",
  className = "",
) {
  return cn(buttonVariants({ variant, size, className }));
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
      data-slot="button"
      className={buttonClassName(variant, size, className)}
      type={type}
      {...props}
    />
  );
}
