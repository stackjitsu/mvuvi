import fs from "node:fs";
import path from "node:path";

const files = [];
function walkDir(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".next" || e.name === ".git") continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walkDir(p);
    else if (p.endsWith(".tsx") || p.endsWith(".ts")) files.push(p);
  }
}
walkDir("src");

const rules = [
  [/\btext-slate-400\b/g, "text-ink-muted"],
  [/\btext-slate-500\b/g, "text-ink-muted"],
  [/\btext-slate-600\b/g, "text-ink-muted"],
  [/\btext-slate-700\b/g, "text-ink-muted"],
  [/\btext-slate-800\b/g, "text-ink"],
  [/\btext-slate-900\b/g, "text-ink"],
  [/\btext-slate-950\b/g, "text-ink"],
  [/\bbg-slate-50\b/g, "bg-surface"],
  [/\bbg-slate-100\b/g, "bg-surface-muted"],
  [/\bbg-slate-200\b/g, "bg-surface-muted"],
  [/\btext-red-800\b/g, "text-danger"],
  [/\btext-red-900\b/g, "text-danger"],
  [/\bbg-red-50\b/g, "bg-danger/10"],
  [/\bbg-red-100\b/g, "bg-danger/10"],
  [/\bbg-red-200\b/g, "bg-danger/20"],
  [/\bborder-red-200\b/g, "border-danger/30"],
  [/\bborder-red-300\b/g, "border-danger/30"],
  [/\btext-amber-900\b/g, "text-signal"],
  [/\btext-amber-950\b/g, "text-ink"],
  [/\btext-amber-500\b/g, "text-signal"],
  [/\bbg-amber-50\b/g, "bg-sand"],
  [/\bbg-amber-200\b/g, "bg-sand"],
  [/\bbg-amber-300\b/g, "bg-sand"],
  [/\bbg-amber-500\b/g, "bg-signal"],
  [/\bborder-amber-200\b/g, "border-sand"],
  [/\bborder-amber-300\b/g, "border-sand"],
  [/\bborder-amber-500\b/g, "border-signal"],
  [/\bborder-amber-700\b/g, "border-signal"],
  [/\btext-emerald-800\b/g, "text-brand-strong"],
  [/\btext-emerald-900\b/g, "text-brand-strong"],
  [/\bbg-emerald-50\b/g, "bg-brand-soft"],
  [/\bbg-emerald-100\b/g, "bg-brand-soft"],
  [/\bbg-emerald-500\b/g, "bg-brand"],
  [/\bbg-emerald-600\b/g, "bg-brand"],
  [/\bborder-emerald-400\b/g, "border-brand"],
  [/\bbg-teal-50\b/g, "bg-brand-soft"],
  [/\bbg-teal-800\b/g, "bg-brand"],
  [/\bbg-teal-900\b/g, "bg-brand-strong"],
  [/\btext-teal-800\b/g, "text-brand-strong"],
  [/\btext-teal-900\b/g, "text-brand-strong"],
  [/\bbg-sky-50\b/g, "bg-seafoam"],
  [/\btext-sky-900\b/g, "text-brand-strong"],
  [/\bborder-slate-200\b/g, "border-border"],
  [/\bborder-slate-300\b/g, "border-border"],
  [/\bbg-rose-50\b/g, "bg-danger/10"],
  [/\btext-rose-700\b/g, "text-danger"],
  [/\btext-red-950\b/g, "text-danger"],
  [/\btext-emerald-950\b/g, "text-brand-strong"],
  [/\bborder-emerald-200\b/g, "border-brand-soft"],
  [/\bbg-sky-100\b/g, "bg-seafoam"],
  [/\btext-sky-700\b/g, "text-brand-strong"],
  [/\bbg-sky-100\b/g, "bg-seafoam"],
  [/\btext-sky-200\b/g, "text-brand-strong"],
  [/\btext-sky-200\b/g, "text-brand-strong"],
  [/\bbg-teal-600\b/g, "bg-brand"],
  [/\bring-slate-200\b/g, "ring-border"],
  [/\bring-slate-300\b/g, "ring-border"],
  [/\bborder-sky-200\b/g, "border-seafoam"],
];

let changed = 0;
for (const f of files) {
  let src = fs.readFileSync(f, "utf8");
  let next = src;
  for (const [re, to] of rules) {
    const before = next;
    next = next.replace(re, to);
    if (next !== before) changed++;
  }
  if (next !== src) {
    fs.writeFileSync(f, next);
  }
}
console.log("FILES CHANGED:", changed);
