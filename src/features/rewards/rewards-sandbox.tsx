"use client";

import { useReducer, useRef, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { rewardsCopy } from "./copy";
import {
  initialSandbox,
  reduceSandbox,
  variants,
  type VariantId,
} from "./sandbox";

const control =
  "min-h-11 rounded px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus cursor-pointer";

export function RewardsSandbox() {
  const { locale } = useReporterLocale();
  const text = rewardsCopy(locale);
  const [state, dispatch] = useReducer(
    reduceSandbox,
    undefined,
    initialSandbox,
  );
  const [pending, setPending] = useState<VariantId | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const chosen = variants.find((item) => item.id === pending);
  const badges = [text.badgeOne, text.badgeTwo].slice(
    0,
    state.points >= 100 ? 2 : state.points >= 50 ? 1 : 0,
  );

  function reserve(variantId: VariantId) {
    setPending(variantId);
    dialog.current?.showModal();
  }

  function close() {
    dialog.current?.close();
    setPending(null);
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {text.title}
        </h1>
        <p
          className="w-fit border-l-4 border-signal bg-surface px-4 py-3 font-semibold text-ink"
          role="note"
        >
          {text.disclosure}
        </p>
        <p className="max-w-2xl leading-6 text-ink">{text.explanation}</p>
      </div>

      <section aria-label={text.points} className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-surface p-5">
          <h2 className="text-base font-semibold">{text.points}</h2>
          <p className="mt-3 text-4xl font-semibold tabular-nums">
            {state.points}
          </p>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            {text.pointsNote}
          </p>
        </div>
        <div className="rounded-lg bg-surface p-5">
          <h2 className="text-base font-semibold">{text.credits}</h2>
          <p className="mt-3 text-4xl font-semibold tabular-nums text-brand-strong">
            {state.credits}
          </p>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            {text.creditsNote}
          </p>
        </div>
      </section>

      <section aria-labelledby="demo-badges" className="space-y-3">
        <h2 id="demo-badges" className="text-xl font-semibold">
          {text.badges}
        </h2>
        <div className="flex flex-wrap gap-2">
          {badges.map((badge) => (
            <span
              key={badge}
              className="rounded bg-surface-muted px-4 py-2 font-medium"
            >
              {badge}
            </span>
          ))}
        </div>
        <p className="text-sm leading-6 text-ink-muted">{text.badgeNote}</p>
      </section>

      <section aria-labelledby="demo-catalogue" className="space-y-4">
        <h2 id="demo-catalogue" className="text-xl font-semibold">
          {text.catalogue}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {variants.map((variant) => {
            const stock = state.stock[variant.id];
            return (
              <li
                key={variant.id}
                className="flex flex-col gap-3 rounded-lg bg-surface p-5"
              >
                <div>
                  <h3 className="text-lg font-semibold">
                    {text[variant.product]}
                  </h3>
                  <p className="text-ink-muted">{text[variant.option]}</p>
                </div>
                <p className="mt-auto text-sm">
                  <strong className="text-lg tabular-nums">
                    {variant.price}
                  </strong>{" "}
                  {text.cost} · <span className="tabular-nums">{stock}</span>{" "}
                  {stock ? text.stock : text.outOfStock}
                </p>
                <button
                  className={`${control} w-full bg-ink text-surface hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50`}
                  disabled={stock === 0}
                  onClick={() => reserve(variant.id)}
                  type="button"
                >
                  {text.redeem} · {text[variant.option]}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-sm font-medium text-ink-muted">{text.noPayout}</p>
      </section>

      <section aria-labelledby="demo-history" className="space-y-4">
        <h2 id="demo-history" className="text-xl font-semibold">
          {text.history}
        </h2>
        <div
          aria-live="polite"
          className="min-h-6 font-medium text-ink"
          role="status"
        >
          {state.notice
            ? text[
                `notice${state.notice[0].toUpperCase()}${state.notice.slice(1)}` as keyof typeof text
              ]
            : null}
        </div>
        {state.redemptions.length === 0 ? (
          <p>{text.empty}</p>
        ) : (
          <ol className="space-y-3">
            {[...state.redemptions].reverse().map((item) => {
              const variant = variants.find(
                (entry) => entry.id === item.variantId,
              )!;
              return (
                <li key={item.id} className="rounded-lg bg-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {text.request} {item.id} · {text[variant.product]} ·{" "}
                        {text[variant.option]}
                      </p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {text[item.status]} · {item.price} {text.cost}
                      </p>
                    </div>
                    {item.status === "reserved" ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={`${control} bg-ink text-surface hover:bg-brand-strong`}
                          onClick={() =>
                            dispatch({ type: "collect", id: item.id })
                          }
                          type="button"
                        >
                          {text.collect}
                        </button>
                        <button
                          className={`${control} bg-surface-muted text-ink hover:bg-brand-soft`}
                          onClick={() =>
                            dispatch({ type: "cancel", id: item.id })
                          }
                          type="button"
                        >
                          {text.cancel}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="rounded-lg bg-surface-muted p-4 text-sm leading-6">
          <p className="font-semibold">
            {text.seeded}: {text.seedDetail}
          </p>
          <p className="mt-1">{text.resetNote}</p>
          <button
            className={`${control} mt-3 bg-surface text-ink hover:bg-brand-soft`}
            onClick={() => dispatch({ type: "reset" })}
            type="button"
          >
            {text.reset}
          </button>
        </div>
      </section>

      <dialog
        aria-labelledby="rewards-confirm-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg bg-surface p-6 text-ink shadow-xl backdrop:bg-ink/50"
        onClose={() => setPending(null)}
        ref={dialog}
      >
        <h2 id="rewards-confirm-title" className="text-xl font-semibold">
          {text.confirmTitle}
        </h2>
        {chosen ? (
          <p className="mt-3 font-medium">
            {text[chosen.product]} · {text[chosen.option]} · {chosen.price}{" "}
            {text.cost}
          </p>
        ) : null}
        <p className="mt-2 leading-6">{text.confirmDetail}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className={`${control} bg-ink text-surface hover:bg-brand-strong`}
            onClick={() => {
              if (pending) dispatch({ type: "redeem", variantId: pending });
              close();
            }}
            type="button"
          >
            {text.confirm}
          </button>
          <button
            className={`${control} bg-surface-muted text-ink hover:bg-brand-soft`}
            onClick={close}
            type="button"
          >
            {text.back}
          </button>
        </div>
      </dialog>
    </div>
  );
}
