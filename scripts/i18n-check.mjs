// Lists data texts that still show Indonesian in EN mode. Usage: node scripts/i18n-check.mjs [--all]
// Fix by adding "key": "English" to data/i18n_en.json (numbers and dates are {} in keys).
import fs from "node:fs";
import { translateWith } from "../src/lib/i18n-core.ts";
const dir = new URL("../data/", import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
const dict = read("i18n_en.json");
// Originals by design: links, ids, addresses, source and account names, titles of external content.
const SKIP = new Set(["id", "sourceUrl", "url", "website", "imageUrl", "image", "address", "city", "sourceName", "account", "competitorId", "brands", "fileModified", "source"]);
const ID = /\b(dan|yang|di|ke|dari|untuk|dengan|tidak|belum|pada|atau|per|ada|adalah|oleh|akan|telah|sudah|bila|jika|agar|serta|lebih|harga|baru|produk|pabrik|resmi|situs|halaman|tanggal|bukan|hanya|masih|semua|dalam|antara|sebagai|tahun|bulan|minggu|hari|lalu|Sumber|Pantau|Buat|Siapkan|Tinggi|Sedang|Rendah)\b/i;
const missing = new Set();
const walk = (x, k) => {
  if (Array.isArray(x)) x.forEach((v) => walk(v, k));
  else if (x && typeof x === "object") for (const [a, v] of Object.entries(x)) !SKIP.has(a) && walk(v, a);
  else if (typeof x === "string") translateWith(dict, x, missing);
};
for (const f of fs.readdirSync(dir)) if (f.endsWith(".json") && f !== "i18n_en.json" && f !== "sources.json") walk(read(f));
const out = [...missing].filter((k) => process.argv.includes("--all") || ID.test(k));
console.log(out.join("\n") || "OK: semua teks data punya terjemahan.");
if (out.length) {
  console.error(`${out.length} teks belum diterjemahkan`);
  process.exitCode = 1;
}
