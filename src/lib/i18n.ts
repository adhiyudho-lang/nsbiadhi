"use client";
import { useSyncExternalStore } from "react";
import dict from "../../data/i18n_en.json";
import { translateWith, type Dict } from "./i18n-core";

export type Lang = "id" | "en";
const KEY = "nsbi-lang";
let lang: Lang = "id";
const subs = new Set<() => void>();
const cache = new Map<string, string>();

export function translate(s: string): string {
  let t = cache.get(s);
  if (t === undefined) cache.set(s, (t = translateWith(dict as Dict, s)));
  return t;
}
/** For strings that leave the page (clipboard, search index); on-screen text is translated by the DOM layer. */
export const tr = (s: string) => (lang === "en" ? translate(s) : s);

export const getLang = () => lang;
export const useLang = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => lang, () => "id" as Lang);

// ---------- DOM layer ----------
// React keeps rendering Indonesian; this swaps text-node values and a few attributes, and remembers the original.
const ATTRS = ["title", "placeholder", "aria-label", "alt"];
const SKIP = "script,style,textarea,[data-no-i18n],#recharts_measurement_span";
const texts = new WeakMap<Node, { id: string; en: string }>();
const attrs = new WeakMap<Element, Record<string, { id: string; en: string }>>();

function text(n: Node) {
  const v = n.nodeValue ?? "";
  const r = texts.get(n);
  if (lang === "id") {
    if (r && v === r.en) n.nodeValue = r.id;
    texts.delete(n);
    return;
  }
  if (!v.trim() || (r && v === r.en) || n.parentElement?.closest(SKIP)) return;
  const en = translate(v);
  if (en === v) return;
  texts.set(n, { id: v, en });
  n.nodeValue = en;
}
function attr(el: Element, a: string) {
  const v = el.getAttribute(a);
  if (v == null) return;
  const all = attrs.get(el) ?? {};
  const r = all[a];
  if (lang === "id") {
    if (r && v === r.en) el.setAttribute(a, r.id);
    delete all[a];
    return;
  }
  if ((r && v === r.en) || el.closest(SKIP)) return;
  const en = translate(v);
  if (en === v) return;
  attrs.set(el, { ...all, [a]: { id: v, en } });
  el.setAttribute(a, en);
}
function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return text(root);
  if (!(root instanceof Element)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = w.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) text(n);
    else for (const a of ATTRS) attr(n as Element, a);
  }
}

let mo: MutationObserver | null = null;
export function setLang(l: Lang) {
  lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  document.documentElement.lang = l;
  mo?.disconnect();
  walk(document.body);
  if (l === "en") {
    mo ??= new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") text(m.target);
        else if (m.type === "attributes") attr(m.target as Element, m.attributeName!);
        else m.addedNodes.forEach(walk);
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  subs.forEach((f) => f());
}
/** Restore the visitor's last choice (default: Indonesian). */
export function initLang() {
  try {
    if (localStorage.getItem(KEY) === "en") setLang("en");
  } catch {}
}
