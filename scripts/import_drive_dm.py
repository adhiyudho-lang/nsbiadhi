"""Convert 'Digital Marketing nsbi.xlsx' (Google Drive, maintained by the NSBI digital team) into dashboard data.

Usage:  python3 -I scripts/import_drive_dm.py <path-to-xlsx> <repo-root> [file-modified-iso]

Writes:
  data/digital_drive.json  - summary, video sample, content posts, strategy, method (sheet 'Uji NSBI' is internal and NOT exported)
  data/social.json         - adds one snapshot row per account read in sheet 'Akun' (archive, dated with the audit date),
                             one row per brand/platform/date in sheet 'Log' (the team's running KPI log), and applies the
                             account map in sheet 'Peta' (confirmed accounts upgrade 'Ada – indikasi' to 'Ada – resmi';
                             'Belum diketahui' is recorded as a note). Existing web snapshots are kept; conflicts go to notes.
"""
import datetime as dt
import json
import os
import re
import sys

import openpyxl

SRC_NAME = "Digital Marketing nsbi.xlsx (Google Drive, tim digital NSBI)"
CO = {"bluescope": "bluescope", "tatalogam group": "tatalogam", "sunrise steel": "sunrise", "saranacentral": "sarana",
      "alexindo": "alexindo", "java pacific": "javapacific", "new asia (nai)": "newasia", "kencana": "kencana", "aplus": "aplus"}
SKIP_SHEETS = {"uji nsbi"}
LOGCO = {"ssbb": "bluescope", "tatalogam": "tatalogam", "kencana": "kencana", "sunrise steel": "sunrise", "saranacentral": "sarana",
         "alexindo": "alexindo", "new asia": "newasia", "java pacific": "javapacific", "aplus": "aplus"}
PLATS = ("YouTube", "Facebook", "Instagram", "TikTok")


def hdr_table(rs, first):
    """Rows after the header row whose first cell == first, as dicts; skips blank rows."""
    out, hdr = [], None
    for r in rs:
        if hdr is None:
            if r and r[0] == first:
                hdr = [str(h).strip() if h is not None else "" for h in r]
            continue
        if not r or all(c is None for c in r):
            continue
        out.append(dict(zip(hdr, r)))
    return out


def norm_handle(h):
    return str(h or "").strip().lstrip("@").lower()


def cid(name):
    return CO.get(str(name or "").strip().lower())


def na(v):
    return None if v is None or (isinstance(v, str) and v.strip().lower() in ("n.a.", "na", "-", "")) else v


def num(v):
    v = na(v)
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return v
    s = str(v).strip().replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def iso(v):
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime("%Y-%m-%d")
    return na(v)


def rows(ws):
    return [[c for c in r[1:]] for r in ws.iter_rows(values_only=True)]


def table(rs, header_first):
    """Return list of dict rows for the table whose header row starts with header_first; stops at the first row whose first cell is not a known company."""
    out, hdr = [], None
    for r in rs:
        if hdr is None:
            if r and r[0] == header_first:
                hdr = [str(h) if h is not None else f"c{i}" for i, h in enumerate(r)]
            continue
        if not r or cid(r[0]) is None:
            break
        out.append(dict(zip(hdr, r)))
    return out


def find_text(rs, idx):
    return [r[0] for r in rs if r and isinstance(r[0], str)][idx]


def main(path, root, modified=None):
    wb = openpyxl.load_workbook(path, data_only=True)
    sh = {ws.title.strip().lower(): rows(ws) for ws in wb.worksheets if ws.title.strip().lower() not in SKIP_SHEETS}
    period_txt = find_text(sh["ringkasan"], 2)
    m = re.search(r"dibaca (\d{1,2}) (\w+)", period_txt)
    months = {"januari": 1, "februari": 2, "maret": 3, "april": 4, "mei": 5, "juni": 6, "juli": 7, "agustus": 8, "september": 9, "oktober": 10, "november": 11, "desember": 12}
    year = int(re.search(r"(20\d\d)", period_txt).group(1))
    audit = dt.date(year, months[m.group(2).lower()], int(m.group(1))).isoformat() if m else dt.date.today().isoformat()

    # --- Ringkasan: account size table + video sample table + insights
    R = sh["ringkasan"]
    size = [{"competitorId": cid(r["Perusahaan"]), "company": r["Perusahaan"], "facebook": num(r.get("Facebook")), "instagram": num(r.get("Instagram")),
             "tiktok": num(r.get("TikTok")), "ytSubs": num(r.get("Subscriber YouTube")), "ytVideos": num(r.get("Video YouTube")),
             "ytViews": num(r.get("Views YouTube total")), "scope": na(r.get("Batas perbandingan"))} for r in table(R, "Perusahaan")]
    # second table: header row also starts with 'Perusahaan' -> find second occurrence
    second = [i for i, r in enumerate(R) if r and r[0] == "Perusahaan"][1]
    sample = [{"competitorId": cid(r["Perusahaan"]), "company": r["Perusahaan"], "platform": r.get("Platform"), "videos": num(r.get("Video sampel")),
               "views": num(r.get("Views")), "medianViews": num(r.get("Median views")), "interactions": num(r.get("Interaksi")),
               "erViews": num(r.get("ER views")), "note": na(r.get("Format dan batas data"))} for r in table(R[second:], "Perusahaan")]
    insights = []
    for r in R:
        if r and isinstance(r[0], str) and r[0].startswith("Porsi") and isinstance(r[1], (int, float)):
            insights.append({"label": r[0], "share": r[1], "text": na(r[2])})
    lesson = next((r[0] for r in R if r and isinstance(r[0], str) and r[0].startswith("Apa yang")), None)
    conclusion = next((r[0] for r in R if r and isinstance(r[0], str) and r[0].startswith("Kesimpulan")), None)

    # --- Strategi
    strategy = [{"competitorId": cid(r["Perusahaan"]), "company": r["Perusahaan"], "basis": na(r.get("Dasar analisis")), "observed": na(r.get("Konten yang diamati")),
                 "audience": na(r.get("Audiens potensial")), "message": na(r.get("Pesan utama")), "response": na(r.get("Respons untuk NSBI"))}
                for r in table(sh["strategi"], "Perusahaan")]
    # --- Konten
    content = [{"competitorId": cid(r["Perusahaan"]), "company": r["Perusahaan"], "date": iso(r.get("Tanggal")), "format": na(r.get("Format")), "topic": na(r.get("Topik")),
                "views": num(r.get("Views")), "likes": num(r.get("Suka")), "comments": num(r.get("Komentar")), "interactions": num(r.get("Interaksi")),
                "erViews": num(r.get("ER views")), "message": na(r.get("Pesan dan ajakan")), "dateEvidence": na(r.get("Bukti tanggal")),
                "platform": "TikTok" if str(r.get("Format")) == "TikTok" else "YouTube"} for r in table(sh["konten"], "Perusahaan")]
    # --- Akun
    accounts = [{"competitorId": cid(r["Perusahaan"]), "platform": r.get("Platform"), "profile": na(r.get("Profil")), "followers": num(r.get("Pengikut / sub")),
                 "videos": num(r.get("Video kanal")), "views": num(r.get("Views kanal")), "likes": num(r.get("Suka akun")), "note": na(r.get("Cakupan dan catatan")),
                 "basis": na(r.get("Sumber"))} for r in table(sh["akun"], "Perusahaan")]
    # --- Metode
    method = [{"measure": r[0], "how": r[1], "limit": r[2]} for r in sh["metode"][4:] if r and r[0] and r[1] and str(r[0]).strip().lower() != "ukuran"]

    out = {"source": SRC_NAME, "fileModified": modified, "auditDate": audit, "period": period_txt, "accountSizes": size, "videoSample": sample,
           "insights": insights, "lessonTitle": lesson, "conclusion": conclusion, "strategy": strategy, "content": content, "accounts": accounts, "method": method}
    open(os.path.join(root, "data", "digital_drive.json"), "w").write(json.dumps(out, ensure_ascii=False, indent=1) + "\n")

    # --- merge accounts into social.json
    sp = os.path.join(root, "data", "social.json")
    social = json.load(open(sp))
    social = [s for s in social if not (s.get("sourceName") == SRC_NAME and s.get("snapshotDate") == audit)]  # idempotent
    def last(c, p):
        xs = [s for s in social if s["competitorId"] == c and s["platform"] == p and s.get("sourceName") != SRC_NAME]
        return max(xs, key=lambda s: s["snapshotDate"]) if xs else None
    week = json.load(open(os.path.join(root, "data", "meta.json")))["currentReportingWeek"]
    n = 0
    for a in accounts:
        c, p = a["competitorId"], a["platform"]
        if not c or p not in ("YouTube", "Facebook", "Instagram", "TikTok"):
            continue
        prev = last(c, p)
        if a["profile"] is None:
            if prev is not None:
                note = f"File Drive ({audit}): {a['note']}"
                if note not in (prev.get("notes") or ""):
                    prev["notes"] = ((prev.get("notes") or "") + " " + note).strip()
            continue
        extra = "tambahan" in (a["note"] or "").lower()
        handle = a["profile"] if a["profile"].startswith("@") or p != "Instagram" else "@" + a["profile"]
        if prev and not extra:
            handle = prev.get("account") or handle
        personal = "individu" in (a["note"] or "").lower()
        presence = prev["presence"] if (prev and not extra) else ("Ada – indikasi" if extra or a["basis"] != "Rujukan" else "Ada – resmi")
        n += 1
        social.append({
            "id": f"SOC-DRV-{audit.replace('-', '')}-{n:03d}", "competitorId": c, "platform": p, "account": handle,
            "url": (prev or {}).get("url", "") if not extra else "", "presence": presence, "snapshotDate": audit,
            "metricsAccess": "Manual", "followers": a["followers"], "posts": a["videos"], "totalViews": a["views"], "totalLikes": a["likes"],
            "evidenceStatus": "Verified" if a["followers"] is not None else "Company Claim", "confidence": "Tinggi" if a["followers"] is not None else "Sedang",
            "sourceName": SRC_NAME, "sourceUrl": "", "sourceType": "Laporan Internal", "category": "Digital & E-Commerce", "regions": ["nasional"],
            "publicationDate": audit, "verificationDate": audit, "reportingWeek": week,
            "notes": ("Akun merek tambahan; tidak dijumlahkan. " if extra else "") + ("Profil individu; dikecualikan dari KPI. " if personal else "") + (a["note"] or ""),
        })
        # drop None metrics
        social[-1] = {k: v for k, v in social[-1].items() if v is not None}
    # --- sheet 'Log': running KPI log (one row per date x brand x platform x frequency)
    nlog = 0
    if "log" in sh:
        social = [s for s in social if not s["id"].startswith("SOC-LOG-")]  # idempotent
        for r in hdr_table(sh["log"], "Tanggal WIB"):
            c = LOGCO.get(str(r.get("Merek") or "").strip().lower())
            p = str(r.get("Platform") or "").strip()
            d = iso(r.get("Tanggal WIB"))
            fol = num(r.get("Pengikut akhir"))
            if not c or p not in PLATS or not d:
                continue
            period = {k: num(r.get(k)) for k in ("Unggahan", "Views periode", "Suka", "Komentar", "Bagikan", "Simpan", "Klik", "Prospek")}
            period_txt = ", ".join(f"{k.lower()} {int(v) if float(v).is_integer() else v}" for k, v in period.items() if v is not None)
            same = [s for s in social if s.get("sourceName") == SRC_NAME and s["competitorId"] == c and s["platform"] == p and s["snapshotDate"] == d and "tambahan" not in (s.get("notes") or "")]
            if same:  # Log is the team's primary record: it overrides the archive value for the same day
                if fol is not None:
                    same[0]["followers"] = fol
                if period_txt and period_txt not in (same[0].get("notes") or ""):
                    same[0]["notes"] = ((same[0].get("notes") or "") + f" Log {r.get('Frekuensi') or ''}: {period_txt}.").strip()
                continue
            if fol is None and not period_txt:
                continue  # empty cell = not yet verified by the team; no row
            prev = last(c, p) or max([s for s in social if s["competitorId"] == c and s["platform"] == p], key=lambda s: s["snapshotDate"], default=None)
            if not prev:
                print(f"Log: {c}/{p} {d} dilewati (akun belum ada di social.json; tambahkan dulu dengan bukti)")
                continue
            nlog += 1
            row = {
                "id": f"SOC-LOG-{d.replace('-', '')}-{nlog:03d}", "competitorId": c, "platform": p, "account": (prev or {}).get("account", ""),
                "url": (prev or {}).get("url", ""), "presence": prev["presence"], "snapshotDate": d, "metricsAccess": "Manual",
                "followers": fol, "evidenceStatus": "Verified" if fol is not None else "Company Claim", "confidence": "Tinggi",
                "sourceName": SRC_NAME, "sourceUrl": "", "sourceType": "Laporan Internal", "category": "Digital & E-Commerce", "regions": ["nasional"],
                "publicationDate": d, "verificationDate": d, "reportingWeek": week,
                "notes": (f"Log {r.get('Frekuensi') or ''}: {period_txt}. " if period_txt else "") + str(na(r.get("Sumber atau catatan")) or ""),
            }
            social.append({k: v for k, v in row.items() if v not in (None, "")})

    # --- sheet 'Peta': account map confirmed by the digital team
    npeta = 0
    if "peta" in sh:
        stamp = (modified or audit)[:10]
        for r in hdr_table(sh["peta"], "Grup analisis"):
            c = LOGCO.get(str(r.get("Merek di Log") or "").strip().lower())
            p = str(r.get("Platform") or "").strip()
            acct = str(r.get("Nama akun") or "").strip()
            ref = str(na(r.get("Rujukan dan batas pengukuran")) or "").strip()
            if not c or p not in PLATS:
                continue
            xs = [s for s in social if s["competitorId"] == c and s["platform"] == p and "tambahan" not in (s.get("notes") or "")]
            if acct.lower().startswith("belum"):
                note = f"Peta Drive ({stamp}): akun belum terkonfirmasi tim digital; jangan dipakai sebagai KPI sampai ada rujukan resmi."
                targets = [max(xs, key=lambda s: s["snapshotDate"])] if xs and xs[-1]["presence"].startswith("Ada") else []
            else:
                h = norm_handle(acct)
                xs = [s for s in xs if norm_handle(s.get("account")) == h or h in (s.get("url") or "").lower()] or ([] if p == "YouTube" else xs[:0])
                personal = "individu" in ref.lower()
                note = f"Peta Drive ({stamp}): {acct} dikonfirmasi tim digital NSBI. {ref}".strip()
                for s in xs:
                    if s["presence"] == "Ada – indikasi" and not personal:
                        s["presence"] = "Ada – resmi"
                        npeta += 1
                targets = xs
                if p == "YouTube" and "kanal" in ref.lower():  # e.g. SSBB counted from a playlist, channel subscribers excluded
                    note = f"Peta Drive ({stamp}): {acct}. {ref}"
                    targets = [s for s in social if s["competitorId"] == c and s["platform"] == p]
            body = note.split("): ", 1)[1]
            for s in targets:
                if body not in (s.get("notes") or ""):  # same mapping already noted in an earlier run
                    s["notes"] = ((s.get("notes") or "") + " " + note).strip()
    open(sp, "w").write(json.dumps(social, ensure_ascii=False, indent=1) + "\n")
    print(f"Log: {nlog} baris baru · Peta: {npeta} akun naik ke 'Ada – resmi'")
    print(f"audit {audit}: {len(size)} perusahaan, {len(content)} konten, {len(strategy)} strategi, {n} snapshot akun ditambahkan")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
