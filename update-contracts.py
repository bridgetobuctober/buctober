"""Builds player-contracts.js from Ethan Hullihen's Pirates spreadsheet.

Reads the "Future Start" tab of data/Pirates Spreadsheets.xlsx (data/ is git-ignored, so the
spreadsheet itself is never published) and writes player-contracts.js for player.html.

    python update-contracts.py

Needs openpyxl (python -m pip install --user openpyxl). Re-run it whenever the spreadsheet is updated;
it overwrites player-contracts.js, so make changes in the spreadsheet, not the .js file.

Mapping (one row per player, rows above the "Total" row):
  B  Projected Service Time  -> serviceTime ("7.163" = 7 years, 163 days)
  C  Options                 -> options ("n/a" -> "N/A", otherwise the number left)
  E  Contract (Years), F Base Salary, G Signing Bonus, H Buyout 1, J Other
                              -> contract: "7 yr / $100M (2024-30), $20M club option for 2031 ($2M buyout)"
  O..Y  years 2024..2034: a number is that year's salary (blue fill = club option);
        "Min" / "Arb1".."Arb4" are a player's status in that year.
  Players without a contract: contract = their status in STATUS_YEAR ("Pre-Arbitration", "Arb Year 2").
  FA year = the year after the last filled year (for contracts ending in a club option, both years).
Players are matched to MLB ids through the Pirates' current 40-man roster (names compared without
accents, periods or "Jr."); rows that don't match are listed and skipped.
"""
import json, os, re, sys, unicodedata, urllib.request
from datetime import date, datetime

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
XLSX = os.path.join(HERE, "data", "Pirates Spreadsheets.xlsx")
OUT = os.path.join(HERE, "player-contracts.js")
SHEET = "Future Start"
STATUS_YEAR = 2027          # the coming season: the column used for "Contract Status" of unsigned players
BLUE = {"FF00B0F0"}         # fill used for club options

def fold(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\bjr\b|\bsr\b|\bii+\b", "", s)
    return re.sub(r"[^a-z]", "", s)

def money(v):
    m = v / 1_000_000
    return "$" + (f"{m:.3f}".rstrip("0").rstrip(".")) + "M"

def dollars(v):
    return f"${v:,.0f}"

def status(v):
    v = str(v).strip()
    if v.lower() == "min":
        return "Pre-Arbitration"
    m = re.fullmatch(r"(?i)arb\s*(\d)", v)
    return f"Arb Year {m.group(1)}" if m else v

def roster_ids():
    url = "https://statsapi.mlb.com/api/v1/teams/134/roster?rosterType=40Man"
    with urllib.request.urlopen(url, timeout=30) as r:
        data = json.load(r)
    return {fold(p["person"]["fullName"]): (p["person"]["id"], p["person"]["fullName"]) for p in data["roster"]}

def main():
    wb = openpyxl.load_workbook(XLSX)              # fills (club options)
    wv = openpyxl.load_workbook(XLSX, data_only=True)  # values, with formulas worked out
    ws, vs = wb[SHEET], wv[SHEET]
    head = {str(vs.cell(2, c).value).strip(): c for c in range(1, vs.max_column + 1) if vs.cell(2, c).value is not None}
    years = {c: int(vs.cell(2, c).value) for c in range(1, vs.max_column + 1) if isinstance(vs.cell(2, c).value, (int, float))}
    col = lambda name: next(c for k, c in head.items() if k.lower().startswith(name.lower()))
    cB, cC = col("Projected Service"), col("Options")
    cE, cF, cG, cH, cJ = col("Contract"), col("Base Salary"), col("Signing Bonus"), col("Buyout 1"), col("Other")
    updated = vs.cell(1, 2).value
    updated = updated.date().isoformat() if isinstance(updated, datetime) else date.today().isoformat()

    ids = roster_ids()
    players, skipped = {}, []
    for r in range(3, vs.max_row + 1):
        name = vs.cell(r, 1).value
        if not name:
            continue
        if str(name).strip().lower() == "total":
            break
        hit = ids.get(fold(name))
        if not hit:
            skipped.append(name)
            continue
        pid, full = hit
        num = lambda c: vs.cell(r, c).value if isinstance(vs.cell(r, c).value, (int, float)) else 0
        e = {}
        st = vs.cell(r, cB).value
        if isinstance(st, (int, float)):
            e["serviceTime"] = f"{st:.3f}"
        op = vs.cell(r, cC).value
        if op is not None and str(op).strip() != "":
            e["options"] = "N/A" if str(op).strip().lower() == "n/a" else str(int(op)) if isinstance(op, (int, float)) else str(op)

        cells = []  # (year, value, is_club_option)
        for c, y in sorted(years.items(), key=lambda x: x[1]):
            v = vs.cell(r, c).value
            if v is None or str(v).strip() == "":
                continue
            fill = ws.cell(r, c).fill
            blue = bool(fill.fill_type) and fill.fgColor.type == "rgb" and fill.fgColor.rgb in BLUE
            cells.append((y, v, blue))

        has_deal = isinstance(vs.cell(r, cE).value, (int, float)) and vs.cell(r, cE).value > 0
        if has_deal:
            paid = [(y, v, b) for y, v, b in cells if isinstance(v, (int, float))]
            sure = [y for y, v, b in paid if not b]
            opts = [(y, v) for y, v, b in paid if b]
            total = num(cF) + num(cG) + num(cH) + num(cJ)
            span = f"{min(sure)}" + (f"-{str(max(sure))[2:]}" if max(sure) != min(sure) else "") if sure else ""
            text = f"{int(vs.cell(r, cE).value)} yr / {money(total)}" + (f" ({span})" if span else "")
            for y, v in opts:
                text += f", {money(v)} club option for {y}" + (f" ({money(num(cH))} buyout)" if num(cH) else "")
            e["contract"] = text
            e["salaries"] = [{"year": str(y), "team": "Pirates", "salary": dollars(v),
                              "note": "club option" + (f", {money(num(cH))} buyout" if num(cH) else "") if b else ""}
                             for y, v, b in paid]
        else:
            now = next((v for y, v, b in cells if y == STATUS_YEAR), None)
            if now is not None:
                e["contract"] = status(now)

        if cells:
            last = max(y for y, v, b in cells)
            trailing_opts = []
            for y, v, b in reversed(cells):
                if b: trailing_opts.append(y)
                else: break
            if trailing_opts:
                e["faYear"] = f"{min(trailing_opts)} ({last + 1} if the club option is picked up)"
            else:
                e["faYear"] = str(last + 1)
        players[pid] = (full, e)

    lines = [
        "// Contract details for player.html. GENERATED by update-contracts.py from Ethan Hullihen's",
        "// Pirates spreadsheet (data/Pirates Spreadsheets.xlsx, \"Future Start\" tab). Don't edit by hand:",
        "// update the spreadsheet and run  python update-contracts.py  again.",
        "// Fields: contract, serviceTime (years.days), options, faYear, salaries [{year, team, salary, note}].",
        "// A field that's missing shows \"Unknown\"; the Salaries section shows only when salaries exist.",
        "window.CONTRACTS = {",
        f"  updated: {json.dumps(updated)},",
        "  source: \"Ethan Hullihen's Pirates payroll spreadsheet\",",
        "  players: {",
    ]
    items = sorted(players.items(), key=lambda kv: [w for w in kv[1][0].split() if fold(w)][-1])  # last name, ignoring "Jr."
    for i, (pid, (full, e)) in enumerate(items):
        lines.append(f"    // {full}")
        body = json.dumps(e, ensure_ascii=False, indent=2).replace("\n", "\n    ")
        lines.append(f"    {pid}: {body}" + ("," if i < len(items) - 1 else ""))
    lines += ["  }", "};", ""]
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))
    os.replace(tmp, OUT)
    print(f"Wrote {len(players)} players to player-contracts.js (spreadsheet updated {updated}).")
    if skipped:
        print("Not on the 40-man roster, skipped:", ", ".join(skipped))

if __name__ == "__main__":
    try:
        main()
    except FileNotFoundError:
        sys.exit(f"Spreadsheet not found: {XLSX}")
