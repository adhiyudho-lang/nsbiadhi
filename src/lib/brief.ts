// Campaign brief: deterministic template over data/audience.json + event records (no AI call, nothing leaves the browser).
import { A, messagesFor, needLabel, proof, valuesFor } from "./audience";
import { fmtDate } from "./logic";
import type { CompetitorEvent } from "./types";

export const CHANNELS = ["Instagram", "TikTok", "YouTube", "Facebook", "LinkedIn", "WhatsApp", "Email", "Event / pelatihan"];
export const GOALS: Record<string, { label: string; goal: string; cta: string; kpi: string[] }> = {
  awareness: { label: "Dikenal lebih luas", goal: "Membuat lebih banyak orang di segmen ini mengenal BlueScope dan nilai utamanya.", cta: "Ikuti akun resmi BlueScope dan simpan konten ini.", kpi: ["Jangkauan (reach)", "Tayangan video", "Pertumbuhan pengikut"] },
  edukasi: { label: "Edukasi produk", goal: "Membantu segmen ini memahami cara memilih produk yang tepat.", cta: "Unduh panduan atau tanya tim BlueScope lewat WhatsApp.", kpi: ["Rata-rata durasi tonton", "Konten disimpan dan dibagikan", "Klik ke halaman spesifikasi"] },
  lead: { label: "Permintaan penawaran", goal: "Mendorong permintaan penawaran yang memenuhi syarat dari segmen ini.", cta: "Minta penawaran lewat Steel Solution atau WhatsApp resmi.", kpi: ["Jumlah permintaan penawaran", "Biaya per lead", "Persentase lead yang menjadi pembelian"] },
  komunitas: { label: "Pelatihan dan komunitas", goal: "Mengajak segmen ini mengikuti pelatihan atau komunitas BlueScope.", cta: "Daftar sesi berikutnya.", kpi: ["Jumlah pendaftar", "Persentase kehadiran", "Peserta yang aktif setelah acara"] },
};

export interface BriefForm {
  title: string;
  segment: string;
  goal: string;
  value: string;
  channels: string[];
  start: string;
  end: string;
}
export interface Section {
  id: string;
  title: string;
  body: string;
}

const list = (x: string[]) => x.map((s) => `- ${s}`).join("\n");

export function buildBrief(f: BriefForm, events: CompetitorEvent[], name: (id: string) => string, t: (s: string) => string): Section[] {
  const s = A.segments.find((x) => x.id === f.segment) ?? A.segments[0];
  const g = GOALS[f.goal];
  const values = valuesFor(s);
  const v = values.find((x) => x.id === f.value) ?? values[0];
  // Competitor messages answering the same need come first.
  const msgs = [...messagesFor(s)].sort((a, b) => Number(b.needs.some((n) => v.needs.includes(n))) - Number(a.needs.some((n) => v.needs.includes(n)))).slice(0, 3);
  const evs = msgs.flatMap((m) => events.filter((e) => m.events.includes(e.id)));
  const proofs = v.proofs.map(proof);
  const ideas = s.ideas.map((i) => ({ t: i.t, c: i.c.filter((c) => f.channels.includes(c)) })).filter((i) => i.c.length);
  const period = f.start || f.end ? `${f.start ? t(fmtDate(f.start)) : "…"} – ${f.end ? t(fmtDate(f.end)) : "…"}` : t("Belum ditentukan");
  const sec = (id: string, title: string, body: string): Section => ({ id, title: t(title), body });
  return [
    sec("tujuan", "Tujuan", `${t(g.goal)}\n${t("Periode")}: ${period}`),
    sec("audiens", "Audiens", `${t(s.who)}.\n${t("Kebutuhan (hipotesis, perlu validasi)")}:\n${list(s.needs.map((n) => t(needLabel(n))))}`),
    sec("pesan", "Pesan utama", `${t(v.label)}\n${t(s.statement)}`),
    sec("bukti", "Bukti pendukung", list(proofs.map((p) => `${t(p.text)}${p.terms ? ` (${t("syarat dan ketentuan berlaku")})` : ""}`))),
    sec("pesaing", "Konteks pesaing", msgs.length ? list(msgs.map((m) => `${t(name(m.competitorId))}: ${t(m.text)}`)) : t("Belum ada pesan pesaing yang tercatat untuk segmen ini.")),
    sec("konten", "Ide konten", ideas.length ? list(ideas.map((i) => `${t(i.t)} (${i.c.map(t).join(", ")})`)) : t("Belum ada ide untuk kanal yang dipilih. Tambahkan kanal atau tulis ide sendiri.")),
    sec("cta", "Ajakan bertindak", t(g.cta)),
    sec("kpi", "Ukuran keberhasilan", list(g.kpi.map((k) => `${t(k)}: ${t("target diisi tim")}`))),
    sec("cek", "Wajib dicek sebelum tayang", list(["Klaim garansi dan spesifikasi sesuai dokumen resmi terbaru", "Nama merek dan logo sesuai panduan brand", "Tidak menyebut atau merendahkan pesaing dalam materi publik", "Izin penggunaan foto, video dan nama pelanggan"].map(t))),
    sec(
      "sumber",
      "Sumber",
      list([
        ...[...new Set(proofs.map((p) => p.url))],
        ...evs.map((e) => `${t(e.title)} [${e.evidenceStatus}]${e.eventDate ? `, ${t(fmtDate(e.eventDate))}` : ""}${e.sourceUrl ? ` ${e.sourceUrl}` : ""}`),
      ]),
    ),
  ];
}

export const briefText = (title: string, secs: Section[]) => `${title}\n\n${secs.map((s) => `${s.title}\n${s.body}`).join("\n\n")}\n`;

export async function downloadBriefDocx(title: string, secs: Section[], footer: string) {
  const { Document, Footer, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const heading = { font: "Calibri", bold: true };
  const doc = new Document({
    title,
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 }, paragraph: { spacing: { after: 80, line: 276 } } },
        title: { run: { ...heading, size: 40, color: "1F5CA8" }, paragraph: { spacing: { after: 240 } } },
        heading1: { run: { ...heading, size: 26, color: "1F5CA8" }, paragraph: { spacing: { before: 260, after: 80 }, keepNext: true } },
      },
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: footer, size: 16, color: "6B7690" })] })] }) },
        children: [
          new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
          ...secs.flatMap((s) => [
            new Paragraph({ text: s.title, heading: HeadingLevel.HEADING_1 }),
            ...s.body.split("\n").filter((l) => l.trim()).map((l) => (l.startsWith("- ") ? new Paragraph({ text: l.slice(2), bullet: { level: 0 } }) : new Paragraph({ text: l }))),
          ]),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}
