"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BASE, clearOverlay, loadOverlay, mergeDataset, saveOverlay, type Overlay } from "./data";
import { EMPTY_FILTERS, filterDataset, type Filters } from "./logic";
import type { AnyRecord, Dataset, DatasetKey } from "./types";

export interface Drawer {
  kind: "record" | "list" | "competitor" | "region";
  title: string;
  record?: AnyRecord;
  dataset?: DatasetKey;
  records?: AnyRecord[];
  competitorId?: string;
  region?: string;
}

interface Store {
  ready: boolean;
  all: Dataset; // unfiltered (base + local overlay)
  data: Dataset; // after global filters
  filters: Filters;
  setFilters: (f: Filters) => void;
  drawer: Drawer | null;
  open: (d: Drawer) => void;
  close: () => void;
  editor: boolean;
  setEditor: (v: boolean) => void;
  summaryMode: boolean;
  setSummaryMode: (v: boolean) => void;
  week: string;
  setWeek: (w: string) => void;
  overlay: Overlay;
  upsert: (key: DatasetKey, rows: Record<string, unknown>[], note?: string) => void;
  resetLocal: () => void;
  goTab: (t: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, goTab }: { children: ReactNode; goTab: (t: string) => void }) {
  const [overlay, setOverlay] = useState<Overlay>({ records: {} });
  const [ready, setReady] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [editor, setEditor] = useState(false);
  const [summaryMode, setSummaryMode] = useState(false);
  const [week, setWeek] = useState(BASE.meta.currentReportingWeek);

  useEffect(() => {
    setOverlay(loadOverlay());
    setReady(true);
  }, []);

  const all = useMemo(() => mergeDataset(BASE, overlay), [overlay]);
  const data = useMemo(() => filterDataset(all, filters), [all, filters]);

  const upsert = useCallback((key: DatasetKey, rows: Record<string, unknown>[], note?: string) => {
    setOverlay((o) => {
      const prev = o.records[key] ?? [];
      const map = new Map(prev.map((r) => [String(r.id), r]));
      rows.forEach((r) => map.set(String(r.id), { ...(map.get(String(r.id)) ?? {}), ...r }));
      const now = new Date();
      const n: Overlay = {
        updatedAt: now.toISOString().slice(0, 10),
        note: note ?? `Pembaruan lokal ${now.toLocaleString("id-ID")} — belum dipublikasikan ke repositori.`,
        records: { ...o.records, [key]: [...map.values()] },
      };
      saveOverlay(n);
      return n;
    });
  }, []);

  const resetLocal = useCallback(() => {
    clearOverlay();
    setOverlay({ records: {} });
  }, []);

  const value: Store = {
    ready,
    all,
    data,
    filters,
    setFilters,
    drawer,
    open: setDrawer,
    close: () => setDrawer(null),
    editor,
    setEditor,
    summaryMode,
    setSummaryMode,
    week,
    setWeek,
    overlay,
    upsert,
    resetLocal,
    goTab,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

export function useCompetitorName() {
  const { all } = useStore();
  return useCallback((id?: string) => all.competitors.find((c) => c.id === id)?.name ?? id ?? "—", [all.competitors]);
}
