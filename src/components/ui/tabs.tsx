"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";

// "pills": separate filled buttons. "segmented": one muted track with the
// selected tab raised in white, as in the landing-site design.
export type TabsVariant = "pills" | "segmented";

type TabsContextValue = {
  value: string;
  rootId: string;
  variant: TabsVariant;
  select: (value: string) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

export function Tabs({
  children,
  className = "",
  defaultValue,
  value,
  onValueChange,
  variant = "pills",
}: {
  children: ReactNode;
  className?: string;
  defaultValue: string;
  value?: string;
  onValueChange?: (value: string) => void;
  variant?: TabsVariant;
}) {
  const rootId = useId();
  const [internalValue, setInternalValue] = useState(defaultValue);
  const activeValue = value ?? internalValue;

  function select(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  }

  return (
    <TabsContext.Provider
      value={{ value: activeValue, rootId, variant, select }}
    >
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({
  children,
  className = "",
  "aria-label": ariaLabel,
  ...props
}: HTMLAttributes<HTMLDivElement> & { "aria-label": string }) {
  const context = useTabsContext();
  const base =
    context.variant === "segmented"
      ? "flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1"
      : "grid gap-2";
  return (
    <div
      {...props}
      aria-label={ariaLabel}
      className={`${base} ${className}`}
      role="tablist"
    >
      {children}
    </div>
  );
}

const triggerBase =
  "inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-[background-color,color,border-color,box-shadow] motion-safe:duration-150 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50";

function triggerClassName(variant: TabsVariant, selected: boolean) {
  if (variant === "segmented")
    return `${triggerBase} min-h-10 shrink-0 whitespace-nowrap rounded-[9px] px-4 text-[15px] ${selected ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgba(14,58,69,0.12)]" : "font-medium text-ink-muted hover:text-ink"}`;
  return `${triggerBase} min-h-11 rounded-xl px-3 py-2 text-sm font-semibold ${selected ? "border border-brand bg-brand text-white shadow-sm" : "border border-border bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink"}`;
}

export function TabsTrigger({
  children,
  className = "",
  value,
  disabled = false,
  ...props
}: HTMLAttributes<HTMLButtonElement> & {
  value: string;
  disabled?: boolean;
}) {
  const context = useTabsContext();
  const selected = context.value === value;
  const tabId = getTabId(context.rootId, value);
  const panelId = getPanelId(context.rootId, value);
  const { onClick, onKeyDown: onKeyDownProp, ...buttonProps } = props;

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDownProp?.(event);
    if (event.defaultPrevented) return;
    const tabList = event.currentTarget.closest('[role="tablist"]');
    const tabs = Array.from(
      tabList?.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]:not(:disabled)',
      ) ?? [],
    );
    const currentIndex = tabs.indexOf(event.currentTarget);
    let nextIndex: number | null = null;

    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else if (event.key === "ArrowRight")
      nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;

    if (nextIndex === null || tabs.length === 0) return;
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    const nextValue = nextTab?.dataset.tabValue;
    nextTab?.focus();
    if (nextValue) context.select(nextValue);
  }

  return (
    <button
      {...buttonProps}
      aria-controls={panelId}
      aria-selected={selected}
      className={`${triggerClassName(context.variant, selected)} ${className}`}
      data-state={selected ? "active" : "inactive"}
      data-tab-value={value}
      disabled={disabled}
      id={tabId}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) context.select(value);
      }}
      onKeyDown={handleKeyDown}
      role="tab"
      tabIndex={selected ? 0 : -1}
      type="button"
    >
      {children}
    </button>
  );
}

export function TabsContent({
  children,
  className = "",
  value,
  forceMount = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  value: string;
  forceMount?: boolean;
}) {
  const context = useTabsContext();
  const selected = context.value === value;
  if (!selected && !forceMount) return null;

  return (
    <div
      {...props}
      aria-labelledby={getTabId(context.rootId, value)}
      className={className}
      data-state={selected ? "active" : "inactive"}
      hidden={!selected}
      id={getPanelId(context.rootId, value)}
      role="tabpanel"
      tabIndex={0}
    >
      {children}
    </div>
  );
}

function useTabsContext() {
  const context = useContext(TabsContext);
  if (!context)
    throw new Error("Tabs components must be nested inside <Tabs>.");
  return context;
}

function getTabId(rootId: string, value: string) {
  return `${rootId}-tab-${safeId(value)}`;
}

function getPanelId(rootId: string, value: string) {
  return `${rootId}-panel-${safeId(value)}`;
}

function safeId(value: string) {
  return value.replace(/[^A-Za-z0-9_-]/gu, "-");
}
