"use client";
import { useCallback, useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { initLang } from "@/lib/i18n";
import { TITLE } from "@/lib/constants";
import { fmtDate } from "@/lib/logic";
import { Drawer } from "./Drawer";
import { FilterBar, Header, SearchModal, Sidebar, TABS, type TabId } from "./Shell";
import { TAB_COMPONENTS } from "./tabs/_index";

function Body({ tab }: { tab: TabId }) {
  const { ready, all } = useStore();
  const T = TAB_COMPONENTS[tab];
  if (!ready)
    return (
      <div className="space-y-4" aria-busy>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-md border border-line bg-panel/60" />
        ))}
      </div>
    );
  return (
    <>
      <div className="mb-4 hidden print:block">
        <div className="text-lg font-bold">{TITLE}</div>
        <div className="text-xs">
          {TABS.find((t) => t.id === tab)?.label} · Data per {fmtDate(all.meta.lastSuccessfulUpdate)} · Dicetak {new Date().toLocaleString("id-ID")}
        </div>
      </div>
      <T />
    </>
  );
}

export function App() {
  const [tab, setTab] = useState<TabId>("overview");
  const [search, setSearch] = useState(false);
  useEffect(initLang, []);
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as TabId;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    const k = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("keydown", k);
    };
  }, []);
  const go = useCallback((t: string) => {
    window.location.hash = t;
    setTab(t as TabId);
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <StoreProvider goTab={go}>
      <Sidebar tab={tab} setTab={go} />
      <div className="md:pl-[92px]">
        <Header onSearch={() => setSearch(true)} />
        <main className="print-area mx-auto max-w-[1600px] px-4 pb-28 pt-5 md:px-6 md:pb-12">
          <FilterBar />
          <ErrorBoundaryLite>
            <Body tab={tab} />
          </ErrorBoundaryLite>
          <footer className="mt-10 border-t border-line pt-4 text-[11px] text-dim">
            NS BlueScope Indonesia · Market Intelligence · Internal use. Data bersumber dari record terstruktur dengan klasifikasi bukti; tidak ada data yang disimulasikan. BlueScope Steel Limited. ASX: BSL
          </footer>
        </main>
      </div>
      <Drawer />
      {search && <SearchModal onClose={() => setSearch(false)} />}
    </StoreProvider>
  );
}

import { Component, type ReactNode } from "react";
class ErrorBoundaryLite extends Component<{ children: ReactNode }, { err?: Error }> {
  state: { err?: Error } = {};
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (this.state.err)
      return (
        <div className="rounded-md border border-crit/40 bg-crit/10 p-6 text-sm text-crit">
          Terjadi kesalahan saat merender tampilan ini: {this.state.err.message}. Periksa data impor terakhir atau reset data lokal di tab Kelola Data.
          <button className="ml-3 underline" onClick={() => this.setState({ err: undefined })}>
            Coba lagi
          </button>
        </div>
      );
    return this.props.children;
  }
}
