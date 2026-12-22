// ID -> EN translation engine (pure; shared by the app and scripts/i18n-check.mjs).
// Dictionary keys are Indonesian text with every number, amount and date replaced by {}, so one entry
// covers all weeks. In a translation, {} fills in order; {0}, {1}… picks a specific value.
// {*} in a key and its translation stands for any name ("Cabang KMB di {*}").

const MONTHS: Record<string, string> = {
  Januari: "January", Februari: "February", Maret: "March", April: "April", Mei: "May", Juni: "June", Juli: "July", Agustus: "August",
  September: "September", Oktober: "October", November: "November", Desember: "December",
  Jan: "Jan", Feb: "Feb", Mar: "Mar", Apr: "Apr", Jun: "Jun", Jul: "Jul", Agu: "Aug", Agt: "Aug", Sep: "Sep", Okt: "Oct", Nov: "Nov", Des: "Dec",
};
const M = Object.keys(MONTHS).join("|");
const UNIT: Record<string, string> = { rb: "K", ribu: "K", jt: "M", juta: "M" };
const TOKEN = new RegExp(
  `(?:(?<![\\w])\\d{1,2} )?\\b(?:${M})\\b '?\\d{2,4}\\b` + // 21 Desember 2026, Des 26
    `|(?<![\\w])\\d{1,2} (?:${M})\\b` + // 21 Des
    `|(?:\\bRp ?|(?<![A-Za-z_\\d]))\\d+(?:[.,]\\d+)*(?: ?(?:rb|ribu|jt|juta)\\b)?`,
  "g",
);

function convert(tok: string): string {
  if (/[A-Z][a-z]{2}/.test(tok)) return tok.replace(new RegExp(`\\b(?:${M})\\b`), (m) => MONTHS[m]);
  const m = /^(Rp ?)?(\d[\d.,]*?)( ?(?:rb|ribu|jt|juta))?$/.exec(tok);
  if (!m) return tok;
  let n = m[2];
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(n)) n = n.replace(/[.,]/g, (c) => (c === "." ? "," : "."));
  else if (/^\d+,\d+$/.test(n)) n = n.replace(",", ".");
  return (m[1] ?? "") + n + (m[3] ? UNIT[m[3].trim()] : "");
}

export function normalize(s: string): { key: string; toks: string[] } {
  const toks: string[] = [];
  const key = s.replace(TOKEN, (t, at: number) => {
    // Kencana roof profiles (KR.3.760) are names, not thousands.
    toks.push(s.slice(at - 3, at) === "KR." ? t : convert(t));
    return "{}";
  });
  return { key: key.replace(/\s+/g, " "), toks };
}

const fill = (tpl: string, toks: string[]) => {
  let i = 0;
  return tpl.replace(/\{(\d*)\}/g, (_, d) => toks[d === "" ? i++ : Number(d)] ?? "");
};

// Tried in order when the whole text has no entry of its own.
const SPLITS = [/( · |\n| \| | → )/, /((?<=[.!?…])\s+(?=[^a-z]))/, /(; )/, /(: )/, /( — )/, /( \(|\)(?=[ ,.;]|$))/, /( \+ | \/ |, )/];

export type Dict = Record<string, string>;

const wildcards = new WeakMap<Dict, [RegExp, string][]>();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function wildcard(dict: Dict, key: string): string | undefined {
  let list = wildcards.get(dict);
  if (!list) {
    list = Object.entries(dict)
      .filter(([k]) => k.includes("{*}"))
      .map(([k, v]) => [new RegExp(`^${k.split("{*}").map(esc).join("((?:(?!\\. | · ).)+)")}$`), v]);
    wildcards.set(dict, list);
  }
  for (const [re, v] of list) {
    const m = re.exec(key);
    if (m) return v.replace("{*}", () => m[1]);
  }
}

export function translateWith(dict: Dict, text: string, missing?: Set<string>): string {
  const run = (s: string, from: number): string => {
    const core = s.trim();
    if (!core) return s;
    const lead = s.slice(0, s.indexOf(core[0]));
    const tail = s.slice(lead.length + core.length);
    const { key, toks } = normalize(core);
    const hit = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : undefined;
    if (hit !== undefined) return lead + fill(hit, toks) + tail;
    // A trailing full stop or colon should not need its own entry.
    const end = /^(.+?)([.:…*]+)$/.exec(key);
    if (end && Object.prototype.hasOwnProperty.call(dict, end[1])) return lead + fill(dict[end[1]], toks) + end[2] + tail;
    const wild = wildcard(dict, end ? end[1] : key);
    if (wild !== undefined) return lead + fill(wild, toks) + (end ? end[2] : "") + tail;
    for (let i = from; i < SPLITS.length; i++) {
      const parts = core.split(SPLITS[i]);
      if (parts.length > 1) return lead + parts.map((p, j) => (j % 2 ? p : run(p, i + 1))).join("") + tail;
    }
    if (missing && /[A-Za-z]{2}/.test(key.replace(/\{\}/g, ""))) missing.add(key);
    return lead + fill(key, toks) + tail;
  };
  return run(text, 0);
}
