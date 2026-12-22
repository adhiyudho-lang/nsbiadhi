// Audience map model: segment -> need -> competitor message -> BlueScope value, all from data/audience.json.
import raw from "../../data/audience.json";

export const A = raw;
export type Segment = (typeof raw.segments)[number];
export type Kind = "segment" | "need" | "message" | "value";
export interface Edge {
  from: string;
  to: string;
  /** Need the edge belongs to, and segments it is valid for. */
  need: string;
  segments: string[];
  direct?: boolean;
}

const both = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
const wants = (need: string) => A.segments.filter((s) => s.needs.includes(need)).map((s) => s.id);

export const EDGES: Edge[] = [
  ...A.segments.flatMap((s) => s.needs.map((n) => ({ from: s.id, to: n, need: n, segments: [s.id] }))),
  ...A.messages.flatMap((m) => m.needs.map((n) => ({ from: n, to: m.id, need: n, segments: both(m.segments, wants(n)) }))),
  ...A.messages.flatMap((m) =>
    A.values.flatMap((v) => both(m.needs, v.needs).map((n) => ({ from: m.id, to: v.id, need: n, segments: both(both(m.segments, v.segments), wants(n)) }))),
  ),
  // Needs a segment has where no competitor message is recorded still lead to a BlueScope value.
  ...A.values.flatMap((v) =>
    v.needs.map((n) => ({
      from: n,
      to: v.id,
      need: n,
      direct: true,
      segments: both(v.segments, wants(n)).filter((s) => !A.messages.some((m) => m.needs.includes(n) && m.segments.includes(s))),
    })),
  ),
].filter((e) => e.segments.length);

export const kindOf = (id: string): Kind => (id.startsWith("n-") ? "need" : id.startsWith("m-") ? "message" : id.startsWith("v-") ? "value" : "segment");

/** Edges on a path through the selected node; every other column is limited to needs and segments that node touches. */
export function activeEdges(id: string): Edge[] {
  if (!id) return EDGES;
  const k = kindOf(id);
  if (k === "segment") return EDGES.filter((e) => e.segments.includes(id));
  if (k === "need") return EDGES.filter((e) => e.need === id);
  const own = EDGES.filter((e) => e.from === id || e.to === id);
  return EDGES.filter((e) => {
    if ((kindOf(e.from) === k && e.from !== id) || (kindOf(e.to) === k && e.to !== id)) return false;
    return own.some((o) => o.need === e.need && both(o.segments, e.segments).length > 0);
  });
}

export const messagesFor = (s: Segment) => A.messages.filter((m) => m.segments.includes(s.id) && both(m.needs, s.needs).length);
export const valuesFor = (s: Segment) => A.values.filter((v) => v.segments.includes(s.id) && both(v.needs, s.needs).length);
export const needLabel = (id: string) => A.needs.find((n) => n.id === id)?.label ?? id;
export const proof = (id: string) => A.proofs.find((p) => p.id === id)!;
