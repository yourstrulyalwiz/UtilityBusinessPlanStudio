"""Build the blank Business Plan Studio training workbook (.xlsx).

Mirrors the eight Studio modules for classroom exercises. Students enter data in
white input cells; grey cells are formulas. No macros.

Run:  PYTHONPATH=<openpyxl install> python3 tools/training-workbook/build_training_workbook.py
M1 definitions come from baseline-definitions.json, an export of lib/baseline (English workbook).
"""
import json
import os
import re

from openpyxl import Workbook
from openpyxl.drawing.image import Image
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "deliverables", "Business_Plan_Studio_Training_Workbook.xlsx")
DEFS = json.load(open(os.path.join(HERE, "baseline-definitions.json")))
LOGO = os.path.join(HERE, "hub.png")

# ---------- Brand ----------
NAVY, DEEP, CARD, CYAN, LIME, ORANGE = "323D4F", "29323F", "3B475B", "1ED3D9", "D9E950", "FF6A0D"
TEAL, GREEN, SLATE = "127A80", "70AD47", "5A6780"
PANEL, BORDER, SOFTCYAN, SOFTWARN, WARNTXT = "F7F9FB", "E3E8EE", "E4F8F9", "FFF1E8", "9A3A05"
MUTED, LIGHT, CALC = "5B6678", "EEF2F6", "EEF1F5"
MODULE_COLORS = [CYAN, TEAL, LIME, GREEN, ORANGE, SLATE, CYAN, LIME]
FONT = "Inter"

def fill(c): return PatternFill("solid", start_color=c, end_color=c)
def font(size=10, bold=False, color=NAVY, italic=False): return Font(name=FONT, size=size, bold=bold, color=color, italic=italic)
thin = lambda c: Side(style="thin", color=c)
INPUT_BORDER = Border(left=thin("9FDDE0"), right=thin("9FDDE0"), top=thin("9FDDE0"), bottom=thin("9FDDE0"))
CALC_BORDER = Border(left=thin(BORDER), right=thin(BORDER), top=thin(BORDER), bottom=thin(BORDER))
UNLOCK = Protection(locked=False)
WRAP_TOP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)

FMT = {"%": "0.0%", "count": "#,##0", "num": "#,##0.00", "money": "#,##0", "rate": "#,##0.00", "year": "0", "int": "0", "date": "yyyy-mm-dd", "text": "@"}

wb = Workbook()
wb.remove(wb.active)

def sheet(name, tab=NAVY, widths=None):
    ws = wb.create_sheet(name)
    ws.sheet_properties.tabColor = tab
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 90
    for i, w in enumerate(widths or [], start=1):
        ws.column_dimensions[L(i)].width = max(w, 6) if i == 1 else w
    ws.page_setup.orientation = "landscape"
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    return ws

def banner(ws, last_col, code, title, desc, color=CYAN):
    """Navy header like the Studio's module page."""
    for r in (1, 2, 3):
        for c in range(1, last_col + 1):
            ws.cell(r, c).fill = fill(NAVY)
    for c in range(1, last_col + 1):
        ws.cell(4, c).fill = fill(color)
    ws.row_dimensions[1].height = 10
    ws.row_dimensions[2].height = 34
    ws.row_dimensions[3].height = 22
    ws.row_dimensions[4].height = 4
    c = ws.cell(2, 1, code); c.font = font(11, True, DEEP); c.fill = fill(color); c.alignment = CENTER
    c = ws.cell(2, 2, title); c.font = font(18, True, "FFFFFF"); c.alignment = Alignment(vertical="center")
    c = ws.cell(3, 2, desc); c.font = font(10, False, "AEB8C6"); c.alignment = Alignment(vertical="top")
    c = ws.cell(2, last_col, "Business Plan Studio · Training workbook"); c.font = font(9, False, "AEB8C6")
    c.alignment = Alignment(horizontal="right", vertical="center")

def section(ws, row, kicker, title, last_col, note=None):
    ws.cell(row, 2, kicker.upper()).font = font(8, True, TEAL)
    ws.cell(row + 1, 2, title).font = font(13, True, NAVY)
    for c in range(2, last_col + 1):
        ws.cell(row + 1, c).border = Border(bottom=Side(style="medium", color=CYAN))
    ws.row_dimensions[row + 1].height = 20
    if note:
        n = ws.cell(row + 2, 2, note); n.font = font(9, False, MUTED, True)
        return row + 3
    return row + 2

def header(ws, row, col, labels, height=30):
    for i, t in enumerate(labels):
        c = ws.cell(row, col + i, t)
        c.font = font(9, True, "FFFFFF"); c.fill = fill(NAVY); c.alignment = CENTER
        c.border = Border(left=thin(CARD), right=thin(CARD))
    ws.row_dimensions[row].height = height

def inp(ws, row, col, kind="text", value=None, wrap=False):
    c = ws.cell(row, col)
    if value is not None:
        c.value = value
    c.fill = fill("FFFFFF"); c.border = INPUT_BORDER; c.protection = UNLOCK
    c.font = font(10); c.number_format = FMT.get(kind, kind)
    c.alignment = WRAP_TOP if wrap else Alignment(vertical="top", horizontal="left" if kind == "text" else "right")
    return c

def calc(ws, row, col, formula, kind="num", bold=False, align=None):
    c = ws.cell(row, col, formula)
    c.fill = fill(CALC); c.border = CALC_BORDER; c.font = font(10, bold, NAVY)
    c.number_format = FMT.get(kind, kind)
    c.alignment = Alignment(vertical="top", horizontal=align or ("left" if kind == "text" else "right"), wrap_text=kind == "text")
    return c

def label(ws, row, col, text, bold=False, color=NAVY, size=10, italic=False, wrap=True, fillc=None):
    c = ws.cell(row, col, text); c.font = font(size, bold, color, italic)
    c.alignment = Alignment(vertical="top", wrap_text=wrap)
    if fillc: c.fill = fill(fillc)
    return c

def note(ws, row, col, text, warn=False, last_col=None):
    c = ws.cell(row, col, text)
    c.font = font(9, False, WARNTXT if warn else "1F5F63")
    c.fill = fill(SOFTWARN if warn else SOFTCYAN)
    c.alignment = Alignment(vertical="center", wrap_text=True)
    if last_col:
        ws.merge_cells(start_row=row, start_column=col, end_row=row, end_column=last_col)
    ws.row_dimensions[row].height = 30
    return c

def protect(ws):
    ws.protection.sheet = True
    ws.protection.formatColumns = False
    ws.protection.formatRows = False
    ws.protection.formatCells = False

def dv_list(ws, src, ranges, title="Choose from the list"):
    dv = DataValidation(type="list", formula1=src, allow_blank=True, showErrorMessage=True,
                        errorTitle="Invalid entry", error="Choose a value from the list.", promptTitle=title)
    ws.add_data_validation(dv)
    for r in ranges: dv.add(r)

def dv_num(ws, ranges, kind):
    if kind == "%":
        dv = DataValidation(type="decimal", operator="between", formula1="0", formula2="1", allow_blank=True, showErrorMessage=True,
                            errorTitle="Use a proportion", error="Enter a percentage between 0% and 100% (e.g. 85%).")
    elif kind == "hours":
        dv = DataValidation(type="decimal", operator="between", formula1="0", formula2="24", allow_blank=True, showErrorMessage=True,
                            errorTitle="Invalid hours", error="Continuity cannot exceed 24 hours per day.")
    elif kind == "count":
        dv = DataValidation(type="whole", operator="greaterThanOrEqual", formula1="0", allow_blank=True, showErrorMessage=True,
                            errorTitle="Use a whole count", error="Enter a whole number, zero or more.")
    elif kind == "year":
        dv = DataValidation(type="whole", operator="between", formula1="1900", formula2="2200", allow_blank=True, showErrorMessage=True,
                            errorTitle="Invalid year", error="Enter a four-digit year.")
    elif kind == "date":
        dv = DataValidation(type="date", operator="greaterThan", formula1="1", allow_blank=True, showErrorMessage=True,
                            errorTitle="Invalid date", error="Enter a date (yyyy-mm-dd).")
    else:
        dv = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True, showErrorMessage=True,
                            errorTitle="Invalid number", error="Enter a number, zero or more.")
    ws.add_data_validation(dv)
    for r in ranges: dv.add(r)

def name(n, ref): wb.defined_names[n] = DefinedName(n, attr_text=ref)

CUR = 'IF(Currency="","currency",Currency)'
def proj_year(i): return f'=IF(HorizonStart="","Year {i + 1}",HorizonStart+{i})'
def actual_year(i): return f'=IF(BaseYear="","Actual {i + 1}",BaseYear-{3 - i})'
def blank_or(refs, expr):
    """Return "" until every referenced input is filled (Studio never invents missing values)."""
    return f'=IF(COUNT({",".join(refs)})<{len(refs)},"",{expr})'

MODULES = [
    ("M1", "Utility baseline", "Review key indicators, performance levels and the editable variables behind them.", "M1 Variables"),
    ("M2", "Strategic direction", "Describe mission, vision, values and measurable objectives.", "M2 Strategy"),
    ("M3", "Utility assessment", "Identify key findings, priorities and strategic strengths, weaknesses, opportunities and threats.", "M3 Assessment"),
    ("M4", "Goals, strategies & actions", "Connect goals to strategies, costed actions and project charters.", "M4 Actions"),
    ("M5", "Financial plan", "Review historical finances, investment, operating costs and scenario projections.", "M5 Financial"),
    ("M6", "Tariffs & affordability", "Compare tariffs, cost recovery and affordability with clear assumptions.", "M6 Tariffs"),
    ("M7", "Implementation & monitoring", "Assign KPI responsibilities, targets, milestones and review routines.", "M7 Monitoring"),
    ("M8", "Review & outputs", "Consolidate the executive summary, resolve gaps and share the reviewed plan.", "M8 Review"),
]

# ======================= Lists (hidden) =======================
lists = {
    "Module status": ["Not started", "Needs data", "In progress", "Ready for review", "Approved"],
    "Area status": ["Critical", "Weak", "Moderate", "Strong", "Not assessed"],
    "Message type": ["Overall", "Priority 1", "Priority 2", "Priority 3", "Priority 4", "Priority 5"],
    "Yes/No": ["Yes", "No"],
    "Direction": ["Up", "Down"],
    "Severity": ["High", "Medium", "Low"],
    "Action status": ["Not started", "In progress", "Completed", "On hold", "Cancelled"],
    "Action type": ["Billing system/ERP", "Capacity building", "District metered areas", "Energy efficiency", "Meter replacement",
                    "Network expansion", "Treatment plant upgrade", "Other"],
    "Cost recovery level": ["O&M only", "O&M + debt service", "Full cost (incl. depreciation)"],
    "Review status": ["Draft", "In review", "Returned for revision", "Approved"],
    "Quarter": [1, 2, 3, 4],
    "Frequency": ["Monthly", "Quarterly", "Semi-annual", "Annual"],
    "Scenario": ["Baseline", "Improvement"],
}
ls = wb.create_sheet("Lists")
LIST_REF = {}
for j, (k, vals) in enumerate(lists.items(), start=1):
    ls.cell(1, j, k).font = font(10, True)
    for i, v in enumerate(vals, start=2):
        ls.cell(i, j, v)
    LIST_REF[k] = f"=Lists!${L(j)}$2:${L(j)}${len(vals) + 1}"
ls.sheet_state = "hidden"

# ======================= Cover =======================
cv = sheet("Cover", NAVY, [3, 6, 30, 70, 20, 3])
for r in range(1, 41):
    for c in range(1, 7):
        cv.cell(r, c).fill = fill(NAVY)
img = Image(LOGO); img.width = img.height = 64
cv.add_image(img, "B3")
cv.row_dimensions[3].height = 26; cv.row_dimensions[4].height = 26
label(cv, 3, 3, "BUSINESS PLAN STUDIO", True, "AEB8C6", 11).alignment = Alignment(vertical="center")
label(cv, 7, 2, "Urban Water and Sanitation Service Optimization", True, "FFFFFF", 26, wrap=False)
label(cv, 9, 2, "Business Plan Studio", True, CYAN, 18, wrap=False)
label(cv, 11, 2, "Training workbook · blank template", False, LIGHT, 13, wrap=False)
label(cv, 12, 2, "Follows the same eight modules as the Studio. Use it in class while the trainer demonstrates the live tool.", False, "AEB8C6", 10, wrap=False)
for c, col in zip((2, 3, 4), (CYAN, LIME, ORANGE)):
    cv.cell(14, c).fill = fill(col)
cv.row_dimensions[14].height = 4
label(cv, 16, 2, "CONTENTS", True, CYAN, 9, wrap=False)
contents = [("Start", "How to use", "Colour key, conventions and the review workflow"),
            ("Setup", "Plan setup", "Utility, plan years, currency and the three fixed scenarios"),
            ("Status", "Progress", "Module workflow status and overall progress")]
contents += [(m[0], m[1], m[2]) for m in MODULES]
targets = ["How to use", "Plan setup", "Progress", "M1 Variables", "M2 Strategy", "M3 Assessment", "M4 Actions",
           "M5 Financial", "M6 Tariffs", "M7 Monitoring", "M8 Review"]
for i, ((code, title, desc), tgt) in enumerate(zip(contents, targets)):
    r = 17 + i * 2
    color = MODULE_COLORS[i - 3] if i >= 3 else "AEB8C6"
    c = cv.cell(r, 2, code); c.font = font(9, True, DEEP if i >= 3 else NAVY); c.fill = fill(color); c.alignment = CENTER
    c = cv.cell(r, 3, title); c.font = Font(name=FONT, size=11, bold=True, color="FFFFFF", underline="single")
    c.hyperlink = f"#'{tgt}'!A1"
    label(cv, r, 4, desc, False, "AEB8C6", 10, wrap=False)
    cv.row_dimensions[r].height = 20
label(cv, 17 + 3 * 2 + 0, 5, "", False)
extra = {3: ("M1 Indicators", "M1 Indicators"), 8: ("M6 Tariff simulator", "M6 Tariff simulator")}
for i, (t, tgt) in extra.items():
    r = 17 + i * 2
    c = cv.cell(r, 5, f"→ {t}"); c.font = Font(name=FONT, size=9, color=CYAN, underline="single"); c.hyperlink = f"#'{tgt}'!A1"
label(cv, 40, 2, "Training material. Contains no utility data. Do not enter confidential information.", False, "AEB8C6", 9, True, wrap=False)
cv.page_setup.fitToHeight = 1
cv.protection.sheet = True

# ======================= How to use =======================
hu = sheet("How to use", NAVY, [3, 28, 90, 3])
banner(hu, 4, "i", "How to use this workbook", "Same structure as the Studio: setup, eight modules, and a progress tracker.")
r = section(hu, 6, "Cell colours", "Colour key", 3)
for txt, style, desc in [("Input", "in", "White cell with a cyan border: type here."),
                         ("Formula", "calc", "Grey cell: calculated automatically. Locked."),
                         ("Table header", "head", "Navy header, as in the Studio tables."),
                         ("Guidance", "note", "Soft-cyan notes explain what to enter."),
                         ("Caution", "warn", "Soft-orange notes flag data-quality checks.")]:
    if style == "in": inp(hu, r, 2, value=txt); hu.cell(r, 2).protection = Protection(locked=True)
    elif style == "calc": calc(hu, r, 2, txt, "text")
    elif style == "head": header(hu, r, 2, [txt], 18)
    elif style == "note": note(hu, r, 2, txt); hu.row_dimensions[r].height = 18
    else: note(hu, r, 2, txt, warn=True); hu.row_dimensions[r].height = 18
    label(hu, r, 3, desc, color=MUTED); r += 1
r = section(hu, r + 1, "Conventions", "Rules the Studio applies", 3)
for t in ["Enter percentages as proportions or with the % sign (85% = 0.85). Ratios above 100% are possible for some indicators, such as operating-cost coverage.",
          "Leave a cell empty when the data is not available. Formulas then show \"No data\" or stay blank; never type an estimate as if it were measured.",
          "Record where each number comes from in the note columns (document, year, period). Keep partial-year data separate from annual figures.",
          "Collections are not billings. Do not copy revenue into collections to complete a ratio.",
          "Years follow the Plan setup sheet. Set the base year and horizon start first; all year headers update automatically.",
          "Supplied projections are entered as values, not recalculated. The M6 tariff simulator is a separate what-if exercise and does not overwrite M5.",
          "Sheets are protected without a password so formulas are not overwritten by accident (Review → Unprotect Sheet if your trainer asks)."]:
    label(hu, r, 2, "•", True, CYAN); label(hu, r, 3, t); hu.row_dimensions[r].height = 30; r += 1
r = section(hu, r + 1, "Workflow", "Module status and progress", 3)
header(hu, r, 2, ["Status", "Meaning and progress weight"]); r += 1
for s, d in [("Not started", "0%. Nothing entered yet."), ("Needs data", "0%. Waiting for information from the utility."),
             ("In progress", "50%. Being drafted by the TTL."), ("Ready for review", "75%. Submitted; edits are frozen until reviewed."),
             ("Approved", "100%. Reviewed and approved.")]:
    calc(hu, r, 2, s, "text"); label(hu, r, 3, d); r += 1
note(hu, r + 1, 2, "Overall progress is the average of the eight module milestones. It measures the workflow, not data completeness.", last_col=3)
r += 3
r = section(hu, r, "Roles", "Who does what", 3)
for t, d in [("Global team", "Manages the tool, the guidance library and the review of submitted modules."),
             ("TTL (primary user)", "Develops and populates the plan module by module, then submits each module for review.")]:
    label(hu, r, 2, t, True); label(hu, r, 3, d); r += 1
protect(hu)

# ======================= Plan setup =======================
ps = sheet("Plan setup", NAVY, [3, 34, 30, 44, 44, 14, 3])
banner(ps, 7, "⚙", "Plan setup", "Utility and plan details used by every module. Fill these in first.")
r = section(ps, 6, "Utility", "Utility details", 6)
fields = [("Utility name", "text", "UtilityName"), ("Short name", "text", None), ("Country", "text", None),
          ("City / service area", "text", None), ("TTL (plan author)", "text", None),
          ("Currency (3-letter code, e.g. USD)", "text", "Currency"), ("Plan year", "year", "PlanYear"),
          ("Base year (last complete actual year)", "year", "BaseYear"), ("Horizon start (first projection year)", "year", "HorizonStart")]
for lab, kind, nm in fields:
    label(ps, r, 2, lab, True)
    inp(ps, r, 3, kind)
    if kind == "year": dv_num(ps, [f"C{r}"], "year")
    if nm: name(nm, f"'Plan setup'!$C${r}")
    r += 1
label(ps, r, 2, "Horizon end", True); calc(ps, r, 3, '=IF(HorizonStart="","",HorizonStart+4)', "year"); r += 1
label(ps, r, 2, "Actual years", True)
calc(ps, r, 3, '=IF(BaseYear="","",(BaseYear-3)&"–"&BaseYear)', "text"); r += 1
note(ps, r + 1, 2, "Projection horizon is five years; the tariff simulator extends to ten. The currency code labels all financial sheets.", last_col=6)
r += 3
r = section(ps, r, "Scenarios", "Three fixed scenarios", 6,
            "Names cannot be changed, added or removed. Describe each scenario and mark one as primary.")
header(ps, r, 2, ["Code", "Scenario", "Description", "Assumptions", "Primary"]); r += 1
s0 = r
for code, nm in [("SC-CONSERVATIVE", "Conservative"), ("SC-BASE-CASE", "Base"), ("SC-AMBITIOUS", "Ambitious")]:
    calc(ps, r, 2, code, "text"); calc(ps, r, 3, nm, "text", True)
    inp(ps, r, 4, wrap=True); inp(ps, r, 5, wrap=True); inp(ps, r, 6)
    ps.row_dimensions[r].height = 60; r += 1
dv_list(ps, LIST_REF["Yes/No"], [f"F{s0}:F{r - 1}"])
calc(ps, r, 5, f'=IF(COUNTIF(F{s0}:F{r - 1},"Yes")=1,"One primary scenario ✓",IF(COUNTIF(F{s0}:F{r - 1},"Yes")=0,"Mark one primary scenario","Only one scenario can be primary"))', "text")
note(ps, r + 2, 2, "Projections: unknown unless supplied. The Studio does not invent scenario figures.", warn=True, last_col=6)
protect(ps)

# ======================= Progress =======================
pg = sheet("Progress", NAVY, [3, 8, 34, 22, 12, 50, 3])
banner(pg, 7, "%", "Progress", "Workflow status by module, as on the Studio dashboard.")
calc(pg, 6, 3, '=IF(UtilityName="","Utility: not set","Utility: "&UtilityName)', "text", True)
r = section(pg, 8, "Workflow", "Module status", 6)
header(pg, r, 2, ["Module", "Title", "Status", "Progress", "Comment / next step"]); r += 1
p0 = r
for i, (code, title, _, tgt) in enumerate(MODULES):
    c = pg.cell(r, 2, code); c.font = font(9, True, DEEP); c.fill = fill(MODULE_COLORS[i]); c.alignment = CENTER
    c = pg.cell(r, 3, title); c.font = Font(name=FONT, size=10, color=NAVY, underline="single"); c.hyperlink = f"#'{tgt}'!A1"
    inp(pg, r, 4, value="Not started")
    calc(pg, r, 5, f'=IFERROR(CHOOSE(MATCH(D{r},{{"Not started","Needs data","In progress","Ready for review","Approved"}},0),0,0,0.5,0.75,1),0)', "0%")
    inp(pg, r, 6, wrap=True)
    pg.row_dimensions[r].height = 22; r += 1
dv_list(pg, LIST_REF["Module status"], [f"D{p0}:D{r - 1}"])
label(pg, r + 1, 3, "Overall progress", True); calc(pg, r + 1, 5, f"=AVERAGE(E{p0}:E{r - 1})", "0%", True)
label(pg, r + 2, 3, "Modules approved", True); calc(pg, r + 2, 5, f'=COUNTIF(D{p0}:D{r - 1},"Approved")&" of 8"', "text", True)
for col, st in [(CYAN, "In progress"), (SLATE, "Ready for review"), (LIME, "Approved"), (SOFTWARN, "Needs data")]:
    pg.conditional_formatting.add(f"D{p0}:D{r - 1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col),
                                  font=Font(name=FONT, color="FFFFFF" if col == SLATE else DEEP, bold=True)))
note(pg, r + 4, 2, "Milestones: not started 0%, in progress 50%, ready for review 75%, approved 100%, averaged over eight modules. This is not data completeness; see the checklist on M8 Review.", last_col=6)
protect(pg)

# ======================= M1 Variables =======================
OFF = 4  # source rows shifted down to make room for the banner
def remap(formula):
    f = formula.replace("Variables!", "'M1 Variables'!")
    return re.sub(r"\$C\$(\d+)", lambda m: f"$C${int(m.group(1)) + OFF}", f)

v = sheet("M1 Variables", MODULE_COLORS[0], [3, 62, 18, 16, 52, 3])
banner(v, 6, "M1", "Utility baseline · Variables", "Enter the reference-year variables. Indicators and levels calculate on the M1 Indicators sheet.", MODULE_COLORS[0])
label(v, 6, 2, "Reference year", True); inp(v, 6, 3, "year"); dv_num(v, ["C6"], "year")
calc(v, 6, 5, f'="Inputs completed: "&COUNT(C{10}:C{58})&" of {len([x for x in DEFS["variables"] if not x.get("excelFormula")])}"', "text", True)
header(v, 8, 2, ["Variable", "Value", "Unit", "Source / note"])
groups_seen = set()
for x in DEFS["variables"]:
    row = x["row"] + OFF
    grp = x["group"].replace(" (PhP)", "")
    if grp not in groups_seen:
        groups_seen.add(grp)
        gr = row - 1
        for c in range(2, 6):
            v.cell(gr, c).fill = fill(SOFTCYAN)
        v.cell(gr, 2, grp.upper()).font = font(9, True, TEAL)
    label(v, row, 2, x["name"])
    unit = x["unit"]
    if unit == "PhP":
        calc(v, row, 4, f"={CUR}", "text")
    else:
        label(v, row, 4, {"hours": "hours/day"}.get(unit, unit), color=MUTED)
    kind = "%" if unit == "%" else "count" if unit in ("count", "people") else "num" if unit == "hours" else "money"
    if x.get("excelFormula"):
        calc(v, row, 3, "=" + remap(x["excelFormula"]), kind if kind != "count" else "#,##0")
        label(v, row, 5, "Calculated", color=MUTED, italic=True)
    else:
        inp(v, row, 3, kind if kind != "num" else "0.0")
        inp(v, row, 5, wrap=True)
        dv_num(v, [f"C{row}"], "%" if unit == "%" else "hours" if unit == "hours" else "count" if unit == "count" else "num")
# Consistency checks (as validated in the Studio)
chk_row = max(x["row"] for x in DEFS["variables"]) + OFF + 3
r = section(v, chk_row, "Checks", "Consistency checks", 5, "Each check shows a message only when the related values conflict.")
pairs = [(11, 10, "Metered connections cannot exceed total water connections."), (12, 11, "Smart meters cannot exceed installed water meters."),
         (13, 10, "Domestic connections cannot exceed total connections."), (16, 15, "Water sales cannot exceed water production."),
         (17, 16, "Domestic water sales cannot exceed total water sales."), (25, 24, "Treated volume cannot exceed collected volume."),
         (37, 36, "Electronic collections cannot exceed total collections."), (43, 42, "Electronic invoices cannot exceed total invoices."),
         (49, 48, "Female employees cannot exceed total employees."), (51, 50, "Female managers cannot exceed total managers."),
         (53, 52, "Female engineers cannot exceed total engineers."), (40, 38, "Labor costs cannot exceed total operating costs."),
         (36, 35, "Collection rate exceeds 100%. Check periods, arrears and the revenue denominator."),
         (60, 6, "Calculated water coverage exceeds 100%. Check population and domestic connections."),
         (61, 6, "Calculated sanitation coverage exceeds 100%. Check population and duplicate properties.")]
c0 = r
for a, b, msg in pairs:
    A, B = f"$C${a + OFF}", f"$C${b + OFF}"
    calc(v, r, 2, f'=IF(AND(ISNUMBER({A}),ISNUMBER({B})),IF({A}>{B},"⚠ {msg}","✓ OK: {msg.split(" cannot")[0].split(" exceeds")[0]}"),"– Not checked yet")', "text")
    v.merge_cells(start_row=r, start_column=2, end_row=r, end_column=5); r += 1
v.conditional_formatting.add(f"B{c0}:B{r - 1}", FormulaRule(formula=[f'LEFT(B{c0},1)="⚠"'], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
v.freeze_panes = "C9"
protect(v)

# ======================= M1 Indicators =======================
ind = sheet("M1 Indicators", MODULE_COLORS[0], [3, 20, 44, 13, 34, 13, 8, 16, 9, 9, 9, 9, 13, 13, 13, 13, 13, 36, 3])
banner(ind, 19, "M1", "Utility baseline · Indicators", "Indicators and performance levels calculate from M1 Variables. Nothing to type except notes.", MODULE_COLORS[0])
LEVELS = ["Elementary", "Basic", "Good", "Well-performing", "World-class"]
header(ind, 8, 2, ["Dimension", "Indicator", "Unit", "Definition", "Value", "Level", "Level name",
                   "Threshold 2", "Threshold 3", "Threshold 4", "Threshold 5"] + LEVELS + ["Note"], 34)
label(ind, 7, 9, "Reference thresholds (lower bound of each level; reversed where lower is better)", False, MUTED, 8, True, wrap=False)
first = None
for x in DEFS["indicators"]:
    row = x["row"] + OFF
    first = first or row
    calc(ind, row, 2, x["dimension"], "text"); label(ind, row, 3, x["name"], True)
    label(ind, row, 4, x["unit"], color=MUTED); label(ind, row, 5, x["formula"], color=MUTED, size=9)
    pct = x["unit"] == "%"
    calc(ind, row, 6, "=" + remap(x["excelFormula"]), "0.0%" if pct else "#,##0.0", True)
    th = x["thresholds"]
    if x["direction"]:
        op = ">=" if x["direction"] == ">" else "<="
        F = f"F{row}"
        calc(ind, row, 7, f'=IF(ISNUMBER({F}),IF({F}{op}L{row},5,IF({F}{op}K{row},4,IF({F}{op}J{row},3,IF({F}{op}I{row},2,1)))),"No data")', "0", True, "center")
        calc(ind, row, 8, f'=IF(ISNUMBER(G{row}),CHOOSE(G{row},"Elementary","Basic","Good","Well-performing","World-class"),"No data")', "text", True)
        for k in range(4):
            calc(ind, row, 9 + k, th[k], "0%" if pct else "#,##0.##")
    else:
        calc(ind, row, 7, "–", "text", align="center"); calc(ind, row, 8, "No level bands", "text")
        for k in range(4): calc(ind, row, 9 + k, "", "text")
    for k, b in enumerate(x["bands"]):
        c = label(ind, row, 13 + k, b, color=MUTED, size=9); c.alignment = CENTER
    inp(ind, row, 18, wrap=True)
    ind.row_dimensions[row].height = 30
last = max(x["row"] for x in DEFS["indicators"]) + OFF
for col, lv, fc in [(SOFTWARN, "Elementary", WARNTXT), ("FBE3D3", "Basic", WARNTXT), (SOFTCYAN, "Good", TEAL), (CYAN, "Well-performing", DEEP), (LIME, "World-class", DEEP)]:
    ind.conditional_formatting.add(f"H{first}:H{last}", CellIsRule(operator="equal", formula=[f'"{lv}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
r = section(ind, last + 2, "Summary", "Indicators by level", 8)
header(ind, r, 3, ["Level", "Indicators"]); r += 1
for lv in LEVELS + ["No data"]:
    calc(ind, r, 3, lv, "text"); calc(ind, r, 4, f'=COUNTIF($H${first}:$H${last},"{lv}")', "0", True); r += 1
note(ind, r + 1, 3, "\"No data\" means a required variable is missing. Indicators recalculate when variables are completed. Some ratios, such as operating-cost coverage, may legitimately exceed 100%.", last_col=12)
ind.freeze_panes = "D9"
protect(ind)

# ======================= M2 Strategy =======================
OBJ = [("Code", "text", 9), ("Objective title", "text", 30), ("Specific result", "text", 30), ("Why it is relevant", "text", 30),
       ("KPI", "text", 22), ("KPI formula", "text", 26), ("Baseline value", "text", 13), ("Baseline year", "text", 10),
       ("Target value", "text", 13), ("Why it is achievable", "text", 30), ("Owner", "text", 20), ("Deadline", "text", 12)]
s2 = sheet("M2 Strategy", MODULE_COLORS[1], [3] + [w for _, _, w in OBJ] + [3])
banner(s2, 14, "M2", "Strategic direction", "Describe mission, vision, values and measurable objectives.", MODULE_COLORS[1])
r = section(s2, 6, "Where we are going", "Vision", 13, "One or two sentences describing the long-term service the utility aims to deliver, not activities.")
inp(s2, r, 2, wrap=True); s2.merge_cells(start_row=r, start_column=2, end_row=r, end_column=13); s2.row_dimensions[r].height = 48
VISION = f"B{r}"
r = section(s2, r + 2, "What we do", "Mission", 13, "What the utility does today, for whom and how. Name customers and core services; avoid slogans.")
inp(s2, r, 2, wrap=True); s2.merge_cells(start_row=r, start_column=2, end_row=r, end_column=13); s2.row_dimensions[r].height = 48
MISSION = f"B{r}"
r = section(s2, r + 2, "SMART objectives", "Strategic objectives", 13, "One row per objective. Owner, achievability and deadline are often missing: leave them blank rather than guess.")
for (a, b, t, col) in [(4, 5, "S · Specific", CYAN), (6, 10, "M · Measurable", LIME), (11, 12, "A · Achievable", ORANGE), (13, 13, "T · Time-bound", TEAL)]:
    c = s2.cell(r, a, t); c.font = font(8, True, DEEP if col != TEAL else "FFFFFF"); c.fill = fill(col); c.alignment = CENTER
    if b > a: s2.merge_cells(start_row=r, start_column=a, end_row=r, end_column=b)
r += 1
header(s2, r, 2, [o[0] for o in OBJ], 32); r += 1
OBJ0 = r
for i in range(10):
    for j in range(len(OBJ)):
        inp(s2, r, 2 + j, wrap=True)
    s2.row_dimensions[r].height = 44; r += 1
OBJ1 = r - 1
name("ObjectiveCodes", f"'M2 Strategy'!$B${OBJ0}:$B${OBJ1}")
calc(s2, r, 2, f'=COUNTA(C{OBJ0}:C{OBJ1})&" objectives"', "text", True)
s2.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
calc(s2, r, 4, f'=IF(COUNTA(C{OBJ0}:C{OBJ1})=0,"",IF(SUMPRODUCT((C{OBJ0}:C{OBJ1}<>"")*((L{OBJ0}:L{OBJ1}="")+(M{OBJ0}:M{OBJ1}="")+(K{OBJ0}:K{OBJ1}="")>0))>0,"⚠ Some objectives are missing owner, achievability or deadline","✓ All objectives have owner, achievability and deadline"))', "text")
s2.merge_cells(start_row=r, start_column=4, end_row=r, end_column=9)
r = section(s2, r + 2, "How we behave", "Values", 13, "Short principles staff can apply when deciding. A name plus one explanatory line works better than a single word.")
header(s2, r, 2, ["#", "Value"]); s2.merge_cells(start_row=r, start_column=3, end_row=r, end_column=13); r += 1
V0 = r
for i in range(10):
    calc(s2, r, 2, i + 1, "0", align="center"); inp(s2, r, 3, wrap=True)
    s2.merge_cells(start_row=r, start_column=3, end_row=r, end_column=13); s2.row_dimensions[r].height = 22; r += 1
M2_REFS = dict(vision=VISION, mission=MISSION, obj=f"C{OBJ0}:C{OBJ1}", values=f"C{V0}:C{r - 1}")
s2.freeze_panes = "C1"
protect(s2)

# ======================= M3 Assessment =======================
s3 = sheet("M3 Assessment", MODULE_COLORS[2], [3, 30, 16, 36, 50, 44, 3])
banner(s3, 7, "M3", "Utility assessment", "Identify key findings, priorities and strategic strengths, weaknesses, opportunities and threats.", MODULE_COLORS[2])
r = section(s3, 6, "The headline", "Overall messages", 6, "Two or three sentences a decision-maker should remember about the utility today.")
OV0 = r
for i in range(3):
    inp(s3, r, 2, wrap=True); s3.merge_cells(start_row=r, start_column=2, end_row=r, end_column=6); s3.row_dimensions[r].height = 40; r += 1
r = section(s3, r + 1, "What to fix first", "Priorities", 6)
header(s3, r, 2, ["Priority", "Message"]); s3.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6); r += 1
PR0 = r
for i in range(5):
    calc(s3, r, 2, f"Priority {i + 1}", "text", True); inp(s3, r, 3, wrap=True)
    s3.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6); s3.row_dimensions[r].height = 36; r += 1
r = section(s3, r + 1, "Diagnosis by area", "Assessment areas", 6, "Rate each area. Findings: one per line (Alt+Enter for a new line in the cell).")
header(s3, r, 2, ["Area", "Status", "Key indicators", "Findings", "Key message"]); r += 1
AR0 = r
for a in ["Strategy & Planning", "Commercial Management", "Technical Operations", "Financial Management", "Human Resources",
          "Water Quality & Safety", "Coverage & Inclusion", "Data & Performance Management"]:
    inp(s3, r, 2, value=a, wrap=True); s3.cell(r, 2).font = font(10, True)
    inp(s3, r, 3, value="Not assessed"); inp(s3, r, 4, wrap=True); inp(s3, r, 5, wrap=True); inp(s3, r, 6, wrap=True)
    s3.row_dimensions[r].height = 70; r += 1
for i in range(2):  # spare rows
    for c in range(2, 7): inp(s3, r, c, wrap=True)
    s3.row_dimensions[r].height = 50; r += 1
AR1 = r - 1
dv_list(s3, LIST_REF["Area status"], [f"C{AR0}:C{AR1}"])
for col, st, fc in [(ORANGE, "Critical", DEEP), (SOFTWARN, "Weak", WARNTXT), (SOFTCYAN, "Moderate", TEAL), (LIME, "Strong", DEEP)]:
    s3.conditional_formatting.add(f"C{AR0}:C{AR1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
calc(s3, r, 2, f'=COUNTIFS(B{AR0}:B{AR1},"<>",C{AR0}:C{AR1},"<>Not assessed",C{AR0}:C{AR1},"<>")&" of "&COUNTA(B{AR0}:B{AR1})&" areas assessed"', "text", True)
r = section(s3, r + 2, "Strategic position", "SWOT", 6, "Internal factors are strengths or weaknesses; external ones are opportunities or threats. Keep items short.")
SW = {}
for (t1, c1, t2, c2) in [("Strengths", LIME, "Weaknesses", ORANGE), ("Opportunities", CYAN, "Threats", SLATE)]:
    for col, (t, colr) in zip((2, 5), ((t1, c1), (t2, c2))):
        c = s3.cell(r, col, t); c.font = font(10, True, "FFFFFF" if colr == SLATE else DEEP); c.fill = fill(colr)
        end = col + 2 if col == 2 else 6
        s3.merge_cells(start_row=r, start_column=col, end_row=r, end_column=end)
    r += 1
    for k in range(8):
        inp(s3, r + k, 2, wrap=True); s3.merge_cells(start_row=r + k, start_column=2, end_row=r + k, end_column=4)
        inp(s3, r + k, 5, wrap=True); s3.merge_cells(start_row=r + k, start_column=5, end_row=r + k, end_column=6)
    SW[t1] = f"B{r}:B{r + 7}"; SW[t2] = f"E{r}:E{r + 7}"
    r += 9
r = section(s3, r, "Data quality", "Data review notes", 6, "Inconsistencies with M1 are flagged here, not silently reconciled.")
inp(s3, r, 2, wrap=True); s3.merge_cells(start_row=r, start_column=2, end_row=r, end_column=6); s3.row_dimensions[r].height = 60
M3_REFS = dict(overall=f"B{OV0}:B{OV0 + 2}", areas=f"C{AR0}:C{AR1}", swot=SW)
protect(s3)

# ======================= M4 Actions =======================
s4 = sheet("M4 Actions", MODULE_COLORS[3], [3, 10, 34, 20, 10, 10, 10, 20, 12, 12, 18, 14] + [13] * 5 + [14, 3])
banner(s4, 19, "M4", "Goals, strategies & actions", "Connect goals to strategies, costed actions and project charters.", MODULE_COLORS[3])
r = section(s4, 6, "Measurable goals", "Goals and targets", 12, "Each goal links to one M2 objective and one KPI with a numeric target.")
header(s4, r, 2, ["Code", "Goal", "KPI", "Objective", "Target", "Year"]); r += 1
G0 = r
for i in range(12):
    inp(s4, r, 2); inp(s4, r, 3, wrap=True); inp(s4, r, 4, wrap=True); inp(s4, r, 5); inp(s4, r, 6, "#,##0.00"); inp(s4, r, 7, "year"); r += 1
G1 = r - 1
dv_list(s4, "=ObjectiveCodes", [f"E{G0}:E{G1}"]); dv_num(s4, [f"G{G0}:G{G1}"], "year")
name("GoalCodes", f"'M4 Actions'!$B${G0}:$B${G1}")
r = section(s4, r + 1, "How", "Strategies", 12)
header(s4, r, 2, ["Code", "Strategy", "Goal"]); r += 1
S0 = r
for i in range(15):
    inp(s4, r, 2); inp(s4, r, 3, wrap=True); inp(s4, r, 4); r += 1
S1 = r - 1
dv_list(s4, "=GoalCodes", [f"D{S0}:D{S1}"])
name("StrategyCodes", f"'M4 Actions'!$B${S0}:$B${S1}")
r = section(s4, r + 1, "Who does what, when", "Action plan", 18, "CAPEX by year in plan currency. Leave years blank when an action has no investment.")
yhead = [proj_year(i) for i in range(5)]
header(s4, r, 2, ["Code", "Action", "Type", "Objective", "Goal", "Strategy", "Responsible", "Start", "End", "Funding", "Status"] + yhead + ["Total CAPEX"], 34)
r += 1
A0 = r
for i in range(20):
    inp(s4, r, 2); inp(s4, r, 3, wrap=True); inp(s4, r, 4); inp(s4, r, 5); inp(s4, r, 6); inp(s4, r, 7); inp(s4, r, 8, wrap=True)
    inp(s4, r, 9, "date"); inp(s4, r, 10, "date"); inp(s4, r, 11, wrap=True); inp(s4, r, 12)
    for k in range(5): inp(s4, r, 13 + k, "money")
    calc(s4, r, 18, f'=IF(COUNT(M{r}:Q{r})=0,"",SUM(M{r}:Q{r}))', "money", True); r += 1
A1 = r - 1
dv_list(s4, LIST_REF["Action type"], [f"D{A0}:D{A1}"]); dv_list(s4, "=ObjectiveCodes", [f"E{A0}:E{A1}"])
dv_list(s4, "=GoalCodes", [f"F{A0}:F{A1}"]); dv_list(s4, "=StrategyCodes", [f"G{A0}:G{A1}"])
dv_list(s4, LIST_REF["Action status"], [f"L{A0}:L{A1}"]); dv_num(s4, [f"I{A0}:J{A1}"], "date"); dv_num(s4, [f"M{A0}:Q{A1}"], "num")
name("ActionCodes", f"'M4 Actions'!$B${A0}:$B${A1}")
label(s4, r, 12, "Total", True)
for k in range(6):
    col = L(13 + k)
    calc(s4, r, 13 + k, f'=IF(COUNT({col}{A0}:{col}{A1})=0,"",SUM({col}{A0}:{col}{A1}))', "money", True)
ACT_TOTAL_ROW = r
calc(s4, r, 3, f'=COUNTA(C{A0}:C{A1})&" actions · "&COUNT(R{A0}:R{A1})&" costed"', "text", True)
r = section(s4, r + 2, "Project charters", "Project charters", 18, "One charter per major action. Goals, risks and milestones: one per line.")
CH = [("Action", 1), ("Project name", 1), ("Sponsor", 1), ("Project manager", 1), ("Mission", 2), ("Goals", 2), ("Scope", 2), ("Risks", 2), ("Milestones", 2), ("Budget", 1), ("Completion", 1)]
cols = []; c = 2
for t, span in CH:
    cols.append((c, span)); c += span
for (cc, span), (t, _) in zip(cols, CH):
    header(s4, r, cc, [t], 22)
    if span > 1: s4.merge_cells(start_row=r, start_column=cc, end_row=r, end_column=cc + span - 1)
r += 1
CH0 = r
for i in range(8):
    for (cc, span), (t, _) in zip(cols, CH):
        inp(s4, r, cc, "money" if t == "Budget" else "date" if t == "Completion" else "text", wrap=t not in ("Budget", "Completion"))
        if span > 1: s4.merge_cells(start_row=r, start_column=cc, end_row=r, end_column=cc + span - 1)
    s4.row_dimensions[r].height = 70; r += 1
dv_list(s4, "=ActionCodes", [f"B{CH0}:B{r - 1}"])
M4_REFS = dict(goals=f"C{G0}:C{G1}", strategies=f"C{S0}:C{S1}", actions=f"C{A0}:C{A1}", total=f"R{ACT_TOTAL_ROW}")
s4.freeze_panes = "D1"
protect(s4)

# ======================= M5 Financial =======================
s5 = sheet("M5 Financial", MODULE_COLORS[4], [3, 46, 16] + [14] * 9 + [3])
banner(s5, 12, "M5", "Financial plan", "Review historical finances, investment, operating costs and scenario projections.", MODULE_COLORS[4])
note(s5, 6, 2, "Supplied projections vs. temporary sensitivity: enter figures as supplied in the business plan; this sheet totals them but does not forecast. Keep partial-year data out of annual columns.", last_col=12)
YCOLS = list(range(4, 13))  # D..G actuals, H..L projection
ACOLS, PCOLS = YCOLS[:4], YCOLS[4:]
def year_header(ws, row, first_label, unit_label="Unit", scenario=None):
    header(ws, row, 2, [first_label, unit_label] + [actual_year(i) for i in range(4)] + [proj_year(i) for i in range(5)])
    for c in ACOLS: ws.cell(row, c).fill = fill(DEEP)
def group_labels(ws, row):
    for c0, c1, t, col in ((ACOLS[0], ACOLS[-1], "ACTUALS", DEEP), (PCOLS[0], PCOLS[-1], "PROJECTION", TEAL)):
        c = ws.cell(row, c0, t); c.font = font(8, True, "FFFFFF"); c.fill = fill(col); c.alignment = CENTER
        ws.merge_cells(start_row=row, start_column=c0, end_row=row, end_column=c1)
ASSUMP = [("Water connections", "count", "count"), ("Sewer connections", "count", "count"),
          ("Average consumption", "m³/connection/year", "num"), ("Water tariff", "cur/m³", "rate"), ("Sewer tariff", "cur/m³", "rate"),
          ("Collection rate", "%", "%"), ("Water produced", "m³/year", "money"), ("Water billed", "m³/year", "money"), ("Non-revenue water", "%", "nrw"),
          ("Production cost", "cur/m³", "rate"), ("Distribution cost", "% of production cost", "%"), ("Other operating expense", "% of revenue", "%"),
          ("SG&A", "% of revenue", "%"), ("Bad debt", "% of revenue", "%"), ("Other administrative expense", "% of revenue", "%"), ("Income tax rate", "%", "%")]
PL = [("Water charges", "in"), ("Sewage charges", "in"), ("Other revenue", "in"), ("Total revenue", ("sum", 0, 2)),
      ("Production cost", "in"), ("Distribution cost", "in"), ("Other operating expense", "in"), ("Total cost of operations", ("sum", 4, 6)),
      ("Gross profit", ("sub", 3, 7)), ("SG&A", "in"), ("Bad debt", "in"), ("Other administrative expense", "in"), ("Total administrative expense", ("sum", 9, 11)),
      ("EBITDA", ("sub", 8, 12)), ("Depreciation", "in"), ("EBIT", ("sub", 13, 14)), ("Interest", "in"), ("Earnings before tax", ("sub", 15, 16)),
      ("Income tax", "in"), ("Net income", ("sub", 17, 18))]
SC = {"Baseline": "Business as usual: no new actions.", "Improvement": "With the plan's actions and financing (primary plan case)."}
row = 8
PL_ROWS = {}
for scen in ("Baseline", "Improvement"):
    row = section(s5, row, scen, f"Operating assumptions · {scen}", 12, SC[scen])
    group_labels(s5, row - 1)
    year_header(s5, row, "Assumption"); row += 1
    base = {}
    for i, (lab_, unit, kind) in enumerate(ASSUMP):
        label(s5, row, 2, lab_)
        if "cur" in unit: calc(s5, row, 3, f'={CUR}&"{unit[3:]}"', "text")
        else: label(s5, row, 3, unit, color=MUTED, size=9)
        base[lab_] = row
        for c in YCOLS:
            col = L(c)
            if scen == "Improvement" and c in ACOLS:
                calc(s5, row, c, f'=IF({col}{ASSUMP_ROWS[lab_]}="","",{col}{ASSUMP_ROWS[lab_]})', "0.0%" if kind in ("%", "nrw") else FMT.get(kind, kind))
            elif kind == "nrw":
                p, b = base["Water produced"], base["Water billed"]
                calc(s5, row, c, f'=IF(OR({col}{p}="",{col}{b}="",N({col}{p})=0),"",1-{col}{b}/{col}{p})', "0.0%")
            else:
                inp(s5, row, c, "0.0%" if kind == "%" else kind)
        if kind not in ("nrw",):
            rng = f"{L(PCOLS[0] if scen == 'Improvement' else ACOLS[0])}{row}:{L(PCOLS[-1])}{row}"
            dv_num(s5, [rng], "%" if kind == "%" else "count" if kind == "count" else "num")
        row += 1
    if scen == "Baseline": ASSUMP_ROWS = dict(base)
    note(s5, row, 2, "Actual years are shared by both scenarios: enter them once under Baseline.", last_col=12) if scen == "Improvement" else None
    row += 2
    row = section(s5, row, scen, f"Income statement · {scen}", 12, "Enter lines as reported or supplied; totals and margins calculate.")
    group_labels(s5, row - 1)
    year_header(s5, row, "Line", "Currency"); row += 1
    start = row
    for i, (lab_, kind) in enumerate(PL):
        is_total = kind != "in"
        label(s5, row, 2, lab_, is_total)
        calc(s5, row, 3, f"={CUR}", "text")
        for c in YCOLS:
            col = L(c)
            if scen == "Improvement" and c in ACOLS:
                src = PL_ROWS[("Baseline", lab_)]
                calc(s5, row, c, f'=IF({col}{src}="","",{col}{src})', "money", is_total)
            elif kind == "in":
                inp(s5, row, c, "money")
            elif kind[0] == "sum":
                a, b = start + kind[1], start + kind[2]
                calc(s5, row, c, f'=IF(COUNT({col}{a}:{col}{b})=0,"",SUM({col}{a}:{col}{b}))', "money", True)
            else:
                a, b = start + kind[1], start + kind[2]
                calc(s5, row, c, f'=IF(OR({col}{a}="",{col}{b}=""),"",{col}{a}-{col}{b})', "money", True)
        if kind == "in":
            dv = f"{L(PCOLS[0] if scen == 'Improvement' else ACOLS[0])}{row}:{L(PCOLS[-1])}{row}"
            if lab_ not in ("Interest",): pass
        PL_ROWS[(scen, lab_)] = row
        if lab_ in ("Total revenue", "EBITDA", "Net income"):
            for c in range(2, 13): s5.cell(row, c).border = Border(top=thin(NAVY))
        row += 1
    label(s5, row, 2, "EBITDA margin", True); label(s5, row, 3, "%", color=MUTED, size=9)
    for c in YCOLS:
        col = L(c); e, t = PL_ROWS[(scen, "EBITDA")], PL_ROWS[(scen, "Total revenue")]
        calc(s5, row, c, f'=IF(OR({col}{e}="",N({col}{t})=0),"",{col}{e}/{col}{t})', "0.0%", True)
    row += 3
# Investment & financing (projection years only)
CIP = [("CAPEX for actions", "in"), ("Maintenance CAPEX", "in"), ("Total CAPEX", "sum01"), ("Loans received", "in"), ("Own funds", "in"),
       ("Principal repayment", "in"), ("Interest paid", "in"), ("Debt service", "sum56"), ("Incremental depreciation", "in"),
       ("Cash flow from operations (CFO)", "in"), ("Debt service coverage ratio (DSCR)", "dscr")]
for scen in ("Baseline", "Improvement"):
    row = section(s5, row, scen, f"Investment and financing · {scen}", 12)
    header(s5, row, 2, ["Line", "Unit", "", "", "", ""] + [proj_year(i) for i in range(5)])
    for c in ACOLS: s5.cell(row, c).fill = fill(PANEL)
    row += 1
    start = row
    for i, (lab_, kind) in enumerate(CIP):
        label(s5, row, 2, lab_, kind != "in")
        if kind == "dscr": label(s5, row, 3, "× (times)", color=MUTED, size=9)
        else: calc(s5, row, 3, f"={CUR}", "text")
        for c in PCOLS:
            col = L(c)
            if kind == "in": inp(s5, row, c, "money")
            elif kind == "sum01": calc(s5, row, c, f'=IF(COUNT({col}{start}:{col}{start + 1})=0,"",SUM({col}{start}:{col}{start + 1}))', "money", True)
            elif kind == "sum56": calc(s5, row, c, f'=IF(COUNT({col}{start + 5}:{col}{start + 6})=0,"",SUM({col}{start + 5}:{col}{start + 6}))', "money", True)
            else: calc(s5, row, c, f'=IF(OR({col}{start + 9}="",N({col}{start + 7})=0),"",{col}{start + 9}/{col}{start + 7})', "0.00", True)
        row += 1
    if scen == "Improvement":
        label(s5, row, 2, "M4 action CAPEX (reference)", False, MUTED, italic=True); calc(s5, row, 3, f"={CUR}", "text")
        for k, c in enumerate(PCOLS):
            m4col = L(13 + k)
            calc(s5, row, c, f"='M4 Actions'!{m4col}{ACT_TOTAL_ROW}", "money")
        row += 1
        label(s5, row, 2, "Difference: CAPEX for actions − M4", False, MUTED, italic=True)
        for c in PCOLS:
            col = L(c)
            calc(s5, row, c, f'=IF(OR({col}{start}="",{col}{row - 1}=""),"",{col}{start}-{col}{row - 1})', "money")
        s5.conditional_formatting.add(f"H{row}:L{row}", FormulaRule(formula=[f'AND(ISNUMBER(H{row}),ABS(H{row})>0.5)'], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
        row += 1
        note(s5, row, 2, "M4 totals are compared year by year with M5, never added automatically. Reconcile any difference before review.", warn=True, last_col=12)
        row += 1
    row += 2
row = section(s5, row, "Improvement", "Financing terms", 12, "Loan or grant supporting the Improvement programme.")
FIN0 = row
for lab_, kind in [("Lender / source", "text"), ("Amount", "money"), ("Interest rate", "0.00%"), ("Grace period (years)", "int"), ("Repayment period (years)", "int")]:
    label(s5, row, 2, lab_, True)
    if kind == "money": calc(s5, row, 3, f"={CUR}", "text")
    inp(s5, row, 4, kind); s5.merge_cells(start_row=row, start_column=4, end_row=row, end_column=6) if kind == "text" else None
    row += 1
header(s5, row, 2, ["Disbursement by year", "Currency", "", "", "", ""] + [proj_year(i) for i in range(5)])
for c in ACOLS: s5.cell(row, c).fill = fill(PANEL)
row += 1
label(s5, row, 2, "Disbursement"); calc(s5, row, 3, f"={CUR}", "text")
for c in PCOLS: inp(s5, row, c, "money")
row += 1
label(s5, row, 2, "Check against amount", True)
calc(s5, row, 4, f'=IF(OR(D{FIN0 + 1}="",COUNT(H{row - 1}:L{row - 1})=0),"",IF(ABS(SUM(H{row - 1}:L{row - 1})-D{FIN0 + 1})<1,"✓ Disbursements match the amount","⚠ Disbursements differ from the amount"))', "text")
s5.merge_cells(start_row=row, start_column=4, end_row=row, end_column=9)
M5_NI = (PL_ROWS[("Improvement", "Net income")], PL_ROWS[("Baseline", "Net income")])
s5.freeze_panes = "D1"
protect(s5)

# ======================= M6 Tariffs =======================
s6 = sheet("M6 Tariffs", MODULE_COLORS[5], [3, 14, 22, 14, 14, 15, 15, 16, 14, 18, 3])
banner(s6, 11, "M6", "Tariffs & affordability", "Compare tariffs, cost recovery and affordability with clear assumptions.", MODULE_COLORS[5])
r = section(s6, 6, "Who pays", "Customer classes", 10)
header(s6, r, 2, ["#", "Class", "Share of connections", "Relative tariff factor"]); r += 1
CL0 = r
for i in range(6):
    calc(s6, r, 2, i + 1, "0", align="center"); inp(s6, r, 3); inp(s6, r, 4, "0.0%"); inp(s6, r, 5, "0.00"); r += 1
CL1 = r - 1
dv_num(s6, [f"D{CL0}:D{CL1}"], "%"); dv_num(s6, [f"E{CL0}:E{CL1}"], "num")
name("ClassNames", f"'M6 Tariffs'!$C${CL0}:$C${CL1}")
calc(s6, r, 3, f'=IF(COUNT(D{CL0}:D{CL1})=0,"",IF(ABS(SUM(D{CL0}:D{CL1})-1)<0.001,"✓ Shares total 100%","⚠ Shares total "&TEXT(SUM(D{CL0}:D{CL1}),"0.0%")))', "text", True)
s6.merge_cells(start_row=r, start_column=3, end_row=r, end_column=5)
r += 2
for scen in ("Baseline", "Improvement"):
    r = section(s6, r, scen, f"Tariff inputs by class · {scen}", 10)
    header(s6, r, 2, ["Year", "Class", "Connections", "m³/month per connection", "=\"Water (\"&" + CUR + "&\"/m³)\"",
                      "=\"Sewer (\"&" + CUR + "&\"/m³)\"", "=\"Fixed charge (\"&" + CUR + "&\"/month)\"", "Collection rate"], 40)
    r += 1
    t0 = r
    for yi in range(5):
        for ci in range(6):
            calc(s6, r, 2, f'=IF(\'M6 Tariffs\'!$C${CL0 + ci}="","",{proj_year(yi)[1:]})', "0", align="center")
            calc(s6, r, 3, f'=IF($C${CL0 + ci}="","",$C${CL0 + ci})', "text")
            inp(s6, r, 4, "count"); inp(s6, r, 5, "0.0"); inp(s6, r, 6, "0.00"); inp(s6, r, 7, "0.00"); inp(s6, r, 8, "0.00"); inp(s6, r, 9, "0.0%")
            if ci == 0:
                for c in range(2, 10): s6.cell(r, c).border = Border(top=thin(NAVY), left=s6.cell(r, c).border.left, right=s6.cell(r, c).border.right, bottom=s6.cell(r, c).border.bottom)
            r += 1
    dv_num(s6, [f"I{t0}:I{r - 1}"], "%"); dv_num(s6, [f"D{t0}:D{r - 1}"], "count"); dv_num(s6, [f"E{t0}:H{r - 1}"], "num")
    note(s6, r, 2, "Rows appear for each class named above. Leave a row blank if that class does not exist in a year.", last_col=9)
    r += 3
r = section(s6, r, "Cost recovery", "Required vs. applied tariff", 10)
label(s6, r, 2, "Cost recovery level", True); s6.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
inp(s6, r, 4); s6.merge_cells(start_row=r, start_column=4, end_row=r, end_column=6); dv_list(s6, LIST_REF["Cost recovery level"], [f"D{r}"])
r += 2
header(s6, r, 2, ["Year", "Scenario", "=\"Required tariff (\"&" + CUR + "&\"/m³)\"", "=\"Applied average tariff (\"&" + CUR + "&\"/m³)\"", "Cost recovery ratio", "Status"], 40)
r += 1
CR0 = r
for scen in ("Baseline", "Improvement"):
    for yi in range(5):
        calc(s6, r, 2, proj_year(yi), "0", align="center"); calc(s6, r, 3, scen, "text")
        inp(s6, r, 4, "0.00"); inp(s6, r, 5, "0.00")
        calc(s6, r, 6, f'=IF(OR(D{r}="",E{r}="",N(D{r})=0),"",E{r}/D{r})', "0.0%", True)
        calc(s6, r, 7, f'=IF(F{r}="","",IF(F{r}>=1,"Full recovery","Shortfall"))', "text"); r += 1
s6.conditional_formatting.add(f"G{CR0}:G{r - 1}", CellIsRule(operator="equal", formula=['"Shortfall"'], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
s6.conditional_formatting.add(f"G{CR0}:G{r - 1}", CellIsRule(operator="equal", formula=['"Full recovery"'], fill=fill(LIME), font=Font(name=FONT, color=DEEP, bold=True)))
dv_num(s6, [f"D{CR0}:E{r - 1}"], "num")
CR1 = r - 1
r = section(s6, r + 1, "Affordability", "Bill share of household income", 10)
label(s6, r, 2, "Affordability threshold", True); s6.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
inp(s6, r, 4, "0.0%"); dv_num(s6, [f"D{r}"], "%"); THR = f"$D${r}"
label(s6, r, 5, "Share of income above which the bill is flagged (set by the trainer or regulator).", color=MUTED, size=9, wrap=False)
r += 2
header(s6, r, 2, ["Year", "Scenario", "=\"Bill 10 m³ (\"&" + CUR + "&\"/month)\"", "=\"Average household income (\"&" + CUR + "&\"/month)\"",
                  "Share of average income", "=\"Lowest-quintile income (\"&" + CUR + "&\"/month)\"", "Share of lowest-quintile income", "Status"], 44)
r += 1
AF0 = r
for scen in ("Baseline", "Improvement"):
    for yi in range(5):
        calc(s6, r, 2, proj_year(yi), "0", align="center"); calc(s6, r, 3, scen, "text")
        inp(s6, r, 4, "0.00"); inp(s6, r, 5, "#,##0")
        calc(s6, r, 6, f'=IF(OR(D{r}="",E{r}="",N(E{r})=0),"",D{r}/E{r})', "0.0%", True)
        inp(s6, r, 7, "#,##0")
        calc(s6, r, 8, f'=IF(OR(D{r}="",G{r}="",N(G{r})=0),"",D{r}/G{r})', "0.0%", True)
        calc(s6, r, 9, f'=IF(OR({THR}="",AND(F{r}="",H{r}="")),"",IF(MAX(N(F{r}),N(H{r}))>{THR},"Above threshold","Within threshold"))', "text"); r += 1
s6.conditional_formatting.add(f"I{AF0}:I{r - 1}", CellIsRule(operator="equal", formula=['"Above threshold"'], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
dv_num(s6, [f"D{AF0}:E{r - 1}", f"G{AF0}:G{r - 1}"], "num")
note(s6, r + 1, 2, "Income-based affordability needs monthly household income in the same currency and period. Without it, the share stays blank.", warn=True, last_col=9)
M6_REFS = dict(cr=f"F{CR0}:F{CR1}")
protect(s6)

# ======================= M6 Tariff simulator =======================
NY = 10
ts = sheet("M6 Tariff simulator", MODULE_COLORS[5], [3, 44, 18] + [13] * NY + [3])
LC = 3 + NY
banner(ts, LC + 1, "M6", "Tariff simulator · cash recovery", "What-if exercise: the average tariff needed to cover cash requirements. It never overwrites M5 or M6.", MODULE_COLORS[5])
note(ts, 6, 2, "Indicative average cash recovery, not regulatory approval or proof of affordability. Enter ratios as percentages. Depreciation is not a cash requirement.", warn=True, last_col=LC)
r = section(ts, 8, "Opening position", "Cash and reserve settings", LC)
GL = {}
for lab_, kind, key in [("Opening cash balance", "money", "cash"), ("Prior required reserve", "money", "prior"), ("Reserve (months of OPEX, 0–12)", "0.0", "months")]:
    label(ts, r, 2, lab_, True)
    if kind == "money": calc(ts, r, 3, f"={CUR}", "text")
    inp(ts, r, 4, kind); GL[key] = f"$D${r}"; r += 1
dv = DataValidation(type="decimal", operator="between", formula1="0", formula2="12", allow_blank=True, showErrorMessage=True, error="Reserve months must be between 0 and 12.")
ts.add_data_validation(dv); dv.add(GL["months"].replace("$", ""))
r += 1
r = section(ts, r, "Inputs", "Annual inputs", LC, "Fill every white cell for a year to get its required tariff. Leave capacity blank if unknown (supply is then not constrained).")
header(ts, r, 2, ["Input", "Unit"] + [proj_year(i) if i < 5 else f'=IF(HorizonStart="","Year {i + 1}",HorizonStart+{i})' for i in range(NY)])
r += 1
INPUTS = [("Connections", "count", "count", "conn"), ("Average consumption", "m³/connection/month", "0.0", "cons"),
          ("Non-revenue water", "%", "0.0%", "nrw"), ("Supply capacity", "m³/year", "money", "cap"), ("Collection efficiency", "%", "0.0%", "coll"),
          ("Operating costs (OPEX total)", "cur", "money", "opex"), ("CAPEX", "cur", "money", "capex"), ("Grants", "cur", "money", "grants"),
          ("Loan drawdown", "cur", "money", "loan"), ("Equity", "cur", "money", "equity"), ("Debt service", "cur", "money", "debt"),
          ("Other receipts", "cur", "money", "other"), ("Applied average tariff", "cur/m³", "0.00", "applied")]
R = {}
for lab_, unit, kind, key in INPUTS:
    label(ts, r, 2, lab_)
    if unit.startswith("cur"): calc(ts, r, 3, f'={CUR}&"{unit[3:]}"', "text")
    else: label(ts, r, 3, unit, color=MUTED, size=9)
    for k in range(NY): inp(ts, r, 4 + k, kind)
    rng = f"D{r}:{L(3 + NY)}{r}"
    if key == "nrw":
        dvn = DataValidation(type="decimal", operator="between", formula1="0", formula2="0.999", allow_blank=True, showErrorMessage=True, error="NRW must be between 0% and 99.9%.")
        ts.add_data_validation(dvn); dvn.add(rng)
    else:
        dv_num(ts, [rng], "%" if kind == "0.0%" else "count" if kind == "count" else "num")
    R[key] = r; r += 1
r += 1
r = section(ts, r, "Results", "Annual cash recovery", LC)
header(ts, r, 2, ["Result", "Unit"] + [f"={L(4 + k)}{R['conn'] - 1}" for k in range(NY)])
r += 1
OUTS = [("Demand (m³)", "m³/year", "money", "demand"), ("Production (m³)", "m³/year", "money", "prod"), ("Billed sales (m³)", "m³/year", "money", "billed"),
        ("Unmet demand (m³)", "m³/year", "money", "unmet"), ("Required reserve", "cur", "money", "reserve"), ("Cash requirement (uses)", "cur", "money", "uses"),
        ("Collectible revenue requirement", "cur", "money", "req"), ("Required average tariff", "cur/m³", "0.00", "rtariff"),
        ("O&M break-even tariff", "cur/m³", "0.00", "omt"), ("Applied tariff", "cur/m³", "0.00", "app"), ("Billed revenue", "cur", "money", "brev"),
        ("Collected revenue", "cur", "money", "crev"), ("O&M coverage", "%", "0%", "cov"), ("Financing shortfall", "cur", "money", "gap"),
        ("Annual cash surplus", "cur", "money", "surplus"), ("Closing cash", "cur", "money", "close")]
O = {}
for i, (_, _, _, key) in enumerate(OUTS): O[key] = r + i
for lab_, unit, kind, key in OUTS:
    row = O[key]
    label(ts, row, 2, lab_, key in ("rtariff", "gap", "close"))
    if unit.startswith("cur"): calc(ts, row, 3, f'={CUR}&"{unit[3:]}"', "text")
    else: label(ts, row, 3, unit, color=MUTED, size=9)
    for k in range(NY):
        c = L(4 + k); p = L(3 + k)
        g = lambda key_: f"{c}{R[key_]}"
        o = lambda key_: f"{c}{O[key_]}"
        f = {
            "demand": blank_or([g("conn"), g("cons")], f"{g('conn')}*{g('cons')}*12"),
            "prod": f'=IF(OR({o("demand")}="",{g("nrw")}=""),"",IF({g("cap")}="",{o("demand")}/(1-{g("nrw")}),MIN({o("demand")}/(1-{g("nrw")}),{g("cap")})))',
            "billed": f'=IF({o("prod")}="","",{o("prod")}*(1-{g("nrw")}))',
            "unmet": f'=IF({o("billed")}="","",{o("demand")}-{o("billed")})',
            "reserve": f'=IF(OR({g("opex")}="",{GL["months"]}=""),"",{g("opex")}*{GL["months"]}/12)',
            "uses": blank_or([g("opex"), g("capex"), g("grants"), g("loan"), g("equity"), g("debt")],
                             f"{g('opex')}+({g('capex')}-{g('grants')}-{g('loan')}-{g('equity')})+{g('debt')}"),
            "req": f'=IF(OR({o("uses")}="",{o("reserve")}="",{(GL["prior"] if k == 0 else p + str(O["reserve"]))}="",{g("other")}=""),"",MAX(0,{o("uses")}+{o("reserve")}-{(GL["prior"] if k == 0 else p + str(O["reserve"]))}-{g("other")}))',
            "rtariff": f'=IF(OR({o("req")}="",{o("billed")}="",{g("coll")}=""),"",IF({o("billed")}*{g("coll")}>0,{o("req")}/({o("billed")}*{g("coll")}),""))',
            "omt": f'=IF(OR({g("opex")}="",{o("billed")}="",{g("coll")}=""),"",IF({o("billed")}*{g("coll")}>0,{g("opex")}/({o("billed")}*{g("coll")}),""))',
            "app": f'=IF({g("applied")}="","",{g("applied")})',
            "brev": f'=IF(OR({g("applied")}="",{o("billed")}=""),"",{g("applied")}*{o("billed")})',
            "crev": f'=IF(OR({o("brev")}="",{g("coll")}=""),"",{o("brev")}*{g("coll")})',
            "cov": f'=IF(OR({o("crev")}="",N({g("opex")})=0),"",{o("crev")}/{g("opex")})',
            "gap": f'=IF(OR({o("req")}="",{o("crev")}=""),"",MAX(0,{o("req")}-{o("crev")}))',
            "surplus": f'=IF(OR({o("crev")}="",{g("other")}="",{o("uses")}=""),"",{o("crev")}+{g("other")}-{o("uses")})',
            "close": f'=IF(OR({(GL["cash"] if k == 0 else p + str(O["close"]))}="",{o("surplus")}=""),"",{(GL["cash"] if k == 0 else p + str(O["close"]))}+{o("surplus")})',
        }[key]
        calc(ts, row, 4 + k, f, kind, key in ("rtariff", "gap", "close"))
    if key in ("rtariff", "close"):
        for k in range(NY): ts.cell(row, 4 + k).fill = fill(SOFTCYAN)
r = O["close"] + 1
ts.conditional_formatting.add(f"D{O['gap']}:{L(3 + NY)}{O['gap']}", CellIsRule(operator="greaterThan", formula=["0"], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
ts.conditional_formatting.add(f"D{O['close']}:{L(3 + NY)}{O['close']}", CellIsRule(operator="lessThan", formula=["0"], fill=fill(SOFTWARN), font=Font(name=FONT, color=WARNTXT, bold=True)))
note(ts, r + 1, 2, "Required tariff = (OPEX + CAPEX not funded by grants, loans or equity + debt service + change in reserve − other receipts) ÷ (billed m³ × collection). "
     "Demand is held fixed: lower NRW reduces production, not extra sales.", last_col=LC)
ts.row_dimensions[r + 1].height = 40
r += 4
r = section(ts, r, "Bills", "Block tariff bill calculator", LC, "Monthly bill = minimum charge + volume above the minimum priced by block. Leave the last block's upper limit blank for 'and above'.")
BILL = {}
for si, sched in enumerate(("Current schedule", "Proposed schedule")):
    col0 = 2 + si * 5
    c = ts.cell(r, col0, sched); c.font = font(10, True, "FFFFFF"); c.fill = fill(NAVY if si == 0 else TEAL)
    ts.merge_cells(start_row=r, start_column=col0, end_row=r, end_column=col0 + 3)
    label(ts, r + 1, col0, "Minimum volume (m³)"); inp(ts, r + 1, col0 + 2, "0.0")
    label(ts, r + 2, col0, "Minimum charge"); inp(ts, r + 2, col0 + 2, "0.00")
    header(ts, r + 3, col0, ["Block", "From (m³)", "Up to (m³)", "Rate per m³"], 22)
    for b in range(5):
        rr = r + 4 + b
        calc(ts, rr, col0, b + 1, "0", align="center")
        frm = f"{L(col0 + 2)}{r + 1}" if b == 0 else f"{L(col0 + 2)}{rr - 1}"
        calc(ts, rr, col0 + 1, f'=IF({L(col0 + 3)}{rr}="","",N({frm}))', "0.0")
        inp(ts, rr, col0 + 2, "0.0"); inp(ts, rr, col0 + 3, "0.00")
    BILL[si] = (col0, r)
    dv_num(ts, [f"{L(col0 + 2)}{r + 1}:{L(col0 + 2)}{r + 2}", f"{L(col0 + 2)}{r + 4}:{L(col0 + 3)}{r + 8}"], "num")
r += 10
label(ts, r - 1, 2, "Monthly household income (for affordability)", True); inp(ts, r - 1, 4, "#,##0"); INC = f"$D${r - 1}"
r += 1
header(ts, r, 2, ["Monthly volume (m³)", "", "Current bill", "Proposed bill", "Proposed bill / income"]); r += 1
def bill_formula(si, q):
    col0, top = BILL[si]
    mv, mc = f"${L(col0 + 2)}${top + 1}", f"${L(col0 + 2)}${top + 2}"
    parts = []
    for b in range(5):
        rr = top + 4 + b
        frm, upto, rate = f"${L(col0 + 1)}${rr}", f"${L(col0 + 2)}${rr}", f"${L(col0 + 3)}${rr}"
        parts.append(f'IF({rate}="",0,MAX(0,MIN({q},IF({upto}="",1E+12,{upto}))-{frm})*{rate})')
    return f'=IF({mc}="","",IF({q}<=N({mv}),{mc},{mc}+{"+".join(parts)}))'
for q in (10, 20, 30):
    calc(ts, r, 2, q, "0", True, "center")
    calc(ts, r, 4, bill_formula(0, f"$B{r}"), "0.00", True); calc(ts, r, 5, bill_formula(1, f"$B{r}"), "0.00", True)
    calc(ts, r, 6, f'=IF(OR(E{r}="",N({INC})=0),"",E{r}/{INC})', "0.0%", True); r += 1
ts.freeze_panes = "D1"
protect(ts)

# ======================= M7 Monitoring =======================
KH = ["Code", "KPI", "Formula", "Unit", "Direction", "Objective", "Core KPI", "Responsible", "Frequency", "Monitoring method",
      "Baseline year", "Baseline value"] + [proj_year(i) for i in range(5)] + ["Status vs first target"]
s7 = sheet("M7 Monitoring", MODULE_COLORS[6], [3, 10, 28, 28, 10, 10, 11, 9, 18, 12, 24, 10, 12] + [11] * 5 + [16, 3])
banner(s7, 20, "M7", "Implementation & monitoring", "Assign KPI responsibilities, targets, milestones and review routines.", MODULE_COLORS[6])
r = section(s7, 6, "Baseline → target", "KPI monitoring board", 19, "Annual targets are for the Improvement case. Status compares the baseline with the first target; it is not a forecast.")
header(s7, r, 2, KH, 34); r += 1
K0 = r
for i in range(12):
    for j, h in enumerate(KH[:-1]):
        kind = "year" if h == "Baseline year" else "#,##0.00" if (h == "Baseline value" or j >= 12) else "text"
        inp(s7, r, 2 + j, kind, wrap=kind == "text")
    tgt = [f"{L(14 + k)}{r}" for k in range(5)]
    first_t = "IF(ISNUMBER(" + tgt[0] + ")," + tgt[0] + ",IF(ISNUMBER(" + tgt[1] + ")," + tgt[1] + ",IF(ISNUMBER(" + tgt[2] + ")," + tgt[2] + ",IF(ISNUMBER(" + tgt[3] + ")," + tgt[3] + ",IF(ISNUMBER(" + tgt[4] + ")," + tgt[4] + ",\"\")))))"
    calc(s7, r, 19, f'=IF(C{r}="","",IF(OR(NOT(ISNUMBER(M{r})),{first_t}="",F{r}=""),"Not assessed",IF(IF(F{r}="Down",M{r}<={first_t},M{r}>={first_t}),"On target","Gap")))', "text", True)
    s7.row_dimensions[r].height = 30; r += 1
K1 = r - 1
dv_list(s7, LIST_REF["Direction"], [f"F{K0}:F{K1}"]); dv_list(s7, "=ObjectiveCodes", [f"G{K0}:G{K1}"])
dv_list(s7, LIST_REF["Yes/No"], [f"H{K0}:H{K1}"]); dv_list(s7, LIST_REF["Frequency"], [f"J{K0}:J{K1}"]); dv_num(s7, [f"L{K0}:L{K1}"], "year")
name("KpiCodes", f"'M7 Monitoring'!$B${K0}:$B${K1}")
for col, st, fc in [(LIME, "On target", DEEP), (SOFTWARN, "Gap", WARNTXT)]:
    s7.conditional_formatting.add(f"S{K0}:S{K1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
calc(s7, r, 3, f'=COUNTIF(S{K0}:S{K1},"On target")&" on target · "&COUNTIF(S{K0}:S{K1},"Gap")&" gap · "&COUNTIF(S{K0}:S{K1},"Not assessed")&" not assessed"', "text", True)
s7.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6)
r = section(s7, r + 2, "Quarterly", "Quarterly targets and actuals", 19)
header(s7, r, 2, ["KPI code", "KPI", "", "Year", "Quarter", "Target", "Actual", "Status"], 22)
s7.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4); r += 1
Q0 = r
for i in range(24):
    inp(s7, r, 2)
    calc(s7, r, 3, f'=IF(B{r}="","",IFERROR(INDEX($C${K0}:$C${K1},MATCH(B{r},$B${K0}:$B${K1},0)),"Unknown code"))', "text")
    s7.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4)
    inp(s7, r, 5, "year"); inp(s7, r, 6, "0"); inp(s7, r, 7, "#,##0.00"); inp(s7, r, 8, "#,##0.00")
    calc(s7, r, 9, f'=IF(OR(G{r}="",H{r}=""),"",IF(IF(IFERROR(INDEX($F${K0}:$F${K1},MATCH(B{r},$B${K0}:$B${K1},0)),"Up")="Down",H{r}<=G{r},H{r}>=G{r}),"On target","Gap"))', "text", True)
    r += 1
dv_list(s7, "=KpiCodes", [f"B{Q0}:B{r - 1}"]); dv_list(s7, LIST_REF["Quarter"], [f"F{Q0}:F{r - 1}"]); dv_num(s7, [f"E{Q0}:E{r - 1}"], "year")
for col, st, fc in [(LIME, "On target", DEEP), (SOFTWARN, "Gap", WARNTXT)]:
    s7.conditional_formatting.add(f"I{Q0}:I{r - 1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
r = section(s7, r + 1, "Governance", "Tracking arrangements", 19)
for lab_, kind in [("Review cadence", "list"), ("First meeting", "date"), ("Tracking team", "text"), ("Standing agenda", "text")]:
    label(s7, r, 2, lab_, True); s7.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
    inp(s7, r, 4, "date" if kind == "date" else "text", wrap=True); s7.merge_cells(start_row=r, start_column=4, end_row=r, end_column=11)
    if kind == "list": dv_list(s7, LIST_REF["Frequency"], [f"D{r}"])
    s7.row_dimensions[r].height = 22 if kind != "text" else 44; r += 1
r = section(s7, r + 1, "Delivery", "Milestones", 19, "Status updates automatically from the due and completion dates.")
header(s7, r, 2, ["Action", "Milestone", "", "Due", "Completed", "Status"], 22)
s7.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4); r += 1
MS0 = r
for i in range(20):
    inp(s7, r, 2); inp(s7, r, 3, wrap=True); s7.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4)
    inp(s7, r, 5, "date"); inp(s7, r, 6, "date")
    calc(s7, r, 7, f'=IF(C{r}="","",IF(F{r}<>"",IF(AND(E{r}<>"",F{r}>E{r}),"Completed late","Completed"),IF(E{r}="","No due date",IF(E{r}<TODAY(),"Late","Pending"))))', "text", True)
    r += 1
dv_list(s7, "=ActionCodes", [f"B{MS0}:B{r - 1}"]); dv_num(s7, [f"E{MS0}:F{r - 1}"], "date")
for col, st, fc in [(SOFTWARN, "Late", WARNTXT), (SOFTWARN, "Completed late", WARNTXT), (LIME, "Completed", DEEP)]:
    s7.conditional_formatting.add(f"G{MS0}:G{r - 1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
M7_REFS = dict(kpi=f"C{K0}:C{K1}")
s7.freeze_panes = "D1"
protect(s7)

# ======================= M8 Review =======================
s8 = sheet("M8 Review", MODULE_COLORS[7], [3, 8, 26, 30, 30, 12, 34, 3])
banner(s8, 8, "M8", "Review & outputs", "Consolidate the executive summary, resolve gaps and share the reviewed plan.", MODULE_COLORS[7])
r = section(s8, 6, "Corrected summary", "Executive summary", 7, "Half a page: the utility today, the plan's main actions, cost, financing and expected results.")
inp(s8, r, 2, wrap=True); s8.merge_cells(start_row=r, start_column=2, end_row=r, end_column=7); s8.row_dimensions[r].height = 180
ES = f"B{r}"
r += 2
label(s8, r, 2, "Review status", True); s8.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
inp(s8, r, 4, value="Draft"); dv_list(s8, LIST_REF["Review status"], [f"D{r}"])
r = section(s8, r + 2, "Corrections and open questions", "Data review", 7)
header(s8, r, 2, ["ID", "Topic", "Previous value / statement", "Supporting evidence", "Severity", "Action"]); r += 1
D0 = r
for i in range(12):
    calc(s8, r, 2, f"DR-{i + 1:02d}", "text"); inp(s8, r, 3, wrap=True); inp(s8, r, 4, wrap=True); inp(s8, r, 5, wrap=True); inp(s8, r, 6); inp(s8, r, 7, wrap=True)
    s8.row_dimensions[r].height = 30; r += 1
dv_list(s8, LIST_REF["Severity"], [f"F{D0}:F{r - 1}"])
for col, st, fc in [(ORANGE, "High", DEEP), (SOFTWARN, "Medium", WARNTXT)]:
    s8.conditional_formatting.add(f"F{D0}:F{r - 1}", CellIsRule(operator="equal", formula=[f'"{st}"'], fill=fill(col), font=Font(name=FONT, bold=True, color=fc)))
calc(s8, r, 3, f'=COUNTIF(F{D0}:F{r - 1},"High")&" high · "&COUNTIF(F{D0}:F{r - 1},"Medium")&" medium · "&COUNTIF(F{D0}:F{r - 1},"Low")&" low"', "text", True)
r = section(s8, r + 2, "To resolve before approval", "Open issues", 7)
for i in range(8):
    calc(s8, r, 2, i + 1, "0", align="center"); inp(s8, r, 3, wrap=True); s8.merge_cells(start_row=r, start_column=3, end_row=r, end_column=7); r += 1
r = section(s8, r + 1, "Outreach", "Dissemination events", 7)
header(s8, r, 2, ["#", "Date", "Audience", "Format"]); r += 1
E0 = r
for i in range(6):
    calc(s8, r, 2, i + 1, "0", align="center"); inp(s8, r, 3, "date"); inp(s8, r, 4, wrap=True); inp(s8, r, 5, wrap=True); r += 1
dv_num(s8, [f"C{E0}:C{r - 1}"], "date")
r = section(s8, r + 1, "Data completeness", "Plan checklist", 7, "Counts what has been entered in each module. Use it with the Progress sheet before submitting.")
header(s8, r, 2, ["Module", "Check", "", "Result"]); s8.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4); r += 1
n_inputs = len([x for x in DEFS["variables"] if not x.get("excelFormula")])
ind_first, ind_last = DEFS["indicators"][0]["row"] + OFF, DEFS["indicators"][-1]["row"] + OFF
checks = [
    ("M1", "Baseline variables entered", f"=COUNT('M1 Variables'!C10:C58)&\" of {n_inputs}\""),
    ("M1", "Indicators with a value", f"=COUNT('M1 Indicators'!F{ind_first}:F{ind_last})&\" of {len(DEFS['indicators'])}\""),
    ("M2", "Vision and mission", f"=IF(AND('M2 Strategy'!{M2_REFS['vision']}<>\"\",'M2 Strategy'!{M2_REFS['mission']}<>\"\"),\"✓ Both written\",\"Missing\")"),
    ("M2", "Objectives · values", f"=COUNTA('M2 Strategy'!{M2_REFS['obj']})&\" objectives · \"&COUNTA('M2 Strategy'!{M2_REFS['values']})&\" values\""),
    ("M3", "Overall messages", f"=COUNTA('M3 Assessment'!{M3_REFS['overall']})&\" written\""),
    ("M3", "Areas assessed", f"=COUNTIFS('M3 Assessment'!{M3_REFS['areas']},\"<>Not assessed\",'M3 Assessment'!{M3_REFS['areas']},\"<>\")&\" areas\""),
    ("M3", "SWOT items", "=" + "&\" · \"&".join(f"COUNTA('M3 Assessment'!{v})&\" {k[0]}\"" for k, v in M3_REFS["swot"].items())),
    ("M4", "Goals · strategies · actions", f"=COUNTA('M4 Actions'!{M4_REFS['goals']})&\" · \"&COUNTA('M4 Actions'!{M4_REFS['strategies']})&\" · \"&COUNTA('M4 Actions'!{M4_REFS['actions']})"),
    ("M4", "Total action CAPEX", f"=IF('M4 Actions'!{M4_REFS['total']}=\"\",\"Not costed\",TEXT('M4 Actions'!{M4_REFS['total']},\"#,##0\")&\" \"&{CUR})"),
    ("M5", "Improvement net income years", f"=COUNT('M5 Financial'!H{M5_NI[0]}:L{M5_NI[0]})&\" of 5 projection years\""),
    ("M6", "Cost recovery rows completed", f"=COUNT('M6 Tariffs'!{M6_REFS['cr']})&\" of 10\""),
    ("M7", "KPIs defined", f"=COUNTA('M7 Monitoring'!{M7_REFS['kpi']})&\" KPIs\""),
    ("M8", "Executive summary", f"=IF({ES}=\"\",\"Missing\",\"✓ Written\")"),
]
for code, chk, f in checks:
    i = int(code[1]) - 1
    c = s8.cell(r, 2, code); c.font = font(9, True, DEEP); c.fill = fill(MODULE_COLORS[i]); c.alignment = CENTER
    label(s8, r, 3, chk); s8.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4)
    calc(s8, r, 5, f, "text", True); s8.merge_cells(start_row=r, start_column=5, end_row=r, end_column=7); r += 1
protect(s8)

# ---------- order, defaults ----------
order = ["Cover", "How to use", "Plan setup", "Progress", "M1 Variables", "M1 Indicators", "M2 Strategy", "M3 Assessment",
         "M4 Actions", "M5 Financial", "M6 Tariffs", "M6 Tariff simulator", "M7 Monitoring", "M8 Review", "Lists"]
wb._sheets = [wb[n] for n in order]
wb.active = 0
for ws in wb.worksheets:
    ws.sheet_view.tabSelected = ws.title == "Cover"
wb.properties.title = "Business Plan Studio — Training workbook"
wb.properties.creator = "Business Plan Studio"
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wb.save(OUT)
print("saved", os.path.abspath(OUT))
