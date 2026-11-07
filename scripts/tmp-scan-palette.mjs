import fs from "node:fs";
import path from "node:path";

const pal =
  /\b(text|bg|border|from|to|via|ring|fill|stroke|outline|shadow|divide)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-([0-9]+(?:_[0-9]+)?)\b/g;

const hits = new Set();

function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".next" || e.name === ".git") continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".tsx") || p.endsWith(".ts")) {
      const f = fs.readFileSync(p, "utf8");
      let m;
      pal.lastIndex = 0;
      while ((m = pal.exec(f))) {
        hits.add(p + ": " + m[0]);
      }
    }
  }
}
walk("src");

const list = [...hits].sort();
console.log("TOTAL DISTINCT HITS:", list.length);
for (const k of list.slice(0, 400)) console.log(k);
