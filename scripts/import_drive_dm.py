"""Convert 'Digital Marketing nsbi.xlsx' (Google Drive, maintained by the NSBI digital team) into dashboard data.

Usage:  python3 -I scripts/import_drive_dm.py <path-to-xlsx> <repo-root> [file-modified-iso]

Writes:
  data/digital_drive.json  - summary, video sample, content posts, strategy, method (sheet 'Uji NSBI' is internal and NOT exported)
  data/social.json         - adds one snapshot row per account read in sheet 'Akun' (dated with the audit date);
                             existing web snapshots are kept; conflicts are recorded in notes.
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
    open(sp, "w").write(json.dumps(social, ensure_ascii=False, indent=1) + "\n")
    print(f"audit {audit}: {len(size)} perusahaan, {len(content)} konten, {len(strategy)} strategi, {n} snapshot akun ditambahkan")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
