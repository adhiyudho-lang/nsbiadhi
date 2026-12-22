// Audience matrix model: segment x need, with competitor messages and BlueScope values per cell, from data/audience.json.
import raw from "../../data/audience.json";

export const A = raw;
export type Segment = (typeof raw.segments)[number];
export type CellState = "contested" | "gap" | "open" | "none";

const both = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

/** One matrix cell: null when the segment does not have the need. */
export function cellOf(s: Segment, need: string) {
  if (!s.needs.includes(need)) return null;
  const messages = A.messages.filter((m) => m.segments.includes(s.id) && m.needs.includes(need));
  const values = A.values.filter((v) => v.segments.includes(s.id) && v.needs.includes(need));
  const state: CellState = values.length ? (messages.length ? "contested" : "open") : messages.length ? "gap" : "none";
  return { messages, values, state };
}

export const messagesFor = (s: Segment) => A.messages.filter((m) => m.segments.includes(s.id) && both(m.needs, s.needs).length);
export const valuesFor = (s: Segment) => A.values.filter((v) => v.segments.includes(s.id) && both(v.needs, s.needs).length);
export const needLabel = (id: string) => A.needs.find((n) => n.id === id)?.label ?? id;
export const proof = (id: string) => A.proofs.find((p) => p.id === id)!;
